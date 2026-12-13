import { useState } from 'react';
import { ApiError } from '../auth/api';
import { useAuth } from '../auth/AuthContext';
import { formatSanctionTime, suspensionExpiryLabel } from './sanctionText';
import './moderation.css';

/**
 * 登入後顯示在頁首下方：管理員的警告（需按「我知道了」才會消失）與目前的停權說明。
 * 停權期間仍可瀏覽，但不能留言、評分、按讚、檢舉與提交來源。
 */
export function SanctionBanner() {
  const { user, acknowledgeWarning } = useAuth();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!user || (user.warnings.length === 0 && !user.suspension)) return null;

  async function acknowledge(warningId: number) {
    setError(null);
    setBusyId(warningId);
    try {
      await acknowledgeWarning(warningId);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '無法連線到伺服器，請稍後再試');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="sanction-banners">
      {user.suspension && (
        <section className="sanction-banner sanction-banner-suspension" role="alert">
          <strong>你的帳號已被停權（{suspensionExpiryLabel(user.suspension.expiresAt)}）</strong>
          <p>原因：{user.suspension.reason}</p>
          <p>停權期間仍可瀏覽，但不能留言、評分、按讚、檢舉或提交來源。</p>
        </section>
      )}
      {user.warnings.map((warning) => (
        <section key={warning.id} className="sanction-banner" role="alert">
          <strong>管理員警告（{formatSanctionTime(warning.createdAt)}）</strong>
          <p>{warning.reason}</p>
          <button
            type="button"
            disabled={busyId !== null}
            onClick={() => void acknowledge(warning.id)}
          >
            我知道了
          </button>
        </section>
      ))}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
