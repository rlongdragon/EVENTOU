import type { DatabaseSync } from 'node:sqlite';
import { taipeiNow } from '../events/events.dates.js';
import { maskStudentId } from '../auth/auth.service.js';

// 管理員對使用者的警告與停權（user_sanctions）。時間皆為 +08:00 的 ISO 字串，可直接比較。

export const REASON_MAX_LENGTH = 500;
/** 停權天數的上限；永久停權以 null 表示 */
export const SUSPENSION_MAX_DAYS = 365;
const DAY_MS = 24 * 3600000;

export interface ActiveSuspension {
  id: number;
  reason: string;
  createdAt: string;
  /** null 表示永久停權 */
  expiresAt: string | null;
}

export interface PendingWarning {
  id: number;
  reason: string;
  createdAt: string;
}

export interface SanctionRecord {
  id: number;
  kind: 'warning' | 'suspension';
  reason: string;
  createdAt: string;
  createdBy: { id: number; displayName: string } | null;
  expiresAt: string | null;
  acknowledgedAt: string | null;
  liftedAt: string | null;
  /** 停權目前是否有效（警告恆為 false） */
  active: boolean;
}

export interface AdminUserSummary {
  id: number;
  /** 遮蔽後的學號（個人資料，管理員頁面也不顯示完整學號） */
  studentId: string | null;
  displayName: string;
  role: 'user' | 'admin';
  createdAt: string;
  suspension: ActiveSuspension | null;
  warningCount: number;
  suspensionCount: number;
}

/** 使用者目前有效的停權；沒有時回傳 null */
export function getActiveSuspension(
  db: DatabaseSync,
  userId: number,
  now = new Date(),
): ActiveSuspension | null {
  const row = db
    .prepare(
      `SELECT id, reason, created_at, expires_at FROM user_sanctions
      WHERE user_id = ? AND kind = 'suspension' AND lifted_at IS NULL
        AND (expires_at IS NULL OR expires_at > ?)
      ORDER BY id DESC LIMIT 1`,
    )
    .get(userId, taipeiNow(now));
  if (!row) return null;
  return {
    id: Number(row.id),
    reason: String(row.reason),
    createdAt: String(row.created_at),
    expiresAt: row.expires_at === null ? null : String(row.expires_at),
  };
}

/** 使用者尚未按「我知道了」的警告，由舊到新 */
export function listPendingWarnings(db: DatabaseSync, userId: number): PendingWarning[] {
  return db
    .prepare(
      `SELECT id, reason, created_at FROM user_sanctions
      WHERE user_id = ? AND kind = 'warning' AND acknowledged_at IS NULL
      ORDER BY id`,
    )
    .all(userId)
    .map((row) => ({
      id: Number(row.id),
      reason: String(row.reason),
      createdAt: String(row.created_at),
    }));
}

/** 使用者確認已讀警告；警告不存在、不是自己的或已確認過時回傳 false */
export function acknowledgeWarning(
  db: DatabaseSync,
  input: { userId: number; warningId: number },
  now = new Date(),
): boolean {
  const result = db
    .prepare(
      `UPDATE user_sanctions SET acknowledged_at = ?
      WHERE id = ? AND user_id = ? AND kind = 'warning' AND acknowledged_at IS NULL`,
    )
    .run(taipeiNow(now), input.warningId, input.userId);
  return Number(result.changes) > 0;
}

export type SanctionError = 'user_not_found' | 'is_admin' | 'self' | 'already_suspended';

export type SanctionResult = { ok: true; id: number } | { ok: false; error: SanctionError };

function checkTarget(
  db: DatabaseSync,
  actorId: number,
  targetId: number,
): SanctionError | undefined {
  if (actorId === targetId) return 'self';
  const target = db.prepare('SELECT role FROM users WHERE id = ?').get(targetId);
  if (!target) return 'user_not_found';
  // 管理員之間不互相處分，要先降為一般使用者
  if (target.role === 'admin') return 'is_admin';
  return undefined;
}

/** 警告使用者；reason 須先驗證長度 */
export function warnUser(
  db: DatabaseSync,
  input: { actorId: number; userId: number; reason: string },
  now = new Date(),
): SanctionResult {
  const error = checkTarget(db, input.actorId, input.userId);
  if (error) return { ok: false, error };
  const row = db
    .prepare(
      `INSERT INTO user_sanctions (user_id, kind, reason, created_by, created_at)
      VALUES (?, 'warning', ?, ?, ?) RETURNING id`,
    )
    .get(input.userId, input.reason, input.actorId, taipeiNow(now));
  return { ok: true, id: Number(row?.id) };
}

/**
 * 停權使用者；durationDays 為 null 表示永久。
 * 已有有效停權時回傳 already_suspended（要先解除再重新停權）。
 */
export function suspendUser(
  db: DatabaseSync,
  input: { actorId: number; userId: number; reason: string; durationDays: number | null },
  now = new Date(),
): SanctionResult {
  const error = checkTarget(db, input.actorId, input.userId);
  if (error) return { ok: false, error };
  if (getActiveSuspension(db, input.userId, now)) {
    return { ok: false, error: 'already_suspended' };
  }
  const expiresAt =
    input.durationDays === null
      ? null
      : taipeiNow(new Date(now.getTime() + input.durationDays * DAY_MS));
  const row = db
    .prepare(
      `INSERT INTO user_sanctions (user_id, kind, reason, created_by, created_at, expires_at)
      VALUES (?, 'suspension', ?, ?, ?, ?) RETURNING id`,
    )
    .get(input.userId, input.reason, input.actorId, taipeiNow(now), expiresAt);
  return { ok: true, id: Number(row?.id) };
}

/** 解除使用者目前有效的停權；沒有有效停權時回傳 false */
export function liftSuspension(
  db: DatabaseSync,
  input: { actorId: number; userId: number },
  now = new Date(),
): boolean {
  const active = getActiveSuspension(db, input.userId, now);
  if (!active) return false;
  db.prepare('UPDATE user_sanctions SET lifted_at = ?, lifted_by = ? WHERE id = ?').run(
    taipeiNow(now),
    input.actorId,
    active.id,
  );
  return true;
}

function toSummary(db: DatabaseSync, row: Record<string, unknown>, now: Date): AdminUserSummary {
  const id = Number(row.id);
  return {
    id,
    studentId: row.student_id === null ? null : maskStudentId(String(row.student_id)),
    displayName: String(row.display_name),
    role: row.role === 'admin' ? 'admin' : 'user',
    createdAt: String(row.created_at),
    suspension: getActiveSuspension(db, id, now),
    warningCount: Number(row.warning_count),
    suspensionCount: Number(row.suspension_count),
  };
}

const SUMMARY_SELECT = `SELECT u.id, u.student_id, u.display_name, u.role, u.created_at,
    (SELECT COUNT(*) FROM user_sanctions s WHERE s.user_id = u.id AND s.kind = 'warning') AS warning_count,
    (SELECT COUNT(*) FROM user_sanctions s WHERE s.user_id = u.id AND s.kind = 'suspension') AS suspension_count
  FROM users u`;

export interface ListUsersOptions {
  /** 顯示名稱的部分比對，或完整學號 */
  query?: string;
  /** suspended：只列出目前被停權的使用者 */
  filter?: 'all' | 'suspended';
  limit: number;
  offset: number;
}

/** 管理員的使用者清單，最新加入的在前面 */
export function listUsers(
  db: DatabaseSync,
  options: ListUsersOptions,
  now = new Date(),
): { items: AdminUserSummary[]; total: number } {
  const where: string[] = [];
  const params: (string | number)[] = [];
  const query = options.query?.trim();
  if (query) {
    // LIKE 的萬用字元（% _）一律當成一般字元
    const escaped = query.replace(/[\\%_]/g, (char) => `\\${char}`);
    where.push(`(u.display_name LIKE ? ESCAPE '\\' OR u.student_id = ?)`);
    params.push(`%${escaped}%`, query);
  }
  if (options.filter === 'suspended') {
    where.push(
      `EXISTS (SELECT 1 FROM user_sanctions s WHERE s.user_id = u.id AND s.kind = 'suspension'
        AND s.lifted_at IS NULL AND (s.expires_at IS NULL OR s.expires_at > ?))`,
    );
    params.push(taipeiNow(now));
  }
  const clause = where.length > 0 ? ` WHERE ${where.join(' AND ')}` : '';
  const total = Number(
    db.prepare(`SELECT COUNT(*) AS count FROM users u${clause}`).get(...params)?.count,
  );
  const rows = db
    .prepare(`${SUMMARY_SELECT}${clause} ORDER BY u.id DESC LIMIT ? OFFSET ?`)
    .all(...params, options.limit, options.offset);
  return { items: rows.map((row) => toSummary(db, row, now)), total };
}

/** 單一使用者與完整的處分歷史（新到舊）；找不到使用者時回傳 undefined */
export function getUserDetail(
  db: DatabaseSync,
  userId: number,
  now = new Date(),
): { user: AdminUserSummary; sanctions: SanctionRecord[] } | undefined {
  const row = db.prepare(`${SUMMARY_SELECT} WHERE u.id = ?`).get(userId);
  if (!row) return undefined;
  const activeId = getActiveSuspension(db, userId, now)?.id;
  const sanctions = db
    .prepare(
      `SELECT s.id, s.kind, s.reason, s.created_at, s.expires_at, s.acknowledged_at, s.lifted_at,
        a.id AS actor_id, a.display_name AS actor_name
      FROM user_sanctions s LEFT JOIN users a ON a.id = s.created_by
      WHERE s.user_id = ? ORDER BY s.id DESC`,
    )
    .all(userId)
    .map((item): SanctionRecord => {
      const id = Number(item.id);
      return {
        id,
        kind: item.kind === 'suspension' ? 'suspension' : 'warning',
        reason: String(item.reason),
        createdAt: String(item.created_at),
        createdBy:
          item.actor_id === null
            ? null
            : { id: Number(item.actor_id), displayName: String(item.actor_name) },
        expiresAt: item.expires_at === null ? null : String(item.expires_at),
        acknowledgedAt: item.acknowledged_at === null ? null : String(item.acknowledged_at),
        liftedAt: item.lifted_at === null ? null : String(item.lifted_at),
        active: id === activeId,
      };
    });
  return { user: toSummary(db, row, now), sanctions };
}
