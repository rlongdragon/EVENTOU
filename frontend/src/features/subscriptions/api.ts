import { ApiError } from '../auth/api';

// 追蹤與通知（需登入）：追蹤的類別、領域與來源決定「我的行事曆」的內容，也決定新活動 Email 通知的對象。

export interface CategoryFollow {
  /** 類別代碼 */
  category: string;
  /** 類別顯示名稱，由後端依 EVENT_CATEGORY_LABELS 提供 */
  label: string;
  subscribed: boolean;
}

export interface SourceFollow {
  id: number;
  name: string;
  type: string;
  followed: boolean;
}

/** 每個異動 API 都回傳完整的追蹤狀態。 */
/** 內容領域的追蹤狀態；和帳號頁的偏好領域是同一份設定 */
export interface TopicFollow {
  topic: string;
  label: string;
  subscribed: boolean;
}

/** #108 推播頻率（台北時間的小時） */
export interface PushSettings {
  /** 每天最多幾封即時信；0 表示一律併入每日摘要 */
  dailyLimit: number;
  digestHour: number;
  /** 勿擾時段，結束不含；開始與結束相同表示沒有勿擾 */
  quietStart: number;
  quietEnd: number;
}

export interface FollowState {
  categories: CategoryFollow[];
  topics: TopicFollow[];
  sources: SourceFollow[];
  emailNotifications: boolean;
  push: PushSettings;
}

async function request(path: string, init: RequestInit = {}): Promise<FollowState> {
  const response = await fetch(path, {
    ...init,
    headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.error ?? 'unknown_error',
      body?.message ?? `HTTP ${response.status}`,
    );
  }
  return body as FollowState;
}

export function fetchFollowState(signal?: AbortSignal): Promise<FollowState> {
  return request('/api/subscriptions', { signal });
}

export function setCategoryFollowed(category: string, followed: boolean): Promise<FollowState> {
  return request(`/api/subscriptions/${encodeURIComponent(category)}`, {
    method: followed ? 'PUT' : 'DELETE',
  });
}

export function setTopicFollowed(topic: string, followed: boolean): Promise<FollowState> {
  return request(`/api/subscriptions/topics/${encodeURIComponent(topic)}`, {
    method: followed ? 'PUT' : 'DELETE',
  });
}

export function setSourceFollowed(sourceId: number, followed: boolean): Promise<FollowState> {
  return request(`/api/subscriptions/sources/${sourceId}`, {
    method: followed ? 'PUT' : 'DELETE',
  });
}

export function updatePushSettings(settings: PushSettings): Promise<FollowState> {
  return request('/api/subscriptions/settings', {
    method: 'PATCH',
    body: JSON.stringify({
      pushDailyLimit: settings.dailyLimit,
      digestHour: settings.digestHour,
      quietStart: settings.quietStart,
      quietEnd: settings.quietEnd,
    }),
  });
}

export function setEmailNotifications(enabled: boolean): Promise<FollowState> {
  return request('/api/subscriptions/settings', {
    method: 'PATCH',
    body: JSON.stringify({ emailNotifications: enabled }),
  });
}
