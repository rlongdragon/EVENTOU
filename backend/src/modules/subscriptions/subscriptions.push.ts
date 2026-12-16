import type { DatabaseSync } from 'node:sqlite';
import { getCalendarSettings } from '../calendars/calendars.mine.js';

// #108 個人化推播：決定一則通知要即時寄送還是併入每日摘要，以及使用者的推播頻率設定。
// 追蹤的活動一定會收到；推播分數只決定「即時」或「摘要」，不會把通知濾掉。

export type Delivery = 'immediate' | 'digest';

/** 分數設定集中在這裡（NFR-20）。 */
export const PUSH_SETTINGS = {
  /**
   * 追蹤命中本身就給足即時門檻：沒有其他訊號時，追蹤的活動維持即時寄送（和 #108 之前相同）；
   * 行為顯示不感興趣、或只開放給教職員的活動會被扣到門檻以下，改併入摘要。
   */
  followBonus: 3,
  /** 允許輕微的反向訊號（相關度 ≥ -1.5）仍維持即時，避免一次隱藏就讓同類活動全部延後 */
  immediateThreshold: 1.5,
} as const;

export interface PushSettings {
  /** 每天最多幾封即時信；0 表示一律併入摘要 */
  dailyLimit: number;
  /** 每日摘要的寄送時間（台北時間的小時） */
  digestHour: number;
  /** 勿擾時段的開始與結束（台北時間的小時，結束不含）；相同表示沒有勿擾時段 */
  quietStart: number;
  quietEnd: number;
}

export const DEFAULT_PUSH_SETTINGS: PushSettings = {
  dailyLimit: 3,
  digestHour: 8,
  quietStart: 22,
  quietEnd: 8,
};

export const MAX_DAILY_LIMIT = 20;

const TAIPEI_OFFSET_MS = 8 * 3600000;

/** 台北時間的小時（0–23） */
export function taipeiHour(now: Date): number {
  return new Date(now.getTime() + TAIPEI_OFFSET_MS).getUTCHours();
}

/** 是否在勿擾時段；可跨午夜，例如 22–8 表示 22:00 到隔天 08:00。 */
export function inQuietHours(now: Date, settings: PushSettings): boolean {
  const { quietStart: start, quietEnd: end } = settings;
  if (start === end) return false;
  const hour = taipeiHour(now);
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}

/** 今天（台北時間）的摘要寄送時間 */
export function digestDueAt(now: Date, digestHour: number): Date {
  const taipei = new Date(now.getTime() + TAIPEI_OFFSET_MS);
  return new Date(
    Date.UTC(taipei.getUTCFullYear(), taipei.getUTCMonth(), taipei.getUTCDate(), digestHour) -
      TAIPEI_OFFSET_MS,
  );
}

/**
 * 推播分數 = 相關度（系所、偏好領域、行為偏好…）＋追蹤命中＋熱門度。
 * 熱門度是被加入行事曆的人數取對數，避免熱門活動壓過個人偏好。
 */
export function pushScore(input: {
  relevance: number;
  followed: boolean;
  popularity: number;
}): number {
  return (
    input.relevance +
    (input.followed ? PUSH_SETTINGS.followBonus : 0) +
    Math.log2(1 + Math.max(0, input.popularity))
  );
}

export function planDelivery(score: number): Delivery {
  return score >= PUSH_SETTINGS.immediateThreshold ? 'immediate' : 'digest';
}

/** 使用者的推播設定；還沒有設定資料列時用預設值。 */
export function getPushSettings(db: DatabaseSync, userId: number): PushSettings {
  const row = db
    .prepare(
      `SELECT push_daily_limit, digest_hour, quiet_start, quiet_end
      FROM user_calendar_settings WHERE user_id = ?`,
    )
    .get(userId);
  if (!row) return { ...DEFAULT_PUSH_SETTINGS };
  return {
    dailyLimit: Number(row.push_daily_limit),
    digestHour: Number(row.digest_hour),
    quietStart: Number(row.quiet_start),
    quietEnd: Number(row.quiet_end),
  };
}

/** 驗證前端送來的推播設定；只檢查有送的欄位，回傳通過的值與欄位錯誤。 */
export function parsePushSettings(raw: Record<string, unknown>): {
  value: Partial<PushSettings>;
  fields: Record<string, string>;
} {
  const value: Partial<PushSettings> = {};
  const fields: Record<string, string> = {};
  const intIn = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
  if (raw.pushDailyLimit !== undefined) {
    if (intIn(raw.pushDailyLimit, 0, MAX_DAILY_LIMIT))
      value.dailyLimit = raw.pushDailyLimit as number;
    else fields.pushDailyLimit = `每日即時信上限請填 0–${MAX_DAILY_LIMIT}`;
  }
  for (const [key, target] of [
    ['digestHour', 'digestHour'],
    ['quietStart', 'quietStart'],
    ['quietEnd', 'quietEnd'],
  ] as const) {
    if (raw[key] === undefined) continue;
    if (intIn(raw[key], 0, 23)) value[target] = raw[key] as number;
    else fields[key] = '請填 0–23 的整點';
  }
  return { value, fields };
}

export function setPushSettings(
  db: DatabaseSync,
  userId: number,
  input: Partial<PushSettings>,
): PushSettings {
  // 確保設定資料列存在（沒有時建立，email 通知預設開啟）
  getCalendarSettings(db, userId);
  const next = { ...getPushSettings(db, userId), ...input };
  db.prepare(
    `UPDATE user_calendar_settings
    SET push_daily_limit = ?, digest_hour = ?, quiet_start = ?, quiet_end = ?, updated_at = datetime('now')
    WHERE user_id = ?`,
  ).run(next.dailyLimit, next.digestHour, next.quietStart, next.quietEnd, userId);
  return getPushSettings(db, userId);
}
