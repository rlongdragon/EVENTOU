import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ApiError } from '../auth/api';
import { fetchAdminUser, liftSuspension, suspendUser, warnUser, type AdminUserDetail } from './api';
import { SanctionDialog, type SanctionAction } from './SanctionDialog';
import { formatSanctionTime, sanctionStatusLabel, suspensionExpiryLabel } from './sanctionText';
import './moderation.css';

const ROLE_LABELS = { user: '一般使用者', admin: '管理員' } as const;

/** 管理員檢視單一使用者：目前狀態、處分歷史，以及警告、停權、解除停權。 */
export function AdminUserDetailPage() {
  const params = useParams();
  const userId = Number(params.userId);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<SanctionAction | null>(null);

  const invalidId = !Number.isInteger(userId) || userId <= 0;

  useEffect(() => {
    if (invalidId) return;
    const controller = new AbortController();
    fetchAdminUser(userId, controller.signal)
      .then(setDetail)
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(caught instanceof ApiError ? caught.message : '無法連線到伺服器，請稍後再試');
      });
    return () => controller.abort();
  }, [userId, invalidId]);

  async function submit(input: { reason: string; durationDays: number | null }) {
    if (!action) return;
    if (action === 'warn') setDetail(await warnUser(userId, input.reason));
    else if (action === 'suspend') {
      setDetail(await suspendUser(userId, input.reason, input.durationDays));
    } else setDetail(await liftSuspension(userId));
  }

  const message = invalidId ? '找不到這位使用者' : error;
  if (message) {
    return (
      <>
        <p>
          <Link to="/admin/users">← 回到使用者管理</Link>
        </p>
        <p role="alert">{message}</p>
      </>
    );
  }
  if (!detail) return <p>載入中…</p>;

  const { user, sanctions } = detail;
  const canSanction = user.role !== 'admin';

  return (
    <>
      <p>
        <Link to="/admin/users">← 回到使用者管理</Link>
      </p>
      <h1>{user.displayName}</h1>
      <section aria-labelledby="user-summary-heading">
        <h2 id="user-summary-heading">基本資料</h2>
        <dl className="admin-user-summary">
          <dt>學號</dt>
          <dd>{user.studentId ?? '—'}</dd>
          <dt>角色</dt>
          <dd>{ROLE_LABELS[user.role]}</dd>
          <dt>加入時間</dt>
          <dd>{formatSanctionTime(user.createdAt)}</dd>
          <dt>目前狀態</dt>
          <dd>
            {user.suspension ? (
              <>
                <span className="sanction-badge">
                  停權中（{suspensionExpiryLabel(user.suspension.expiresAt)}）
                </span>
                <br />
                原因：{user.suspension.reason}
              </>
            ) : (
              '正常'
            )}
          </dd>
        </dl>
        {canSanction ? (
          <div className="admin-user-actions">
            <button type="button" onClick={() => setAction('warn')}>
              警告
            </button>
            {user.suspension ? (
              <button type="button" onClick={() => setAction('lift')}>
                解除停權
              </button>
            ) : (
              <button type="button" onClick={() => setAction('suspend')}>
                停權
              </button>
            )}
          </div>
        ) : (
          <p>管理員無法被警告或停權。</p>
        )}
      </section>
      <section aria-labelledby="sanction-history-heading">
        <h2 id="sanction-history-heading">處分歷史（{sanctions.length}）</h2>
        {sanctions.length === 0 ? (
          <p>這位使用者沒有被處分過。</p>
        ) : (
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>類型</th>
                <th>原因</th>
                <th>期限</th>
                <th>狀態</th>
                <th>處分人</th>
              </tr>
            </thead>
            <tbody>
              {sanctions.map((item) => (
                <tr key={item.id}>
                  <td>{formatSanctionTime(item.createdAt)}</td>
                  <td>{item.kind === 'warning' ? '警告' : '停權'}</td>
                  <td className="sanction-reason">{item.reason}</td>
                  <td>
                    {item.kind === 'suspension' ? suspensionExpiryLabel(item.expiresAt) : '—'}
                  </td>
                  <td>
                    {sanctionStatusLabel(item)}
                    {item.liftedAt && `（${formatSanctionTime(item.liftedAt)}）`}
                    {item.acknowledgedAt && `（${formatSanctionTime(item.acknowledgedAt)}）`}
                  </td>
                  <td>{item.createdBy?.displayName ?? '（已刪除的管理員）'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {action && (
        <SanctionDialog
          action={action}
          userName={user.displayName}
          onSubmit={submit}
          onClose={() => setAction(null)}
        />
      )}
    </>
  );
}
