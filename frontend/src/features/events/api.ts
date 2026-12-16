import { ApiError, type Role } from '../auth/api';

// 對應 backend/src/modules/events/events.types.ts 的 PublishedEvent（只列活動頁用到的欄位）
export interface EventDetail {
  id: number;
  title: string;
  description: string;
  /** 類別代碼 */
  category: string;
  /** 類別顯示名稱，由後端依 EVENT_CATEGORY_LABELS 提供 */
  categoryLabel: string;
  /** 主題（#69），代碼與顯示名稱由後端依 EVENT_TOPIC_LABELS 提供 */
  topics: CodeLabel[];
  /** 資訊受眾（全校學生、研究生、教職員等） */
  audiences: CodeLabel[];
  /** LLM 寫的摘要；沒有時為 null */
  summary: string | null;
  /** Asia/Taipei ISO 8601；全天活動的 endTime 為結束日隔天 00:00 */
  startTime: string;
  endTime: string | null;
  allDay: boolean;
  location: string | null;
  organizer: string | null;
  originalUrl: string;
  /** 活動的所有來源（US-20）：自己的來源在前，再列出合併進來的重複活動的來源 */
  sources: EventSourceLink[];
}

export interface CodeLabel {
  code: string;
  label: string;
}

export interface EventSourceLink {
  sourceId: number;
  sourceName: string;
  originalUrl: string;
}

/**
 * #108 使用者點了報名或原始公告連結：記為行為，讓推薦學到偏好。
 * 以 keepalive 送出，連結在新分頁開啟也不會中斷；失敗不影響開啟連結。
 */
export function recordOutboundClick(eventId: number): void {
  void fetch(`/api/events/${eventId}/interactions`, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'outbound_click' }),
  }).catch(() => undefined);
}

/** 取得單一活動（US-02），活動不存在時回傳 null。 */
export async function fetchEvent(
  eventId: string,
  signal?: AbortSignal,
): Promise<EventDetail | null> {
  const response = await fetch(`/api/events/${encodeURIComponent(eventId)}`, { signal });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const { event } = (await response.json()) as { event: EventDetail };
  return event;
}

/** 搜尋結果列表的單筆活動（US-01） */
export type EventSummary = Pick<
  EventDetail,
  | 'id'
  | 'title'
  | 'category'
  | 'categoryLabel'
  | 'topics'
  | 'audiences'
  | 'summary'
  | 'startTime'
  | 'endTime'
  | 'allDay'
  | 'location'
>;

/** 活動列表範圍（#88）：mine 是跟我相關，all 是全部 */
export type EventScope = 'mine' | 'all';

export interface EventSearchParams {
  q: string;
  category: string;
  topic: string;
  audience: string;
  scope: EventScope;
  page: number;
}

export interface EventSearchResult {
  items: EventSummary[];
  page: number;
  pageSize: number;
  total: number;
  /** 類別篩選選項，由後端依 EVENT_CATEGORY_LABELS 提供 */
  categories: CodeLabel[];
  /** 內容領域篩選選項 */
  topics: CodeLabel[];
  /** 資訊受眾篩選選項 */
  audiences: CodeLabel[];
  /** available：這位使用者能不能看「跟我相關」；active：這次結果是不是只列相關的 */
  personal: { available: boolean; active: boolean };
}

/** 搜尋活動（US-01），空字串的條件不送出。 */
export async function searchEvents(
  { q, category, topic, audience, scope, page }: EventSearchParams,
  signal?: AbortSignal,
): Promise<EventSearchResult> {
  const query = new URLSearchParams();
  if (q) query.set('q', q);
  if (category) query.set('category', category);
  if (topic) query.set('topic', topic);
  if (audience) query.set('audience', audience);
  if (scope === 'all') query.set('scope', 'all');
  if (page > 1) query.set('page', String(page));
  const response = await fetch(`/api/events?${query}`, { signal });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return (await response.json()) as EventSearchResult;
}

/** 活動留言（US-10、#79），對應 backend/src/modules/events/events.comments.ts 的 EventComment */
export interface EventComment {
  id: number;
  /** 回覆的上層留言；頂層留言為 null */
  parentId: number | null;
  /** 已刪除或隱藏的佔位為 null */
  content: string | null;
  /** Asia/Taipei ISO 8601 */
  createdAt: string;
  editedAt: string | null;
  /** 已刪除或隱藏的佔位為 null */
  /** role 決定是否顯示管理員徽章（#100），與顯示名稱無關 */
  author: { id: number; displayName: string; role: Role } | null;
  /** 留言者目前對這個活動的評分（1–5），未評分為 null */
  rating: number | null;
  likeCount: number;
  likedByMe: boolean;
  /** 已被刪除或隱藏，只為了保留回覆的位置 */
  removed: boolean;
  /** 頂層留言的回覆，由舊到新 */
  replies: EventComment[];
}

export type CommentSort = 'oldest' | 'newest' | 'top';

export interface EventCommentList {
  comments: EventComment[];
  /** 對外顯示的留言數（含回覆） */
  total: number;
}

async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  const body = text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.error ?? 'unknown_error',
      body?.message ?? `HTTP ${response.status}`,
      body?.fields,
    );
  }
  return body as T;
}

const commentsPath = (eventId: string) => `/api/events/${encodeURIComponent(eventId)}/comments`;

const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** 取得活動留言（未登入可用）；頂層依 sort 排序，回覆附在各留言的 replies。 */
export async function fetchEventComments(
  eventId: string,
  sort: CommentSort,
  signal?: AbortSignal,
): Promise<EventCommentList> {
  const response = await fetch(`${commentsPath(eventId)}?sort=${sort}`, { signal });
  return readJson<EventCommentList>(response);
}

/** 新增留言或回覆（需登入），空白留言由後端回傳 validation_error。 */
export async function postEventComment(
  eventId: string,
  content: string,
  parentId: number | null = null,
): Promise<EventComment> {
  const response = await fetch(commentsPath(eventId), jsonInit('POST', { content, parentId }));
  return (await readJson<{ comment: EventComment }>(response)).comment;
}

/** 編輯自己的留言。 */
export async function updateEventComment(
  eventId: string,
  commentId: number,
  content: string,
): Promise<EventComment> {
  const response = await fetch(
    `${commentsPath(eventId)}/${commentId}`,
    jsonInit('PATCH', { content }),
  );
  return (await readJson<{ comment: EventComment }>(response)).comment;
}

/** 刪除留言：自己的留言，或管理員刪除任何留言。 */
export async function deleteEventComment(eventId: string, commentId: number): Promise<void> {
  const response = await fetch(`${commentsPath(eventId)}/${commentId}`, { method: 'DELETE' });
  await readJson<undefined>(response);
}

/** 按讚或取消讚，回傳最新讚數。 */
export async function setCommentLike(
  eventId: string,
  commentId: number,
  liked: boolean,
): Promise<{ likeCount: number; likedByMe: boolean }> {
  const response = await fetch(`${commentsPath(eventId)}/${commentId}/like`, {
    method: liked ? 'PUT' : 'DELETE',
  });
  return readJson<{ likeCount: number; likedByMe: boolean }>(response);
}

/** #65 留言檢舉原因，對應 backend/src/modules/events/events.reports.ts 的 REPORT_REASONS */
export type ReportReason = 'spam' | 'abusive' | 'off_topic' | 'other';

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: '垃圾訊息或廣告',
  abusive: '不當或攻擊性言論',
  off_topic: '與活動無關',
  other: '其他',
};

/** 檢舉留言（需登入）；重複檢舉回 409 already_reported，檢舉自己的留言回 400 own_comment。 */
export async function reportEventComment(
  eventId: string,
  commentId: number,
  input: { reason: ReportReason; note: string },
): Promise<void> {
  const response = await fetch(
    `/api/events/${encodeURIComponent(eventId)}/comments/${commentId}/reports`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
  await readJson<{ ok: true }>(response);
}

/** 管理員審核頁的一筆被檢舉的留言，對應後端 ReportedComment */
export interface ReportedComment {
  comment: {
    id: number;
    content: string;
    createdAt: string;
    author: { id: number; displayName: string };
  };
  event: { id: number; title: string };
  reportCount: number;
  reasons: Partial<Record<ReportReason, number>>;
  notes: string[];
  firstReportedAt: string;
}

/** 取得待審的留言檢舉（管理員）。 */
export async function fetchCommentReports(signal?: AbortSignal): Promise<ReportedComment[]> {
  const response = await fetch('/api/events/comment-reports', { signal });
  return (await readJson<{ reports: ReportedComment[] }>(response)).reports;
}

/** 審核一則留言的檢舉（管理員）：hide 隱藏留言、dismiss 駁回；回傳更新後的待審清單。 */
export async function reviewCommentReport(
  commentId: number,
  action: 'hide' | 'dismiss',
): Promise<ReportedComment[]> {
  const response = await fetch(`/api/events/comment-reports/${commentId}/${action}`, {
    method: 'POST',
  });
  return (await readJson<{ reports: ReportedComment[] }>(response)).reports;
}

/** 活動評價摘要（US-11），對應 backend/src/modules/events/events.ratings.ts 的 EventRatingSummary */
export interface EventRatingSummary {
  /** 平均分數（小數第一位），沒有評價時為 null */
  average: number | null;
  count: number;
  /** 自己的評分，訪客或尚未評分時為 null */
  myScore: number | null;
}

/** 取得活動評價摘要（未登入可用，登入時含自己的評分）。 */
export async function fetchEventRating(
  eventId: string,
  signal?: AbortSignal,
): Promise<EventRatingSummary> {
  const response = await fetch(`/api/events/${encodeURIComponent(eventId)}/ratings`, { signal });
  return (await readJson<{ rating: EventRatingSummary }>(response)).rating;
}

/** 評分或修改評分（需登入，1–5 星），回傳更新後的摘要。 */
export async function rateEvent(eventId: string, score: number): Promise<EventRatingSummary> {
  const response = await fetch(`/api/events/${encodeURIComponent(eventId)}/ratings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ score }),
  });
  return (await readJson<{ rating: EventRatingSummary }>(response)).rating;
}

/** 重複配對中的一筆活動（US-20），對應 backend 的 PairEvent */
export interface PairEvent {
  id: number;
  title: string;
  startTime: string;
  endTime: string | null;
  allDay: boolean;
  location: string | null;
  registrationUrl: string | null;
  originalUrl: string;
  sourceId: number;
  sourceName: string;
}

/** 可能重複（possible）或已合併（merged）的配對；event 為重複的那筆，duplicateOf 為保留的那筆 */
export interface DuplicatePair {
  status: 'possible' | 'merged';
  score: number | null;
  event: PairEvent;
  duplicateOf: PairEvent;
}

async function duplicatesRequest(path: string, method = 'GET'): Promise<DuplicatePair[]> {
  const response = await fetch(path, { method });
  return (await readJson<{ pairs: DuplicatePair[] }>(response)).pairs;
}

/** 管理員取得可能重複與已合併的配對（US-20）。 */
export function fetchDuplicatePairs(): Promise<DuplicatePair[]> {
  return duplicatesRequest('/api/events/duplicates');
}

/** 確認合併可能重複的活動，回傳更新後的配對清單。 */
export function mergeDuplicate(eventId: number): Promise<DuplicatePair[]> {
  return duplicatesRequest(`/api/events/duplicates/${eventId}/merge`, 'POST');
}

/** 拆開配對或還原誤合併，回傳更新後的配對清單。 */
export function splitDuplicate(eventId: number): Promise<DuplicatePair[]> {
  return duplicatesRequest(`/api/events/duplicates/${eventId}/split`, 'POST');
}

/** 分類選項：資訊類別、內容領域、資訊受眾 */
export interface Taxonomy {
  categories: CodeLabel[];
  topics: CodeLabel[];
  audiences: CodeLabel[];
}

export async function fetchTaxonomy(signal?: AbortSignal): Promise<Taxonomy> {
  const response = await fetch('/api/events/taxonomy', { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as Taxonomy;
}
