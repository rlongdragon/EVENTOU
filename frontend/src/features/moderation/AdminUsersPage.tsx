import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ApiError } from '../auth/api';
import { fetchAdminUsers, type AdminUserList, type UserFilter } from './api';
import { suspensionExpiryLabel } from './sanctionText';
import './moderation.css';

const ROLE_LABELS = { user: '一般使用者', admin: '管理員' } as const;

/** 管理員的使用者管理：搜尋使用者、只看停權中，進入詳情施予警告或停權。 */
export function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const filter: UserFilter = searchParams.get('filter') === 'suspended' ? 'suspended' : 'all';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [input, setInput] = useState(q);
  const [list, setList] = useState<AdminUserList | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminUsers({ q, filter, page }, controller.signal)
      .then((result) => {
        setError(null);
        setList(result);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(caught instanceof ApiError ? caught.message : '無法連線到伺服器，請稍後再試');
      });
    return () => controller.abort();
  }, [q, filter, page]);

  function update(next: { q?: string; filter?: UserFilter; page?: number }) {
    const params = new URLSearchParams();
    const nextQ = next.q ?? q;
    const nextFilter = next.filter ?? filter;
    const nextPage = next.page ?? 1;
    if (nextQ) params.set('q', nextQ);
    if (nextFilter === 'suspended') params.set('filter', 'suspended');
    if (nextPage > 1) params.set('page', String(nextPage));
    setSearchParams(params);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update({ q: input.trim() });
  }

  const totalPages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1;

  return (
    <>
      <h1>使用者管理</h1>
      <section aria-labelledby="admin-users-heading">
        <h2 id="admin-users-heading">使用者{list ? `（${list.total}）` : ''}</h2>
        <form className="admin-users-search" onSubmit={handleSearch}>
          <input
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="顯示名稱，或完整學號"
            aria-label="搜尋使用者"
          />
          <select
            value={filter}
            onChange={(event) => update({ filter: event.target.value as UserFilter })}
            aria-label="篩選"
          >
            <option value="all">全部</option>
            <option value="suspended">停權中</option>
          </select>
          <button type="submit">搜尋</button>
        </form>
        {error && <p role="alert">無法載入使用者：{error}</p>}
        {!list && !error && <p>載入中…</p>}
        {list && list.items.length === 0 && <p>沒有符合的使用者。</p>}
        {list && list.items.length > 0 && (
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>顯示名稱</th>
                <th>學號</th>
                <th>角色</th>
                <th>狀態</th>
                <th>警告</th>
                <th>停權</th>
                <th>
                  <span className="visually-hidden">操作</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.displayName}</td>
                  <td>{item.studentId ?? '—'}</td>
                  <td>{ROLE_LABELS[item.role]}</td>
                  <td>
                    {item.suspension ? (
                      <span className="sanction-badge">
                        停權中（{suspensionExpiryLabel(item.suspension.expiresAt)}）
                      </span>
                    ) : (
                      '正常'
                    )}
                  </td>
                  <td>{item.warningCount}</td>
                  <td>{item.suspensionCount}</td>
                  <td>
                    <Link to={`/admin/users/${item.id}`}>查看</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {list && totalPages > 1 && (
          <nav className="admin-users-pager" aria-label="分頁">
            <button type="button" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
              上一頁
            </button>
            <span>
              第 {page} / {totalPages} 頁
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => update({ page: page + 1 })}
            >
              下一頁
            </button>
          </nav>
        )}
      </section>
    </>
  );
}
