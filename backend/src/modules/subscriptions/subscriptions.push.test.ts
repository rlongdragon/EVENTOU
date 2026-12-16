import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createApp } from '../../app.js';
import { closeDb, getDb, migrate } from '../../db/index.js';
import { createTestUser } from '../auth/auth.testHelpers.js';
import { recordInteraction } from '../events/events.interactions.js';
import { processAnnouncement } from '../events/events.service.js';
import type { EventTopic } from '../events/events.types.js';
import { seedSources } from '../sources/sources.testHelpers.js';
import type { EmailMessage } from './subscriptions.email.js';
import type { Mailer } from './subscriptions.mailer.js';
import { dispatchNewEvents, runNotificationCycle } from './subscriptions.notifier.js';
import {
  DEFAULT_PUSH_SETTINGS,
  digestDueAt,
  inQuietHours,
  planDelivery,
  pushScore,
  setPushSettings,
} from './subscriptions.push.js';
import { subscribeCategory } from './subscriptions.service.js';

process.env.DATABASE_PATH = ':memory:';

const BASE_URL = 'https://eventou.example';
/** 台北時間 2099/10/02 的某個小時 */
const at = (hour: number) => new Date(Date.UTC(2099, 9, 2, hour - 8));

let server: Server;
let baseUrl: string;
let counter = 0;

function fakeMailer() {
  const sent: EmailMessage[] = [];
  const mailer: Mailer = {
    async send(message) {
      sent.push(message);
    },
  };
  return { sent, mailer };
}

function addEvent(title: string, topics: EventTopic[] = ['it']): number {
  counter += 1;
  const event = processAnnouncement(
    getDb(),
    {
      sourceId: 1,
      url: `https://www.ntou.edu.tw/push-test/${counter}`,
      title,
      rawContent: '活動日期：2099/10/20 14:00-16:00\n地點：甲子廳',
      publishedAt: '2099-10-01',
      fetchedAt: '2099-10-01',
    },
    { defaultCategory: 'lecture' },
  );
  getDb()
    .prepare('UPDATE events SET topics = ? WHERE id = ?')
    .run(JSON.stringify(topics), event.id);
  return event.id;
}

function deliveries(userId: number) {
  return getDb()
    .prepare('SELECT delivery, status FROM event_notifications WHERE user_id = ? ORDER BY id')
    .all(userId)
    .map((row) => `${String(row.delivery)}:${String(row.status)}`);
}

before(async () => {
  migrate();
  seedSources(getDb());
  getDb().prepare("UPDATE sources SET review_status = 'approved' WHERE id = 1").run();
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

beforeEach(() => {
  const db = getDb();
  for (const table of [
    'event_notifications',
    'event_notification_dispatches',
    'category_subscriptions',
    'user_calendar_settings',
    'event_interactions',
    'events',
  ]) {
    db.exec(`DELETE FROM ${table}`);
  }
});

after(() => {
  server.close();
  closeDb();
});

describe('推播規則（#108）', () => {
  test('勿擾時段可跨午夜；開始與結束相同表示沒有勿擾', () => {
    assert.equal(inQuietHours(at(23), DEFAULT_PUSH_SETTINGS), true);
    assert.equal(inQuietHours(at(7), DEFAULT_PUSH_SETTINGS), true);
    assert.equal(inQuietHours(at(8), DEFAULT_PUSH_SETTINGS), false);
    assert.equal(
      inQuietHours(at(13), { ...DEFAULT_PUSH_SETTINGS, quietStart: 12, quietEnd: 14 }),
      true,
    );
    assert.equal(
      inQuietHours(at(3), { ...DEFAULT_PUSH_SETTINGS, quietStart: 0, quietEnd: 0 }),
      false,
    );
  });

  test('追蹤命中就達即時門檻；反向訊號把分數扣到門檻以下時改併入摘要', () => {
    assert.equal(
      planDelivery(pushScore({ relevance: 0, followed: true, popularity: 0 })),
      'immediate',
    );
    assert.equal(
      planDelivery(pushScore({ relevance: -2, followed: true, popularity: 0 })),
      'digest',
    );
    assert.ok(pushScore({ relevance: 0, followed: true, popularity: 7 }) > 5);
  });

  test('摘要時間是今天台北時間的整點', () => {
    assert.equal(digestDueAt(at(15), 8).toISOString(), '2099-10-02T00:00:00.000Z');
  });
});

describe('個人化推播流程（#108）', () => {
  test('即時信每天最多 3 封，其餘改併入摘要，隔天摘要時間合成一封寄出', async () => {
    const user = createTestUser();
    subscribeCategory(user.id, 'lecture');
    for (let i = 1; i <= 5; i += 1) addEvent(`講座 ${i}`);
    const { sent, mailer } = fakeMailer();

    const result = await runNotificationCycle(mailer, BASE_URL, at(10));
    assert.equal(result.deferred, 2);
    assert.equal(result.digests, 0, '今天 08:00 的摘要時間已過，延後的通知等明天');
    assert.equal(sent.length, 3);

    await runNotificationCycle(mailer, BASE_URL, new Date(Date.UTC(2099, 9, 3, 8 - 8)));
    assert.equal(sent.length, 4);
    const digest = sent.find((mail) => mail.subject.includes('今日活動摘要'));
    assert.ok(digest);
    assert.match(digest.text, /今天有 2 個你追蹤的新活動/);
    assert.deepEqual(deliveries(user.id).sort(), [
      'digest:sent',
      'digest:sent',
      'immediate:sent',
      'immediate:sent',
      'immediate:sent',
    ]);
  });

  test('勿擾時段的即時信改進摘要，到隔天摘要時間才寄出；同一天不會寄第二封摘要', async () => {
    const user = createTestUser();
    subscribeCategory(user.id, 'lecture');
    addEvent('深夜公告的講座');
    const { sent, mailer } = fakeMailer();
    const night = new Date(Date.UTC(2099, 9, 2, 23 - 8));
    const first = await runNotificationCycle(mailer, BASE_URL, night);
    assert.equal(first.deferred, 1);
    assert.equal(sent.length, 0);

    // 隔天 07:00 還在勿擾也還沒到摘要時間；08:00 寄出摘要
    await runNotificationCycle(mailer, BASE_URL, new Date(Date.UTC(2099, 9, 3, 7 - 8)));
    assert.equal(sent.length, 0);
    await runNotificationCycle(mailer, BASE_URL, new Date(Date.UTC(2099, 9, 3, 8 - 8)));
    assert.equal(sent.length, 1);

    // 同一天之後才併入摘要的通知等明天
    setPushSettings(getDb(), user.id, { dailyLimit: 0 });
    addEvent('早上公告的講座');
    await runNotificationCycle(mailer, BASE_URL, new Date(Date.UTC(2099, 9, 3, 9 - 8)));
    assert.equal(sent.length, 1);
  });

  test('常隱藏同領域活動的使用者，追蹤的活動仍會收到，但改放進摘要', async () => {
    const user = createTestUser();
    subscribeCategory(user.id, 'lecture');
    const hiddenBefore = addEvent('舊的藝術講座', ['arts']);
    // 舊活動已派送過，這次只派送新活動
    getDb()
      .prepare('INSERT INTO event_notification_dispatches (event_id, dispatched_at) VALUES (?, ?)')
      .run(hiddenBefore, '2099-10-01 00:00:00');
    for (let i = 0; i < 3; i += 1) {
      recordInteraction(
        getDb(),
        { userId: user.id, eventId: hiddenBefore, kind: 'calendar_hide' },
        new Date(Date.UTC(2099, 9, 1, i)),
      );
      recordInteraction(
        getDb(),
        { userId: user.id, eventId: hiddenBefore, kind: 'rating', value: 1 },
        new Date(Date.UTC(2099, 9, 1, i)),
      );
    }
    addEvent('新的藝術講座', ['arts']);
    addEvent('資訊講座', ['it']);
    dispatchNewEvents(at(10));
    assert.deepEqual(deliveries(user.id), ['digest:pending', 'immediate:pending']);
  });

  test('即時信附上推薦原因', async () => {
    const user = createTestUser();
    subscribeCategory(user.id, 'lecture');
    addEvent('講座');
    const { sent, mailer } = fakeMailer();
    await runNotificationCycle(mailer, BASE_URL, at(10));
    assert.match(sent[0].text, /為什麼推薦給你：你追蹤了「講座」類別/);
  });
});

describe('推播設定 API（#108）', () => {
  test('預設值、修改與欄位驗證', async () => {
    const user = createTestUser();
    const call = async (method: string, payload?: unknown) => {
      const response = await fetch(
        `${baseUrl}/api/subscriptions${method === 'GET' ? '' : '/settings'}`,
        {
          method,
          headers: { 'Content-Type': 'application/json', Cookie: user.cookie },
          body: payload === undefined ? undefined : JSON.stringify(payload),
        },
      );
      const body = (await response.json()) as {
        push: typeof DEFAULT_PUSH_SETTINGS;
        emailNotifications: boolean;
        fields: Record<string, string>;
      };
      return { status: response.status, body };
    };
    assert.deepEqual((await call('GET')).body.push, DEFAULT_PUSH_SETTINGS);
    const updated = await call('PATCH', {
      pushDailyLimit: 1,
      digestHour: 19,
      quietStart: 23,
      quietEnd: 7,
    });
    assert.deepEqual(updated.body.push, {
      dailyLimit: 1,
      digestHour: 19,
      quietStart: 23,
      quietEnd: 7,
    });
    const invalid = await call('PATCH', { pushDailyLimit: 99, digestHour: 24 });
    assert.equal(invalid.status, 400);
    assert.deepEqual(Object.keys(invalid.body.fields).sort(), ['digestHour', 'pushDailyLimit']);
    assert.equal((await call('PATCH', {})).status, 400);
    const email = await call('PATCH', { emailNotifications: false });
    assert.equal(email.body.emailNotifications, false);
    assert.equal(email.body.push.dailyLimit, 1);
  });
});
