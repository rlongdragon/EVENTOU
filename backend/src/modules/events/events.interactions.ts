import type { DatabaseSync } from 'node:sqlite';
import {
  BEHAVIOR_SETTINGS,
  buildBehaviorProfile,
  isEmptyBehaviorProfile,
  type BehaviorProfile,
  type InteractionKind,
  type InteractionSample,
} from './events.behavior.js';
import { gradeFromAdmissionYear, type RelevanceProfile } from './events.relevance.js';
import { isDepartment, isEventTopic, type EventCategory } from './events.types.js';

// #108 行為紀錄：寫入 event_interactions、讀出行為偏好、清除與刪除過期資料。
// 行為紀錄屬個人資料：只在後端計算推薦，不出現在公開 API 與紀錄檔，也不送給 LLM。

const DAY_MS = 86400000;
const TAIPEI_OFFSET_MS = 8 * 3600000;

/** 台北時間當天 00:00 的時間點 */
export function taipeiDayStart(now: Date): Date {
  const taipei = new Date(now.getTime() + TAIPEI_OFFSET_MS);
  return new Date(
    Date.UTC(taipei.getUTCFullYear(), taipei.getUTCMonth(), taipei.getUTCDate()) - TAIPEI_OFFSET_MS,
  );
}

/** 使用者是否開啟個人化；關閉時不記錄任何行為。 */
function personalizeEnabled(db: DatabaseSync, userId: number): boolean {
  const row = db.prepare('SELECT personalize FROM users WHERE id = ?').get(userId);
  return Number(row?.personalize) === 1;
}

/**
 * 記錄一筆行為；使用者關閉個人化時不記錄。同一活動的 view 一天只記一次，
 * 避免一直重新整理就把分數灌高。回傳是否有寫入。
 */
export function recordInteraction(
  db: DatabaseSync,
  input: { userId: number; eventId: number; kind: InteractionKind; value?: number | null },
  now = new Date(),
): boolean {
  if (!personalizeEnabled(db, input.userId)) return false;
  if (input.kind === 'view') {
    const seenToday = db
      .prepare(
        `SELECT 1 FROM event_interactions
        WHERE user_id = ? AND event_id = ? AND kind = 'view' AND created_at >= ? LIMIT 1`,
      )
      .get(input.userId, input.eventId, taipeiDayStart(now).toISOString());
    if (seenToday) return false;
  }
  db.prepare(
    `INSERT INTO event_interactions (user_id, event_id, kind, value, created_at)
    VALUES (?, ?, ?, ?, ?)`,
  ).run(input.userId, input.eventId, input.kind, input.value ?? null, now.toISOString());
  return true;
}

/** 讀出保留期間內的行為，連同當時活動的領域、類別與來源，算成行為偏好。 */
export function loadBehaviorProfile(
  db: DatabaseSync,
  userId: number,
  now = new Date(),
): BehaviorProfile {
  const since = new Date(now.getTime() - BEHAVIOR_SETTINGS.retentionDays * DAY_MS).toISOString();
  const rows = db
    .prepare(
      `SELECT i.event_id, i.kind, i.value, i.created_at, e.category, e.topics, e.source_id
      FROM event_interactions i
      JOIN events e ON e.id = i.event_id
      WHERE i.user_id = ? AND i.created_at >= ?
      ORDER BY i.id`,
    )
    .all(userId, since);
  const samples: InteractionSample[] = rows.map((row) => {
    const topics: unknown = JSON.parse(String(row.topics ?? '[]'));
    return {
      eventId: Number(row.event_id),
      kind: String(row.kind) as InteractionKind,
      value: row.value === null ? null : Number(row.value),
      createdAt: String(row.created_at),
      category: String(row.category) as EventCategory,
      topics: Array.isArray(topics) ? topics.filter(isEventTopic) : [],
      sourceId: row.source_id === null ? null : Number(row.source_id),
    };
  });
  return buildBehaviorProfile(samples, now);
}

/** 使用者按「清除我的行為紀錄」：刪除全部明細，回傳刪除筆數。 */
export function clearInteractions(db: DatabaseSync, userId: number): number {
  const result = db.prepare('DELETE FROM event_interactions WHERE user_id = ?').run(userId);
  return Number(result.changes);
}

/** 刪除超過保留期間（90 天）的明細；由通知排程定期呼叫。 */
export function purgeOldInteractions(db: DatabaseSync, now = new Date()): number {
  const before = new Date(now.getTime() - BEHAVIOR_SETTINGS.retentionDays * DAY_MS).toISOString();
  const result = db.prepare('DELETE FROM event_interactions WHERE created_at < ?').run(before);
  return Number(result.changes);
}

/**
 * 使用者的相關度設定：系所、年級、偏好領域（#88、#98）與行為偏好（#108）。
 * 關閉個人化，或四者都沒有時回傳 null（不做個人化排序）。
 */
export function relevanceProfileForUser(
  db: DatabaseSync,
  userId: number,
  now = new Date(),
): RelevanceProfile | null {
  const row = db
    .prepare(
      'SELECT personalize, department, admission_year, interest_topics FROM users WHERE id = ?',
    )
    .get(userId);
  if (!row || Number(row.personalize) !== 1) return null;
  const department = isDepartment(row.department) ? row.department : null;
  const grade = gradeFromAdmissionYear(
    row.admission_year === null ? null : Number(row.admission_year),
    now,
  );
  const parsed: unknown = JSON.parse(String(row.interest_topics ?? '[]'));
  const interests = Array.isArray(parsed) ? parsed.filter(isEventTopic) : [];
  const behavior = loadBehaviorProfile(db, userId, now);
  if (!department && grade === null && !interests.length && isEmptyBehaviorProfile(behavior)) {
    return null;
  }
  return { department, grade, interests, behavior };
}
