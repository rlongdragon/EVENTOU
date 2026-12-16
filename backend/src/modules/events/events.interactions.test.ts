import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, describe, test } from 'node:test';
import { createApp } from '../../app.js';
import { closeDb, getDb, migrate } from '../../db/index.js';
import { createTestUser } from '../auth/auth.testHelpers.js';
import { seedSources } from '../sources/sources.testHelpers.js';
import { purgeOldInteractions, recordInteraction } from './events.interactions.js';
import { processAnnouncement } from './events.service.js';
import type { EventTopic } from './events.types.js';

process.env.DATABASE_PATH = ':memory:';

let server: Server;
let baseUrl: string;
let counter = 0;

// 活動放在 2099 年，搜尋結果不受執行日期影響
function addEvent(title: string, topics: EventTopic[]): number {
  counter += 1;
  const event = processAnnouncement(
    getDb(),
    {
      sourceId: 1,
      url: `https://www.ntou.edu.tw/interaction-test/${counter}`,
      title,
      rawContent: '活動日期：2099/10/07 14:00-16:00\n地點：甲子廳',
      publishedAt: '2099-01-01',
      fetchedAt: '2099-01-01',
    },
    { defaultCategory: 'lecture' },
  );
  getDb()
    .prepare('UPDATE events SET topics = ? WHERE id = ?')
    .run(JSON.stringify(topics), event.id);
  return event.id;
}

async function request(method: string, path: string, cookie?: string, body?: unknown) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

function interactions(userId: number) {
  return getDb()
    .prepare('SELECT event_id, kind, value FROM event_interactions WHERE user_id = ? ORDER BY id')
    .all(userId)
    .map((row) => ({ eventId: Number(row.event_id), kind: String(row.kind), value: row.value }));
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
  getDb().exec('DELETE FROM event_interactions');
});

after(() => {
  server.close();
  closeDb();
});

describe('行為紀錄（#108）', () => {
  test('點進活動頁記為 view，同一活動一天只記一次；訪客不記錄', async () => {
    const user = createTestUser();
    const eventId = addEvent('資安講座', ['security']);
    await request('GET', `/api/events/${eventId}`, user.cookie);
    await request('GET', `/api/events/${eventId}`, user.cookie);
    await request('GET', `/api/events/${eventId}`);
    assert.deepEqual(interactions(user.id), [{ eventId, kind: 'view', value: null }]);
  });

  test('加入／隱藏行事曆、評分、按讚、留言與點外部連結都會記錄', async () => {
    const user = createTestUser();
    const other = createTestUser();
    const eventId = addEvent('AI 工作坊', ['ai']);
    await request('PUT', `/api/calendars/events/${eventId}/mark`, user.cookie, { state: 'added' });
    await request('PUT', `/api/calendars/events/${eventId}/mark`, user.cookie, { state: 'hidden' });
    await request('PUT', `/api/events/${eventId}/ratings`, user.cookie, { score: 5 });
    const comment = await request('POST', `/api/events/${eventId}/comments`, other.cookie, {
      content: '有人要一起去嗎？',
    });
    await request(
      'PUT',
      `/api/events/${eventId}/comments/${comment.body.comment.id}/like`,
      user.cookie,
    );
    await request('POST', `/api/events/${eventId}/comments`, user.cookie, { content: '我要去！' });
    const click = await request('POST', `/api/events/${eventId}/interactions`, user.cookie, {
      kind: 'outbound_click',
    });
    assert.equal(click.status, 204);
    assert.deepEqual(
      interactions(user.id).map(({ kind, value }) => [kind, value]),
      [
        ['calendar_add', null],
        ['calendar_hide', null],
        ['rating', 5],
        ['like', null],
        ['comment', null],
        ['outbound_click', null],
      ],
    );
  });

  test('外部連結 API 只接受 outbound_click，且需要登入', async () => {
    const user = createTestUser();
    const eventId = addEvent('說明會', ['career']);
    const invalid = await request('POST', `/api/events/${eventId}/interactions`, user.cookie, {
      kind: 'calendar_add',
    });
    assert.equal(invalid.status, 400);
    const guest = await request('POST', `/api/events/${eventId}/interactions`, undefined, {
      kind: 'outbound_click',
    });
    assert.equal(guest.status, 401);
    assert.deepEqual(interactions(user.id), []);
  });

  test('關閉個人化時不記錄；可以清除自己的紀錄', async () => {
    const user = createTestUser();
    const eventId = addEvent('資安講座', ['security']);
    await request('GET', `/api/events/${eventId}`, user.cookie);
    assert.equal(interactions(user.id).length, 1);

    const cleared = await request('DELETE', '/api/auth/me/interactions', user.cookie);
    assert.deepEqual(cleared.body, { cleared: 1 });
    assert.deepEqual(interactions(user.id), []);

    getDb().prepare('UPDATE users SET personalize = 0 WHERE id = ?').run(user.id);
    await request('POST', `/api/events/${eventId}/interactions`, user.cookie, {
      kind: 'outbound_click',
    });
    assert.deepEqual(interactions(user.id), []);
  });

  test('超過 90 天的明細會被刪除', () => {
    const user = createTestUser();
    const eventId = addEvent('舊活動', ['it']);
    const now = new Date('2099-06-01T00:00:00Z');
    recordInteraction(
      getDb(),
      { userId: user.id, eventId, kind: 'outbound_click' },
      new Date('2099-02-01T00:00:00Z'),
    );
    recordInteraction(
      getDb(),
      { userId: user.id, eventId, kind: 'outbound_click' },
      new Date('2099-05-20T00:00:00Z'),
    );
    assert.equal(purgeOldInteractions(getDb(), now), 1);
    assert.equal(interactions(user.id).length, 1);
  });

  test('只有行為紀錄的使用者也有「跟我相關」，常看的領域排在前面', async () => {
    const user = createTestUser();
    const security = addEvent('資安攻防講座', ['security']);
    const arts = addEvent('藝術賞析講座', ['arts']);
    const liked = addEvent('資安競賽說明', ['security']);

    const before = await request('GET', '/api/events?page_size=50', user.cookie);
    assert.equal(before.body.personal.active, false);

    await request('PUT', `/api/calendars/events/${liked}/mark`, user.cookie, { state: 'added' });
    await request('POST', `/api/events/${liked}/interactions`, user.cookie, {
      kind: 'outbound_click',
    });
    const personal = await request('GET', '/api/events?page_size=50', user.cookie);
    assert.equal(personal.body.personal.active, true);
    const ids = personal.body.items.map((item: { id: number }) => item.id);
    assert.ok(ids.includes(security), '同領域的新活動被推薦');
    assert.ok(!ids.includes(arts), '不相關的活動不列入');
  });
});
