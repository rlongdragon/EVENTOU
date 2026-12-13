import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { closeDb, getDb, migrate } from '../../db/index.js';
import { processAnnouncement } from '../events/events.service.js';
import type { EventCategory, RawAnnouncement } from '../events/events.types.js';
import { seedSources } from '../sources/sources.testHelpers.js';
import type { EmailMessage } from './subscriptions.email.js';
import { buildNewEventEmail, formatEventTime } from './subscriptions.email.js';
import type { Mailer } from './subscriptions.mailer.js';
import {
  MAX_SEND_ATTEMPTS,
  retryFailedNotifications,
  runNotificationCycle,
} from './subscriptions.notifier.js';
import { setEmailNotifications } from '../calendars/calendars.mine.js';
import {
  followSource,
  subscribeCategory,
  unfollowSource,
  unsubscribeCategory,
} from './subscriptions.service.js';

process.env.DATABASE_PATH = ':memory:';

const BASE_URL = 'https://eventou.example';
const reference = '2026-10-01T09:00:00+08:00';
// 活動都在 10/7 之後，通知時間設在活動之前
const now = new Date('2026-10-02T00:00:00Z');

let nextUrl = 1;
let alice: number;
let bob: number;

/** 記下寄出的信；failing 為 true 時模擬寄送失敗。 */
function createFakeMailer() {
  const sent: EmailMessage[] = [];
  const mailer: Mailer & { failing: boolean } = {
    failing: false,
    async send(message) {
      if (this.failing) throw new Error('SMTP 連線逾時');
      sent.push(message);
    },
  };
  return { sent, mailer };
}

let nextStudentId = 1;

/** email 為 null 表示使用者沒有通知信箱（#90 改為選填） */
function createUser(email: string | null, displayName = email?.split('@')[0] ?? 'nomail'): number {
  const result = getDb()
    .prepare('INSERT INTO users (student_id, email, display_name) VALUES (?, ?, ?)')
    .run(`N${String(nextStudentId++).padStart(7, '0')}`, email, displayName);
  return Number(result.lastInsertRowid);
}

function createEvent(
  category: EventCategory,
  overrides: Partial<RawAnnouncement> = {},
  url = `https://www.ntou.edu.tw/event/${nextUrl++}`,
) {
  return processAnnouncement(
    getDb(),
    {
      sourceId: 1,
      url,
      title: '海大講座',
      rawContent: '活動日期：2026/10/07 14:00-16:00\n地點：甲子廳',
      publishedAt: reference,
      fetchedAt: reference,
      ...overrides,
    },
    { defaultCategory: category },
  );
}

function notifications() {
  return getDb()
    .prepare(
      'SELECT event_id, user_id, status, attempts, last_error, sent_at FROM event_notifications ORDER BY id',
    )
    .all();
}

before(() => {
  migrate();
  seedSources(getDb()); // 來源 1，同時建立 id 1 的 seed 使用者
  getDb().prepare("UPDATE sources SET review_status = 'approved' WHERE id = 1").run();
  alice = createUser('alice@example.com');
  bob = createUser('bob@example.com');
});

beforeEach(() => {
  const db = getDb();
  db.exec('DELETE FROM event_notifications');
  db.exec('DELETE FROM event_notification_dispatches');
  db.exec('DELETE FROM category_subscriptions');
  db.exec('DELETE FROM source_follows');
  db.exec('DELETE FROM user_calendar_settings');
  db.exec('DELETE FROM events');
});

after(() => {
  closeDb();
});

describe('新活動 Email 通知（US-08）', () => {
  test('新活動只通知訂閱該類別的使用者', async () => {
    subscribeCategory(alice, 'lecture');
    subscribeCategory(bob, 'sports');
    const event = createEvent('lecture');
    const { sent, mailer } = createFakeMailer();

    const result = await runNotificationCycle(mailer, BASE_URL, now);

    assert.deepEqual(result, {
      dispatchedEvents: 1,
      sent: 1,
      failed: 0,
      skipped: 0,
      deferred: 0,
      digests: 0,
    });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'alice@example.com');
    assert.match(sent[0].subject, /海大講座/);
    for (const body of [sent[0].text, sent[0].html]) {
      assert.match(body, /海大講座/);
      assert.match(body, /2026年10月7日/);
      assert.match(body, /14:00 – 16:00/);
      assert.match(body, /甲子廳/);
      assert.ok(body.includes(`${BASE_URL}/events/${event.id}`));
      assert.ok(body.includes(`${BASE_URL}/calendars`), '需附取消追蹤的連結');
    }
    const [record] = notifications();
    assert.equal(record.user_id, alice);
    assert.equal(record.status, 'sent');
    assert.equal(record.attempts, 1);
    assert.ok(record.sent_at);
  });

  test('同一活動不會重複通知：再跑一輪、重跑擷取或活動更新都不再寄', async () => {
    subscribeCategory(alice, 'lecture');
    const url = 'https://www.ntou.edu.tw/event/repeat';
    createEvent('lecture', {}, url);
    const { sent, mailer } = createFakeMailer();
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 1);

    await runNotificationCycle(mailer, BASE_URL, now);
    createEvent('lecture', {}, url); // 重跑，內容相同
    await runNotificationCycle(mailer, BASE_URL, now);
    createEvent('lecture', { rawContent: '活動日期：2026/10/08 10:00-12:00' }, url); // 內容更新
    const result = await runNotificationCycle(mailer, BASE_URL, now);

    assert.equal(result.dispatchedEvents, 0);
    assert.equal(sent.length, 1);
    assert.equal(notifications().length, 1);
  });

  test('活動派送後才訂閱的使用者不會收到舊活動', async () => {
    createEvent('lecture');
    const { sent, mailer } = createFakeMailer();
    await runNotificationCycle(mailer, BASE_URL, now);
    subscribeCategory(alice, 'lecture');
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 0);
  });

  test('取消訂閱後不再收到該類別的通知', async () => {
    subscribeCategory(alice, 'lecture');
    subscribeCategory(bob, 'lecture');
    unsubscribeCategory(alice, 'lecture');
    createEvent('lecture');
    const { sent, mailer } = createFakeMailer();
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.deepEqual(
      sent.map((message) => message.to),
      ['bob@example.com'],
    );
  });

  test('待審活動不通知，轉為已發布時才通知一次', async () => {
    subscribeCategory(alice, 'lecture');
    const url = 'https://www.ntou.edu.tw/event/review';
    createEvent('lecture', { title: null }, url); // 缺標題 → needs_review
    const { sent, mailer } = createFakeMailer();
    assert.equal((await runNotificationCycle(mailer, BASE_URL, now)).dispatchedEvents, 0);
    assert.equal(sent.length, 0);

    createEvent('lecture', {}, url); // 補上標題 → published
    await runNotificationCycle(mailer, BASE_URL, now);
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 1);
  });

  test('已經結束的活動與未核准來源的活動不通知', async () => {
    subscribeCategory(alice, 'lecture');
    createEvent('lecture');
    const { sent, mailer } = createFakeMailer();
    // 活動結束後才第一次派送：記為已派送但不寄信
    const afterEvent = new Date('2026-10-08T00:00:00Z');
    const result = await runNotificationCycle(mailer, BASE_URL, afterEvent);
    assert.equal(result.dispatchedEvents, 1);
    assert.equal(sent.length, 0);

    getDb().prepare("UPDATE sources SET review_status = 'rejected' WHERE id = 1").run();
    try {
      createEvent('lecture');
      assert.equal((await runNotificationCycle(mailer, BASE_URL, now)).dispatchedEvents, 0);
      assert.equal(sent.length, 0);
    } finally {
      getDb().prepare("UPDATE sources SET review_status = 'approved' WHERE id = 1").run();
    }
  });

  test('寄送失敗會記錄原因並在下一輪重試', async () => {
    subscribeCategory(alice, 'lecture');
    createEvent('lecture');
    const { sent, mailer } = createFakeMailer();
    mailer.failing = true;

    const failed = await runNotificationCycle(mailer, BASE_URL, now);
    assert.deepEqual(failed, {
      dispatchedEvents: 1,
      sent: 0,
      failed: 1,
      skipped: 0,
      deferred: 0,
      digests: 0,
    });
    let [record] = notifications();
    assert.equal(record.status, 'pending');
    assert.equal(record.attempts, 1);
    assert.equal(record.last_error, 'SMTP 連線逾時');
    assert.equal(record.sent_at, null);

    mailer.failing = false;
    const retried = await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(retried.sent, 1);
    assert.equal(sent.length, 1);
    [record] = notifications();
    assert.equal(record.status, 'sent');
    assert.equal(record.attempts, 2);
    assert.equal(record.last_error, null);
  });

  test('重試用盡後標記為 failed，可手動排入重試', async () => {
    subscribeCategory(alice, 'lecture');
    createEvent('lecture');
    const { sent, mailer } = createFakeMailer();
    mailer.failing = true;
    for (let i = 0; i < MAX_SEND_ATTEMPTS + 2; i += 1) {
      await runNotificationCycle(mailer, BASE_URL, now);
    }
    let [record] = notifications();
    assert.equal(record.status, 'failed');
    assert.equal(record.attempts, MAX_SEND_ATTEMPTS);

    mailer.failing = false;
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 0, 'failed 不會自動再寄');

    assert.equal(retryFailedNotifications(now), 1);
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 1);
    [record] = notifications();
    assert.equal(record.status, 'sent');
  });

  test('寄出前已取消訂閱的待寄通知改為 skipped', async () => {
    subscribeCategory(alice, 'lecture');
    createEvent('lecture');
    const { sent, mailer } = createFakeMailer();
    mailer.failing = true;
    await runNotificationCycle(mailer, BASE_URL, now);

    unsubscribeCategory(alice, 'lecture');
    mailer.failing = false;
    const result = await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(result.skipped, 1);
    assert.equal(sent.length, 0);
    assert.equal(notifications()[0].status, 'skipped');
  });

  test('沒有通知信箱的使用者不排入通知；寄出前才清空信箱的待寄通知改為 skipped', async () => {
    const carol = createUser(null);
    subscribeCategory(carol, 'lecture');
    subscribeCategory(alice, 'lecture');
    const { sent, mailer } = createFakeMailer();
    mailer.failing = true;
    createEvent('lecture');
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.deepEqual(
      notifications().map((record) => record.user_id),
      [alice],
    );

    getDb().prepare('UPDATE users SET email = NULL WHERE id = ?').run(alice);
    try {
      mailer.failing = false;
      const result = await runNotificationCycle(mailer, BASE_URL, now);
      assert.equal(result.skipped, 1);
      assert.equal(sent.length, 0);
      assert.equal(notifications()[0].status, 'skipped');
    } finally {
      getDb().prepare("UPDATE users SET email = 'alice@example.com' WHERE id = ?").run(alice);
    }
  });

  test('追蹤來源的使用者會收到該來源的新活動，信中說明是因為追蹤來源', async () => {
    assert.equal(followSource(alice, 1), true);
    createEvent('sports');
    const { sent, mailer } = createFakeMailer();
    const result = await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(result.sent, 1);
    assert.equal(sent[0].to, 'alice@example.com');
    assert.match(sent[0].text, /你追蹤的來源「測試來源 1」有新活動/);
  });

  test('同時追蹤類別與來源時只寄一封，並以類別說明原因', async () => {
    subscribeCategory(alice, 'lecture');
    followSource(alice, 1);
    createEvent('lecture');
    const { sent, mailer } = createFakeMailer();
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 1);
    assert.match(sent[0].text, /你追蹤的「講座」類別有新活動/);
  });

  test('關閉 Email 通知的使用者不會收到通知，重新開啟後只收到之後的新活動', async () => {
    subscribeCategory(alice, 'lecture');
    setEmailNotifications(getDb(), alice, false);
    createEvent('lecture');
    const { sent, mailer } = createFakeMailer();
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 0);
    assert.equal(notifications().length, 0);

    setEmailNotifications(getDb(), alice, true);
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 0, '舊活動不補寄');
    createEvent('lecture');
    await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(sent.length, 1);
  });

  test('寄出前關閉通知或取消追蹤來源的待寄通知改為 skipped', async () => {
    followSource(alice, 1);
    followSource(bob, 1);
    createEvent('sports');
    const { sent, mailer } = createFakeMailer();
    mailer.failing = true;
    await runNotificationCycle(mailer, BASE_URL, now);

    setEmailNotifications(getDb(), alice, false);
    unfollowSource(bob, 1);
    mailer.failing = false;
    const result = await runNotificationCycle(mailer, BASE_URL, now);
    assert.equal(result.skipped, 2);
    assert.equal(sent.length, 0);
  });
});

describe('通知信內容', () => {
  const event = {
    id: 3,
    title: '<b>餐券</b> & 講座',
    categoryLabel: '餐飲／福利',
    startTime: '2026-10-12T00:00:00+08:00',
    endTime: '2026-10-15T00:00:00+08:00',
    allDay: true,
    location: null,
    originalUrl: 'https://example.com/a?x=1&y=2',
  };

  test('全天活動只顯示日期，結束日為實際的最後一天', () => {
    assert.equal(formatEventTime(event), '2026年10月12日 週一 – 2026年10月14日 週三');
    assert.equal(formatEventTime({ ...event, endTime: null }), '2026年10月12日 週一');
  });

  test('時間以台北時間顯示，跨日活動的結束時間帶日期', () => {
    const timed = { startTime: '2026-10-07T14:00:00+08:00', allDay: false };
    assert.equal(
      formatEventTime({ ...timed, endTime: '2026-10-07T16:00:00+08:00' }),
      '2026年10月7日 週三 14:00 – 16:00',
    );
    assert.equal(formatEventTime({ ...timed, endTime: null }), '2026年10月7日 週三 14:00');
    // UTC 16:30 是台北隔天 00:30
    assert.equal(
      formatEventTime({
        ...timed,
        startTime: '2026-10-07T23:00:00+08:00',
        endTime: '2026-10-07T16:30:00Z',
      }),
      '2026年10月7日 週三 23:00 – 2026年10月8日 週四 00:30',
    );
  });

  test('HTML 內容會跳脫特殊字元，沒有地點時顯示未提供', () => {
    const message = buildNewEventEmail(
      { email: 'a@example.com', displayName: '<Amy>' },
      event,
      BASE_URL,
    );
    assert.ok(message.html.includes('&lt;b&gt;餐券&lt;/b&gt; &amp; 講座'));
    assert.ok(message.html.includes('&lt;Amy&gt;'));
    assert.ok(message.html.includes('https://example.com/a?x=1&amp;y=2'));
    assert.ok(!message.html.includes('<b>'));
    assert.match(message.text, /地點：未提供/);
    assert.ok(message.text.includes('<b>餐券</b> & 講座'));
  });
});
