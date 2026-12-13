import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../../app.js';
import { closeDb, getDb, migrate } from '../../db/index.js';
import { createTestUser } from '../auth/auth.testHelpers.js';
import { processAnnouncement } from '../events/events.service.js';
import type { RawAnnouncement } from '../events/events.types.js';
import {
  acknowledgeWarning,
  getActiveSuspension,
  liftSuspension,
  listPendingWarnings,
  suspendUser,
  warnUser,
} from './moderation.service.js';

process.env.DATABASE_PATH = ':memory:';

const reference = '2026-10-01T09:00:00+08:00';
const raw: RawAnnouncement = {
  sourceId: 1,
  url: 'https://www.ntou.edu.tw/event/moderation-1',
  title: '海大講座',
  rawContent: '活動日期：2026/10/07 14:00-16:00\n地點：甲子廳\n主辦單位：國立臺灣海洋大學',
  publishedAt: reference,
  fetchedAt: reference,
};

let server: Server;
let baseUrl: string;
let eventId: number;

before(async () => {
  migrate();
  getDb()
    .prepare(
      "INSERT INTO users (student_id, email, display_name) VALUES ('S0000001', 'seed@example.com', 'seed')",
    )
    .run();
  getDb()
    .prepare(
      "INSERT INTO sources (name, url, type, submitted_by) VALUES ('測試來源', 'https://example.com/s', 'other', 1)",
    )
    .run();
  eventId = processAnnouncement(getDb(), raw, { defaultCategory: 'lecture' }).id;
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
  closeDb();
});

/** JSON.parse 的回傳型別（測試只讀取回應中的欄位） */
type Json = ReturnType<typeof JSON.parse>;

async function request(
  method: string,
  path: string,
  options: { cookie?: string; body?: unknown } = {},
): Promise<{ status: number; body: Json }> {
  const headers: Record<string, string> = {};
  if (options.cookie) headers.Cookie = options.cookie;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : {} };
}

const admin = () => createTestUser({ role: 'admin', displayName: '管理員甲' });

describe('處分的服務邏輯', () => {
  test('警告：寫入後出現在待確認清單，只有本人能確認，確認後不再出現', () => {
    const actor = admin();
    const user = createTestUser();
    const other = createTestUser();
    const result = warnUser(getDb(), { actorId: actor.id, userId: user.id, reason: '留言不當' });
    assert.ok(result.ok);

    assert.deepEqual(
      listPendingWarnings(getDb(), user.id).map((w) => w.reason),
      ['留言不當'],
    );
    const warningId = result.ok ? result.id : 0;
    assert.equal(acknowledgeWarning(getDb(), { userId: other.id, warningId }), false);
    assert.equal(acknowledgeWarning(getDb(), { userId: user.id, warningId }), true);
    assert.equal(acknowledgeWarning(getDb(), { userId: user.id, warningId }), false);
    assert.equal(listPendingWarnings(getDb(), user.id).length, 0);
  });

  test('停權：指定天數到期後自動恢復，永久停權不會到期', () => {
    const actor = admin();
    const timed = createTestUser();
    const permanent = createTestUser();
    const now = new Date('2026-12-01T00:00:00Z');
    assert.ok(
      suspendUser(
        getDb(),
        { actorId: actor.id, userId: timed.id, reason: '洗版', durationDays: 7 },
        now,
      ).ok,
    );
    assert.ok(
      suspendUser(
        getDb(),
        { actorId: actor.id, userId: permanent.id, reason: '嚴重違規', durationDays: null },
        now,
      ).ok,
    );

    const day6 = new Date('2026-12-07T00:00:00Z');
    const day8 = new Date('2026-12-09T00:00:00Z');
    assert.ok(getActiveSuspension(getDb(), timed.id, day6));
    assert.equal(getActiveSuspension(getDb(), timed.id, day8), null);
    assert.equal(getActiveSuspension(getDb(), permanent.id, day8)?.expiresAt, null);
    assert.equal(
      getActiveSuspension(getDb(), timed.id, day6)?.expiresAt,
      '2026-12-08T08:00:00+08:00',
    );
  });

  test('已有有效停權時不能重複停權；解除後可以再停權；到期的停權不擋重新停權', () => {
    const actor = admin();
    const user = createTestUser();
    const now = new Date('2026-12-01T00:00:00Z');
    const input = { actorId: actor.id, userId: user.id, reason: '違規', durationDays: 1 };
    assert.ok(suspendUser(getDb(), input, now).ok);
    const again = suspendUser(getDb(), input, now);
    assert.deepEqual(again, { ok: false, error: 'already_suspended' });

    assert.equal(liftSuspension(getDb(), { actorId: actor.id, userId: user.id }, now), true);
    assert.equal(liftSuspension(getDb(), { actorId: actor.id, userId: user.id }, now), false);
    assert.ok(suspendUser(getDb(), input, now).ok);

    const later = new Date('2026-12-05T00:00:00Z');
    assert.equal(getActiveSuspension(getDb(), user.id, later), null);
    assert.ok(suspendUser(getDb(), input, later).ok);
  });

  test('不能處分自己、其他管理員或不存在的使用者', () => {
    const actor = admin();
    const otherAdmin = admin();
    const base = { reason: '測試', durationDays: 1 };
    assert.deepEqual(suspendUser(getDb(), { actorId: actor.id, userId: actor.id, ...base }), {
      ok: false,
      error: 'self',
    });
    assert.deepEqual(suspendUser(getDb(), { actorId: actor.id, userId: otherAdmin.id, ...base }), {
      ok: false,
      error: 'is_admin',
    });
    assert.deepEqual(warnUser(getDb(), { actorId: actor.id, userId: 999999, reason: '測試' }), {
      ok: false,
      error: 'user_not_found',
    });
  });
});

describe('管理員的使用者管理 API', () => {
  test('訪客回 401、一般使用者回 403', async () => {
    const user = createTestUser();
    for (const [method, path] of [
      ['GET', '/api/admin/users'],
      ['GET', `/api/admin/users/${user.id}`],
      ['POST', `/api/admin/users/${user.id}/warnings`],
      ['POST', `/api/admin/users/${user.id}/suspensions`],
      ['POST', `/api/admin/users/${user.id}/suspensions/lift`],
    ] as const) {
      const body = method === 'POST' ? {} : undefined;
      assert.equal((await request(method, path, { body })).status, 401, `${method} ${path}`);
      assert.equal(
        (await request(method, path, { cookie: user.cookie, body })).status,
        403,
        `${method} ${path}`,
      );
    }
  });

  test('清單：以顯示名稱或完整學號搜尋，學號回傳時已遮蔽，萬用字元當一般字元', async () => {
    const actor = admin();
    const target = createTestUser({ studentId: 'Z1234567', displayName: '小明_測試' });
    createTestUser({ displayName: '小明X測試' });

    const byName = await request('GET', `/api/admin/users?q=${encodeURIComponent('小明_測試')}`, {
      cookie: actor.cookie,
    });
    assert.deepEqual(
      byName.body.items.map((u: { id: number }) => u.id),
      [target.id],
    );
    assert.equal(byName.body.items[0].studentId, 'Z1234*');

    const byStudentId = await request('GET', '/api/admin/users?q=Z1234567', {
      cookie: actor.cookie,
    });
    assert.deepEqual(
      byStudentId.body.items.map((u: { id: number }) => u.id),
      [target.id],
    );
    // 只輸入學號的一部分不會比對到（避免從結果反推學號）
    const partial = await request('GET', '/api/admin/users?q=Z12345', { cookie: actor.cookie });
    assert.equal(partial.body.items.length, 0);
  });

  test('警告與停權的完整流程：歷史、狀態、解除', async () => {
    const actor = admin();
    const target = createTestUser({ displayName: '被處分的人' });

    const warned = await request('POST', `/api/admin/users/${target.id}/warnings`, {
      cookie: actor.cookie,
      body: { reason: '  留言含人身攻擊  ' },
    });
    assert.equal(warned.status, 201);
    assert.equal(warned.body.user.warningCount, 1);
    assert.equal(warned.body.sanctions[0].reason, '留言含人身攻擊');
    assert.equal(warned.body.sanctions[0].createdBy.displayName, '管理員甲');

    const suspended = await request('POST', `/api/admin/users/${target.id}/suspensions`, {
      cookie: actor.cookie,
      body: { reason: '再次違規', durationDays: 7 },
    });
    assert.equal(suspended.status, 201);
    assert.equal(suspended.body.user.suspension.reason, '再次違規');
    assert.ok(suspended.body.sanctions[0].active);

    const filtered = await request('GET', '/api/admin/users?filter=suspended', {
      cookie: actor.cookie,
    });
    assert.ok(filtered.body.items.some((u: { id: number }) => u.id === target.id));

    const duplicate = await request('POST', `/api/admin/users/${target.id}/suspensions`, {
      cookie: actor.cookie,
      body: { reason: '重複', durationDays: 1 },
    });
    assert.equal(duplicate.status, 409);

    const lifted = await request('POST', `/api/admin/users/${target.id}/suspensions/lift`, {
      cookie: actor.cookie,
    });
    assert.equal(lifted.status, 200);
    assert.equal(lifted.body.user.suspension, null);
    assert.equal(lifted.body.sanctions[0].active, false);
    assert.ok(lifted.body.sanctions[0].liftedAt);
    const again = await request('POST', `/api/admin/users/${target.id}/suspensions/lift`, {
      cookie: actor.cookie,
    });
    assert.equal(again.status, 409);

    const after = await request('GET', '/api/admin/users?filter=suspended', {
      cookie: actor.cookie,
    });
    assert.ok(!after.body.items.some((u: { id: number }) => u.id === target.id));
  });

  test('驗證原因與天數，也不能處分自己或管理員', async () => {
    const actor = admin();
    const other = admin();
    const target = createTestUser();
    const path = `/api/admin/users/${target.id}`;
    const post = (suffix: string, body: unknown) =>
      request('POST', `${path}/${suffix}`, { cookie: actor.cookie, body });

    assert.equal((await post('warnings', {})).status, 400);
    assert.equal((await post('warnings', { reason: '   ' })).status, 400);
    assert.equal((await post('warnings', { reason: 'x'.repeat(501) })).status, 400);
    for (const durationDays of [0, -1, 1.5, 366, '7', true]) {
      const result = await post('suspensions', { reason: '違規', durationDays });
      assert.equal(result.status, 400, `durationDays=${String(durationDays)}`);
      assert.equal(result.body.error, 'invalid_duration');
    }
    assert.equal((await post('suspensions', { reason: '違規' })).status, 201); // 省略 = 永久
    assert.equal(
      (
        await request('POST', `/api/admin/users/${actor.id}/warnings`, {
          cookie: actor.cookie,
          body: { reason: '自己' },
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await request('POST', `/api/admin/users/${other.id}/suspensions`, {
          cookie: actor.cookie,
          body: { reason: '管理員' },
        })
      ).status,
      400,
    );
    assert.equal(
      (await request('GET', '/api/admin/users/999999', { cookie: actor.cookie })).status,
      404,
    );
    assert.equal(
      (await request('GET', '/api/admin/users/abc', { cookie: actor.cookie })).status,
      404,
    );
  });
});

describe('使用者端：警告橫幅與停權限制', () => {
  test('/api/auth/me 帶出待確認的警告與目前的停權，確認警告後消失', async () => {
    const actor = admin();
    const user = createTestUser();
    await request('POST', `/api/admin/users/${user.id}/warnings`, {
      cookie: actor.cookie,
      body: { reason: '請注意用語' },
    });

    const me = await request('GET', '/api/auth/me', { cookie: user.cookie });
    assert.equal(me.body.user.warnings.length, 1);
    assert.equal(me.body.user.warnings[0].reason, '請注意用語');
    assert.equal(me.body.user.suspension, null);

    const warningId = me.body.user.warnings[0].id;
    assert.equal(
      (await request('POST', `/api/auth/me/warnings/${warningId}/acknowledge`)).status,
      401,
    );
    const ack = await request('POST', `/api/auth/me/warnings/${warningId}/acknowledge`, {
      cookie: user.cookie,
    });
    assert.equal(ack.status, 200);
    assert.deepEqual(ack.body.user.warnings, []);
    assert.equal(
      (
        await request('POST', `/api/auth/me/warnings/${warningId}/acknowledge`, {
          cookie: user.cookie,
        })
      ).status,
      404,
    );
    // 別人的警告不能代為確認
    const stranger = createTestUser();
    assert.equal(
      (
        await request('POST', `/api/auth/me/warnings/${warningId}/acknowledge`, {
          cookie: stranger.cookie,
        })
      ).status,
      404,
    );
  });

  test('被停權的使用者不能留言、評分、按讚、檢舉、提交來源，仍可登入、瀏覽與刪除自己的留言', async () => {
    const actor = admin();
    const author = createTestUser();
    const user = createTestUser();
    const commentRes = await request('POST', `/api/events/${eventId}/comments`, {
      cookie: author.cookie,
      body: { content: '別人的留言' },
    });
    const otherCommentId = commentRes.body.comment.id;
    const ownRes = await request('POST', `/api/events/${eventId}/comments`, {
      cookie: user.cookie,
      body: { content: '停權前的留言' },
    });
    const ownCommentId = ownRes.body.comment.id;

    await request('POST', `/api/admin/users/${user.id}/suspensions`, {
      cookie: actor.cookie,
      body: { reason: '洗版', durationDays: 3 },
    });

    const blocked = [
      request('POST', `/api/events/${eventId}/comments`, {
        cookie: user.cookie,
        body: { content: '停權後留言' },
      }),
      request('PATCH', `/api/events/${eventId}/comments/${ownCommentId}`, {
        cookie: user.cookie,
        body: { content: '改內容' },
      }),
      request('PUT', `/api/events/${eventId}/comments/${otherCommentId}/like`, {
        cookie: user.cookie,
      }),
      request('POST', `/api/events/${eventId}/comments/${otherCommentId}/reports`, {
        cookie: user.cookie,
        body: { reason: 'spam' },
      }),
      request('PUT', `/api/events/${eventId}/ratings`, {
        cookie: user.cookie,
        body: { score: 5 },
      }),
      request('POST', '/api/sources', {
        cookie: user.cookie,
        body: { name: '來源', url: 'https://x.example.com', type: 'other' },
      }),
    ];
    for (const result of await Promise.all(blocked)) {
      assert.equal(result.status, 403);
      assert.equal(result.body.error, 'suspended');
      assert.equal(result.body.suspension.reason, '洗版');
    }

    const me = await request('GET', '/api/auth/me', { cookie: user.cookie });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.suspension.reason, '洗版');
    assert.equal(
      (await request('GET', `/api/events/${eventId}/comments`, { cookie: user.cookie })).status,
      200,
    );
    assert.equal(
      (
        await request('DELETE', `/api/events/${eventId}/comments/${ownCommentId}`, {
          cookie: user.cookie,
        })
      ).status,
      204,
    );

    await request('POST', `/api/admin/users/${user.id}/suspensions/lift`, { cookie: actor.cookie });
    const after = await request('POST', `/api/events/${eventId}/comments`, {
      cookie: user.cookie,
      body: { content: '解除後留言' },
    });
    assert.equal(after.status, 201);
  });

  test('管理員不受停權檢查影響（無法被停權，也沒有停權紀錄）', async () => {
    const actor = admin();
    const result = await request('POST', `/api/events/${eventId}/comments`, {
      cookie: actor.cookie,
      body: { content: '管理員留言' },
    });
    assert.equal(result.status, 201);
  });
});
