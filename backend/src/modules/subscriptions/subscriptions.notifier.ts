import type { DatabaseSync } from 'node:sqlite';
import { getDb } from '../../db/index.js';
import { behaviorReason } from '../events/events.behavior.js';
import {
  purgeOldInteractions,
  relevanceProfileForUser,
  taipeiDayStart,
} from '../events/events.interactions.js';
import {
  relevanceScore,
  type RelevanceProfile,
  type RelevanceTarget,
} from '../events/events.relevance.js';
import type { EventCategory, EventTopic } from '../events/events.types.js';
import {
  DEPARTMENT_LABELS,
  EVENT_CATEGORY_LABELS,
  EVENT_TOPIC_LABELS,
  isDepartment,
  isEventAudience,
  isEventTopic,
} from '../events/events.types.js';
import type { ReviewStatus } from '../sources/sourceTypes.js';
import {
  buildDigestEmail,
  buildNewEventEmail,
  type DigestItem,
  type NotificationEvent,
  type NotificationReason,
} from './subscriptions.email.js';
import type { Mailer } from './subscriptions.mailer.js';
import {
  digestDueAt,
  getPushSettings,
  inQuietHours,
  planDelivery,
  pushScore,
  type Delivery,
  type PushSettings,
} from './subscriptions.push.js';
import { isEventCategory, listEventSubscribers } from './subscriptions.service.js';

// US-08 新活動 Email 通知，#108 加上個人化推播。
// 不依賴 Event upsert 的回傳值：以「這個活動有沒有派送紀錄」判斷是不是新活動，
// 所以重跑擷取、活動內容更新都不會重複通知；needs_review 轉為 published 時才第一次通知。
// 派送時依推播分數決定即時寄送或併入每日摘要；即時信超過每日上限或落在勿擾時段時改併入摘要。

/** 寄送狀態：pending 等待寄送或重試、sent 已寄出、failed 重試用盡、skipped 寄出前已取消追蹤、關閉通知或活動已下架。 */
export const NOTIFICATION_STATUSES = ['pending', 'sent', 'failed', 'skipped'] as const;

export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

/** 同一封通知最多嘗試寄送的次數，超過後標記為 failed。 */
export const MAX_SEND_ATTEMPTS = 5;

/** 每則通知最多列出幾個推薦原因 */
const MAX_REASONS = 3;

const APPROVED: ReviewStatus = 'approved';
const DAY_MS = 86400000;
const MAX_ERROR_LENGTH = 500;

export interface NotificationCycleResult {
  /** 這次新派送的活動數 */
  dispatchedEvents: number;
  /** 寄出的通知則數（即時信一封一則；摘要一封可能包含多則） */
  sent: number;
  /** 這次寄送失敗的則數（之後會重試，直到 MAX_SEND_ATTEMPTS） */
  failed: number;
  skipped: number;
  /** 因每日上限或勿擾時段，從即時改為併入摘要的則數 */
  deferred: number;
  /** 寄出的摘要信封數 */
  digests: number;
}

function sqliteTime(now: Date): string {
  return now.toISOString().slice(0, 19).replace('T', ' ');
}

/** 活動是否已經結束；沒有結束時間時，全天活動算到當天結束，其餘算到開始時間。 */
function hasEnded(
  event: { startTime: string; endTime: string | null; allDay: boolean },
  now: Date,
): boolean {
  const start = new Date(event.startTime).getTime();
  const end = event.endTime
    ? new Date(event.endTime).getTime()
    : start + (event.allDay ? DAY_MS : 0);
  return end <= now.getTime();
}

function jsonList(value: unknown): unknown[] {
  const parsed: unknown = JSON.parse(String(value ?? '[]'));
  return Array.isArray(parsed) ? parsed : [];
}

interface FollowMatch {
  category: boolean;
  topic: EventTopic | null;
  sourceName: string | null;
}

/** 使用者是因為追蹤了什麼而收到這個活動 */
function followMatch(
  db: DatabaseSync,
  userId: number,
  event: { category: EventCategory; sourceId: number; topics: EventTopic[] },
): FollowMatch {
  const row = db
    .prepare(
      `SELECT
        EXISTS (SELECT 1 FROM category_subscriptions WHERE user_id = ? AND category = ?) AS category,
        (SELECT s.name FROM source_follows sf JOIN sources s ON s.id = sf.source_id
          WHERE sf.user_id = ? AND sf.source_id = ?) AS source_name,
        (SELECT ut.value FROM users u, json_each(u.interest_topics) ut
          WHERE u.id = ? AND ut.value IN (SELECT value FROM json_each(?)) LIMIT 1) AS topic`,
    )
    .get(userId, event.category, userId, event.sourceId, userId, JSON.stringify(event.topics));
  const sourceName = row?.source_name;
  return {
    category: Number(row?.category) === 1,
    topic: isEventTopic(row?.topic) ? row.topic : null,
    sourceName: sourceName === null || sourceName === undefined ? null : String(sourceName),
  };
}

/** 推薦原因：追蹤了什麼、系所是否符合、行為偏好（例如「你常看「資安」相關活動」），最多三項 */
function recommendationReasons(
  follow: FollowMatch,
  profile: RelevanceProfile | null,
  target: RelevanceTarget,
): string[] {
  const why: string[] = [];
  if (follow.category) why.push(`你追蹤了「${EVENT_CATEGORY_LABELS[target.category]}」類別`);
  if (follow.topic) why.push(`你追蹤了「${EVENT_TOPIC_LABELS[follow.topic]}」領域`);
  if (follow.sourceName) why.push(`你追蹤了來源「${follow.sourceName}」`);
  if (profile?.department && target.audienceDepartments.includes(profile.department)) {
    why.push(`適合${DEPARTMENT_LABELS[profile.department]}`);
  }
  const behavior = profile?.behavior ? behaviorReason(profile.behavior, target) : null;
  if (behavior) why.push(behavior);
  return why.slice(0, MAX_REASONS);
}

/**
 * 找出還沒派送過的已發布活動，替目前追蹤該類別、領域或來源、且開啟 Email 通知的使用者建立寄送紀錄，
 * 並依推播分數決定即時寄送或併入每日摘要（#108）。每個活動只會派送一次；已經結束的活動只記錄為已派送，不通知。
 */
export function dispatchNewEvents(now = new Date()): number {
  const db = getDb();
  const events = db
    .prepare(
      `SELECT e.id, e.category, e.topics, e.audiences, e.audience_departments, e.audience_grades,
        e.source_id, e.start_time, e.end_time, e.all_day,
        (SELECT count(*) FROM calendar_event_marks m
          WHERE m.event_id = e.id AND m.state = 'added') AS popularity
      FROM published_events e
      JOIN sources s ON s.id = e.source_id
      LEFT JOIN event_notification_dispatches d ON d.event_id = e.id
      WHERE d.event_id IS NULL AND s.review_status = ?
      ORDER BY e.id`,
    )
    .all(APPROVED);
  const insertNotification = db.prepare(
    `INSERT INTO event_notifications (event_id, user_id, delivery, reasons, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (event_id, user_id) DO NOTHING`,
  );
  const insertDispatch = db.prepare(
    'INSERT INTO event_notification_dispatches (event_id, dispatched_at) VALUES (?, ?)',
  );
  const timestamp = sqliteTime(now);
  // 同一輪派送多個活動時，每位使用者的相關度設定（含行為偏好）只算一次
  const profiles = new Map<number, RelevanceProfile | null>();
  const profileOf = (userId: number) => {
    if (!profiles.has(userId)) profiles.set(userId, relevanceProfileForUser(db, userId, now));
    return profiles.get(userId) ?? null;
  };
  for (const row of events) {
    const eventId = Number(row.id);
    const ended = hasEnded(
      {
        startTime: String(row.start_time),
        endTime: row.end_time === null ? null : String(row.end_time),
        allDay: Number(row.all_day) === 1,
      },
      now,
    );
    const category = row.category;
    const topics = jsonList(row.topics).filter(isEventTopic);
    const sourceId = Number(row.source_id);
    const target: RelevanceTarget | null = isEventCategory(category)
      ? {
          category,
          topics,
          audiences: jsonList(row.audiences).filter(isEventAudience),
          audienceDepartments: jsonList(row.audience_departments).filter(isDepartment),
          audienceGrades: jsonList(row.audience_grades).filter(
            (grade): grade is number => typeof grade === 'number',
          ),
          sourceId,
        }
      : null;
    const subscribers =
      !ended && target ? listEventSubscribers({ category: target.category, sourceId, topics }) : [];
    const planned = subscribers.map((subscriber) => {
      const profile = profileOf(subscriber.userId);
      const eventTarget = target as RelevanceTarget;
      const score = pushScore({
        relevance: profile ? relevanceScore(profile, eventTarget) : 0,
        followed: true,
        popularity: Number(row.popularity),
      });
      const follow = followMatch(db, subscriber.userId, {
        category: eventTarget.category,
        sourceId,
        topics,
      });
      return {
        userId: subscriber.userId,
        delivery: planDelivery(score),
        reasons: recommendationReasons(follow, profile, eventTarget),
      };
    });
    // 寄送紀錄與派送紀錄要一起成立，避免中途失敗後同一活動被派送兩次
    db.exec('BEGIN');
    try {
      for (const item of planned) {
        insertNotification.run(
          eventId,
          item.userId,
          item.delivery,
          JSON.stringify(item.reasons),
          timestamp,
          timestamp,
        );
      }
      insertDispatch.run(eventId, timestamp);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  return events.length;
}

interface PendingNotification {
  id: number;
  userId: number;
  attempts: number;
  /** 寄出前發現不該寄（已取消追蹤、關閉通知、沒有信箱或活動已下架） */
  skip: boolean;
  recipient: { email: string; displayName: string };
  event: NotificationEvent;
  reason: NotificationReason;
  why: string[];
}

/**
 * 讀出某種寄送方式的待寄通知，並在寄出前再確認一次追蹤狀態與通知開關。
 * queuedBy：只取這個時間點以前就排入的通知（摘要用，見 sendDigests）；重試中的通知不受限。
 */
function loadPending(
  db: DatabaseSync,
  delivery: Delivery,
  userId?: number,
  queuedBy?: string,
): PendingNotification[] {
  const rows = db
    .prepare(
      `SELECT n.id, n.user_id, n.attempts, n.reasons, u.email, u.display_name,
        e.id AS event_id, e.title, e.category, e.start_time, e.end_time, e.all_day,
        e.location, e.original_url,
        EXISTS (SELECT 1 FROM category_subscriptions cs
          WHERE cs.user_id = n.user_id AND cs.category = e.category) AS follows_category,
        (SELECT s.name FROM source_follows sf JOIN sources s ON s.id = sf.source_id
          WHERE sf.user_id = n.user_id AND sf.source_id = e.source_id) AS followed_source_name,
        (SELECT et.value FROM json_each(e.topics) et, json_each(u.interest_topics) ut
          WHERE et.value = ut.value LIMIT 1) AS followed_topic,
        COALESCE((SELECT st.email_notifications FROM user_calendar_settings st
          WHERE st.user_id = n.user_id), 1) AS notifications_enabled
      FROM event_notifications n
      JOIN users u ON u.id = n.user_id
      LEFT JOIN published_events e ON e.id = n.event_id
      WHERE n.status = 'pending' AND n.delivery = ? AND (? IS NULL OR n.user_id = ?)
        AND (? IS NULL OR n.updated_at <= ? OR n.attempts > 0)
      ORDER BY n.id`,
    )
    .all(delivery, userId ?? null, userId ?? null, queuedBy ?? null, queuedBy ?? null);
  return rows.map((row) => {
    const followsCategory = Number(row.follows_category) === 1;
    const followedSourceName =
      row.followed_source_name === null ? null : String(row.followed_source_name);
    const followedTopic = isEventTopic(row.followed_topic) ? row.followed_topic : null;
    const skip =
      row.event_id === null ||
      row.email === null ||
      Number(row.notifications_enabled) !== 1 ||
      (!followsCategory && followedSourceName === null && !followedTopic);
    const category = String(row.category) as EventCategory;
    const reason: NotificationReason = followsCategory
      ? { kind: 'category' }
      : followedTopic
        ? { kind: 'topic', topicLabel: EVENT_TOPIC_LABELS[followedTopic] }
        : { kind: 'source', sourceName: followedSourceName ?? '' };
    return {
      id: Number(row.id),
      userId: Number(row.user_id),
      attempts: Number(row.attempts),
      skip,
      recipient: { email: String(row.email), displayName: String(row.display_name) },
      event: {
        id: Number(row.event_id),
        title: String(row.title),
        categoryLabel: EVENT_CATEGORY_LABELS[category] ?? category,
        startTime: String(row.start_time),
        endTime: row.end_time === null ? null : String(row.end_time),
        allDay: Number(row.all_day) === 1,
        location: row.location === null ? null : String(row.location),
        originalUrl: String(row.original_url),
      },
      // 同時符合多項時，依類別、領域、來源的順序說明收到通知的原因
      reason,
      why: jsonList(row.reasons).filter((item): item is string => typeof item === 'string'),
    };
  });
}

function errorText(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, MAX_ERROR_LENGTH);
}

/**
 * 寄出即時通知。寄出前會再確認一次：使用者已不再追蹤該類別、領域與來源、已關閉 Email 通知、
 * 沒有通知信箱，或活動已不是已發布狀態時不寄，標記為 skipped。
 * 落在勿擾時段，或今天的即時信已達上限時，改併入每日摘要（#108），不會遺失。
 */
export async function sendPendingNotifications(
  mailer: Mailer,
  baseUrl: string,
  now = new Date(),
): Promise<Pick<NotificationCycleResult, 'sent' | 'failed' | 'skipped' | 'deferred'>> {
  const db = getDb();
  const update = db.prepare(
    `UPDATE event_notifications
    SET status = ?, attempts = ?, last_error = ?, sent_at = ?, updated_at = ?
    WHERE id = ?`,
  );
  const defer = db.prepare(
    `UPDATE event_notifications SET delivery = 'digest', updated_at = ? WHERE id = ?`,
  );
  const countSentToday = db.prepare(
    `SELECT count(*) AS n FROM event_notifications
    WHERE user_id = ? AND delivery = 'immediate' AND status = 'sent' AND sent_at >= ?`,
  );
  const todayStart = sqliteTime(taipeiDayStart(now));
  const settings = new Map<number, PushSettings>();
  const sentToday = new Map<number, number>();
  const result = { sent: 0, failed: 0, skipped: 0, deferred: 0 };
  const timestamp = sqliteTime(now);
  for (const item of loadPending(db, 'immediate')) {
    if (item.skip) {
      update.run(
        'skipped' satisfies NotificationStatus,
        item.attempts,
        null,
        null,
        timestamp,
        item.id,
      );
      result.skipped += 1;
      continue;
    }
    let userSettings = settings.get(item.userId);
    if (!userSettings) {
      userSettings = getPushSettings(db, item.userId);
      settings.set(item.userId, userSettings);
    }
    let count = sentToday.get(item.userId);
    if (count === undefined) {
      count = Number(countSentToday.get(item.userId, todayStart)?.n);
      sentToday.set(item.userId, count);
    }
    if (inQuietHours(now, userSettings) || count >= userSettings.dailyLimit) {
      defer.run(timestamp, item.id);
      result.deferred += 1;
      continue;
    }
    const message = buildNewEventEmail(item.recipient, item.event, baseUrl, item.reason, item.why);
    try {
      await mailer.send(message);
      update.run(
        'sent' satisfies NotificationStatus,
        item.attempts + 1,
        null,
        timestamp,
        timestamp,
        item.id,
      );
      sentToday.set(item.userId, count + 1);
      result.sent += 1;
    } catch (error) {
      // 留在 pending 下一輪再試；試滿次數後改為 failed，不再自動重試
      const status: NotificationStatus =
        item.attempts + 1 >= MAX_SEND_ATTEMPTS ? 'failed' : 'pending';
      update.run(status, item.attempts + 1, errorText(error), null, timestamp, item.id);
      result.failed += 1;
    }
  }
  return result;
}

/**
 * #108 每日摘要：到了使用者設定的摘要時間（預設台北時間 08:00），把併入摘要的待寄通知合成一封信寄出。
 * 摘要只包含摘要時間以前排入的通知，之後才排入的等明天；同一天只寄一封摘要。
 */
export async function sendDigests(
  mailer: Mailer,
  baseUrl: string,
  now = new Date(),
): Promise<Pick<NotificationCycleResult, 'sent' | 'failed' | 'skipped' | 'digests'>> {
  const db = getDb();
  const update = db.prepare(
    `UPDATE event_notifications
    SET status = ?, attempts = ?, last_error = ?, sent_at = ?, updated_at = ?
    WHERE id = ?`,
  );
  const lastDigest = db.prepare(
    `SELECT max(sent_at) AS last FROM event_notifications
    WHERE user_id = ? AND delivery = 'digest' AND status = 'sent'`,
  );
  const result = { sent: 0, failed: 0, skipped: 0, digests: 0 };
  const timestamp = sqliteTime(now);
  const users = db
    .prepare(
      `SELECT DISTINCT user_id FROM event_notifications
      WHERE status = 'pending' AND delivery = 'digest' ORDER BY user_id`,
    )
    .all()
    .map((row) => Number(row.user_id));
  for (const userId of users) {
    const due = digestDueAt(now, getPushSettings(db, userId).digestHour);
    if (now < due) continue;
    const last = lastDigest.get(userId)?.last;
    if (last !== null && last !== undefined && String(last) >= sqliteTime(due)) continue;

    const items: PendingNotification[] = [];
    // 只寄摘要時間以前就排入的通知；之後才排入的（例如深夜被延後的即時信）等下一次摘要，
    // 才不會在勿擾時段補寄當天錯過的摘要
    for (const item of loadPending(db, 'digest', userId, sqliteTime(due))) {
      if (item.skip) {
        update.run(
          'skipped' satisfies NotificationStatus,
          item.attempts,
          null,
          null,
          timestamp,
          item.id,
        );
        result.skipped += 1;
      } else {
        items.push(item);
      }
    }
    if (!items.length) continue;
    const digestItems: DigestItem[] = items.map(({ event, why }) => ({ event, why }));
    try {
      await mailer.send(buildDigestEmail(items[0].recipient, digestItems, baseUrl));
      for (const item of items) {
        update.run(
          'sent' satisfies NotificationStatus,
          item.attempts + 1,
          null,
          timestamp,
          timestamp,
          item.id,
        );
      }
      result.sent += items.length;
      result.digests += 1;
    } catch (error) {
      for (const item of items) {
        const status: NotificationStatus =
          item.attempts + 1 >= MAX_SEND_ATTEMPTS ? 'failed' : 'pending';
        update.run(status, item.attempts + 1, errorText(error), null, timestamp, item.id);
      }
      result.failed += items.length;
    }
  }
  return result;
}

/** 把 failed 的通知改回 pending 並歸零次數，下一輪會重新寄送；回傳筆數。 */
export function retryFailedNotifications(now = new Date()): number {
  const result = getDb()
    .prepare(
      `UPDATE event_notifications SET status = 'pending', attempts = 0, updated_at = ?
      WHERE status = 'failed'`,
    )
    .run(sqliteTime(now));
  return Number(result.changes);
}

/**
 * 一輪通知：先派送新活動，再寄出即時通知（含先前失敗待重試的），到了摘要時間就寄每日摘要；
 * 順便刪除超過保留期間的行為紀錄（#108）。
 */
export async function runNotificationCycle(
  mailer: Mailer,
  baseUrl: string,
  now = new Date(),
): Promise<NotificationCycleResult> {
  const dispatchedEvents = dispatchNewEvents(now);
  const immediate = await sendPendingNotifications(mailer, baseUrl, now);
  const digest = await sendDigests(mailer, baseUrl, now);
  purgeOldInteractions(getDb(), now);
  return {
    dispatchedEvents,
    sent: immediate.sent + digest.sent,
    failed: immediate.failed + digest.failed,
    skipped: immediate.skipped + digest.skipped,
    deferred: immediate.deferred,
    digests: digest.digests,
  };
}
