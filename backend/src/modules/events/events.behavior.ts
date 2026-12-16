import type { EventCategory, EventTopic } from './events.types.js';
import { EVENT_CATEGORY_LABELS, EVENT_TOPIC_LABELS } from './events.types.js';

// #108 行為偏好：把使用者的行為（點進活動頁、加入行事曆、隱藏…）累積成「領域／類別／來源」的偏好分數，
// 再拿來替活動計分。只依活動的標籤計分（content-based），新活動一上線就能算，不必等別人點過。
// 這個檔案只有純函式，不碰資料庫；讀寫行為紀錄見 events.interactions.ts。

export const INTERACTION_KINDS = [
  'view',
  'calendar_add',
  'calendar_hide',
  'outbound_click',
  'rating',
  'like',
  'comment',
] as const;
export type InteractionKind = (typeof INTERACTION_KINDS)[number];

export function isInteractionKind(value: unknown): value is InteractionKind {
  return INTERACTION_KINDS.some((kind) => kind === value);
}

/** 權重、衰減與上下限集中在這裡（NFR-20），調整推薦只需要改這個物件。 */
export const BEHAVIOR_SETTINGS = {
  weights: {
    view: 1,
    calendar_add: 3,
    calendar_hide: -3,
    outbound_click: 2,
    like: 1,
    comment: 1,
  } satisfies Record<Exclude<InteractionKind, 'rating'>, number>,
  /** 評分 ≥ 4 加分、≤ 2 扣分，3 分不影響 */
  ratingHigh: 3,
  ratingLow: -2,
  /** 半衰期：21 天前的行為只算一半 */
  halfLifeDays: 21,
  /** 明細保留天數 */
  retentionDays: 90,
  /**
   * 類別與來源的偏好只算領域的四分之一：領域是最具體的訊號；比例太高時，
   * 隱藏一場藝術講座就會連帶壓低同來源的所有講座
   */
  secondaryFactor: 0.25,
  /** 行為偏好分數的上下限，避免少數幾次點擊就把推薦帶偏 */
  max: 4,
  min: -3,
  /** 累積多少偏好才接近上下限；越大越不容易被少量行為左右 */
  saturation: 6,
  /** 推薦原因只列出偏好達這個值的領域或類別 */
  reasonThreshold: 2,
} as const;

const DAY_MS = 86400000;

/** 計算偏好需要的一筆行為：行為種類、時間，以及當時那個活動的標籤 */
export interface InteractionSample {
  eventId: number;
  kind: InteractionKind;
  /** 只有 rating 使用：1–5 */
  value: number | null;
  /** ISO 8601 */
  createdAt: string;
  category: EventCategory;
  topics: EventTopic[];
  sourceId: number | null;
}

export interface BehaviorProfile {
  topics: Partial<Record<EventTopic, number>>;
  categories: Partial<Record<EventCategory, number>>;
  sources: Record<number, number>;
}

export function emptyBehaviorProfile(): BehaviorProfile {
  return { topics: {}, categories: {}, sources: {} };
}

export function isEmptyBehaviorProfile(profile: BehaviorProfile): boolean {
  return (
    !Object.keys(profile.topics).length &&
    !Object.keys(profile.categories).length &&
    !Object.keys(profile.sources).length
  );
}

/** 單筆行為的權重；評分依分數決定正負。 */
export function interactionWeight(kind: InteractionKind, value: number | null): number {
  if (kind === 'rating') {
    if (value === null) return 0;
    if (value >= 4) return BEHAVIOR_SETTINGS.ratingHigh;
    if (value <= 2) return BEHAVIOR_SETTINGS.ratingLow;
    return 0;
  }
  return BEHAVIOR_SETTINGS.weights[kind];
}

/** 時間衰減：越久以前的行為越不重要。 */
export function decayFactor(createdAt: string, now: Date): number {
  const ageDays = Math.max(0, (now.getTime() - new Date(createdAt).getTime()) / DAY_MS);
  return 0.5 ** (ageDays / BEHAVIOR_SETTINGS.halfLifeDays);
}

/**
 * 「會改變心意」的行為只採用最後一次：同一活動先加入行事曆再隱藏，只算隱藏；
 * 評分改過也只算最後的分數。其他行為（點擊、按讚、留言）每筆都算。
 */
function latestOnly(samples: InteractionSample[]): InteractionSample[] {
  const group = (kind: InteractionKind) =>
    kind === 'calendar_add' || kind === 'calendar_hide'
      ? 'calendar'
      : kind === 'rating'
        ? 'rating'
        : null;
  const latest = new Map<string, InteractionSample>();
  const rest: InteractionSample[] = [];
  for (const sample of samples) {
    const key = group(sample.kind);
    if (!key) {
      rest.push(sample);
      continue;
    }
    const id = `${sample.eventId}:${key}`;
    const current = latest.get(id);
    if (!current || current.createdAt <= sample.createdAt) latest.set(id, sample);
  }
  return [...rest, ...latest.values()];
}

/** 把行為累積成偏好：每筆行為的權重分給該活動的每個領域，類別與來源各得四分之一。 */
export function buildBehaviorProfile(
  samples: InteractionSample[],
  now = new Date(),
): BehaviorProfile {
  const profile = emptyBehaviorProfile();
  const add = <K extends string | number>(
    map: Partial<Record<K, number>>,
    key: K,
    amount: number,
  ) => {
    map[key] = (map[key] ?? 0) + amount;
  };
  for (const sample of latestOnly(samples)) {
    const amount =
      interactionWeight(sample.kind, sample.value) * decayFactor(sample.createdAt, now);
    if (amount === 0) continue;
    for (const topic of sample.topics) add(profile.topics, topic, amount);
    add(profile.categories, sample.category, amount * BEHAVIOR_SETTINGS.secondaryFactor);
    if (sample.sourceId !== null) {
      add(profile.sources, sample.sourceId, amount * BEHAVIOR_SETTINGS.secondaryFactor);
    }
  }
  return profile;
}

export interface BehaviorTarget {
  category: EventCategory;
  topics: EventTopic[];
  sourceId?: number | null;
}

/** 活動與偏好的原始契合度：領域取平均（多領域的活動不會因此加倍），再加上類別與來源。 */
function rawAffinity(profile: BehaviorProfile, event: BehaviorTarget): number {
  const topicAffinity = event.topics.length
    ? event.topics.reduce((sum, topic) => sum + (profile.topics[topic] ?? 0), 0) /
      event.topics.length
    : 0;
  const sourceAffinity =
    event.sourceId === undefined || event.sourceId === null
      ? 0
      : (profile.sources[event.sourceId] ?? 0);
  return topicAffinity + (profile.categories[event.category] ?? 0) + sourceAffinity;
}

/**
 * 行為偏好分數，介於 min（-3）與 max（+4）之間。以 tanh 平滑地趨近上下限：
 * 少量行為就有感，但累積再多也不會蓋過系所、偏好領域等明確設定。
 */
export function behaviorScore(profile: BehaviorProfile, event: BehaviorTarget): number {
  const raw = rawAffinity(profile, event);
  const bound = raw >= 0 ? BEHAVIOR_SETTINGS.max : -BEHAVIOR_SETTINGS.min;
  const score = bound * Math.tanh(raw / BEHAVIOR_SETTINGS.saturation);
  return Math.round(score * 10) / 10;
}

/** 推薦原因：活動符合的領域或類別中，使用者偏好最強的一個（例如「你常看資安活動」）；沒有明顯偏好時回傳 null。 */
export function behaviorReason(profile: BehaviorProfile, event: BehaviorTarget): string | null {
  const candidates: { label: string; value: number }[] = [
    ...event.topics.map((topic) => ({
      label: `你常看「${EVENT_TOPIC_LABELS[topic]}」相關活動`,
      value: profile.topics[topic] ?? 0,
    })),
    {
      label: `你常看「${EVENT_CATEGORY_LABELS[event.category]}」類活動`,
      value: profile.categories[event.category] ?? 0,
    },
  ];
  const best = candidates.sort((a, b) => b.value - a.value)[0];
  return best && best.value >= BEHAVIOR_SETTINGS.reasonThreshold ? best.label : null;
}
