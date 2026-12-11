import { request, type ActiveSuspension } from '../auth/api';

// 對應 backend/src/modules/moderation/moderation.service.ts

export interface SanctionRecord {
  id: number;
  kind: 'warning' | 'suspension';
  reason: string;
  createdAt: string;
  createdBy: { id: number; displayName: string } | null;
  /** 停權到期時間，null 表示永久（警告恆為 null） */
  expiresAt: string | null;
  acknowledgedAt: string | null;
  liftedAt: string | null;
  /** 停權目前是否有效 */
  active: boolean;
}

export interface AdminUserSummary {
  id: number;
  /** 後端已遮蔽的學號 */
  studentId: string | null;
  displayName: string;
  role: 'user' | 'admin';
  createdAt: string;
  suspension: ActiveSuspension | null;
  warningCount: number;
  suspensionCount: number;
}

export interface AdminUserDetail {
  user: AdminUserSummary;
  sanctions: SanctionRecord[];
}

export interface AdminUserList {
  items: AdminUserSummary[];
  page: number;
  pageSize: number;
  total: number;
}

export type UserFilter = 'all' | 'suspended';

export function fetchAdminUsers(
  params: { q: string; filter: UserFilter; page: number },
  signal?: AbortSignal,
): Promise<AdminUserList> {
  const query = new URLSearchParams({ page: String(params.page) });
  if (params.q) query.set('q', params.q);
  if (params.filter === 'suspended') query.set('filter', 'suspended');
  return request<AdminUserList>(`/api/admin/users?${query}`, { signal });
}

export function fetchAdminUser(userId: number, signal?: AbortSignal): Promise<AdminUserDetail> {
  return request<AdminUserDetail>(`/api/admin/users/${userId}`, { signal });
}

export function warnUser(userId: number, reason: string): Promise<AdminUserDetail> {
  return request<AdminUserDetail>(`/api/admin/users/${userId}/warnings`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

/** durationDays 為 null 表示永久停權 */
export function suspendUser(
  userId: number,
  reason: string,
  durationDays: number | null,
): Promise<AdminUserDetail> {
  return request<AdminUserDetail>(`/api/admin/users/${userId}/suspensions`, {
    method: 'POST',
    body: JSON.stringify({ reason, durationDays }),
  });
}

export function liftSuspension(userId: number): Promise<AdminUserDetail> {
  return request<AdminUserDetail>(`/api/admin/users/${userId}/suspensions/lift`, {
    method: 'POST',
  });
}
