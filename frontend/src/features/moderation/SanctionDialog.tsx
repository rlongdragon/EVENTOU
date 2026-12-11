import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../auth/api';
import { REASON_MAX_LENGTH, SUSPENSION_DURATIONS } from './sanctionText';

export type SanctionAction = 'warn' | 'suspend' | 'lift';

interface SanctionDialogProps {
  action: SanctionAction;
  userName: string;
  /** 送出成功後由呼叫端更新資料並關閉；失敗請丟出錯誤，視窗會顯示訊息 */
  onSubmit: (input: { reason: string; durationDays: number | null }) => Promise<void>;
  onClose: () => void;
}

const TITLES: Record<SanctionAction, string> = {
  warn: '警告',
  suspend: '停權',
  lift: '解除停權',
};

/** 管理員對使用者警告、停權或解除停權的確認視窗。 */
export function SanctionDialog({ action, userName, onSubmit, onClose }: SanctionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [duration, setDuration] = useState('7');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsReason = action !== 'lift';
  const trimmed = reason.trim();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (needsReason && !trimmed) return;
    const days = SUSPENSION_DURATIONS.find((option) => option.value === duration)?.days ?? null;
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ reason: trimmed, durationDays: action === 'suspend' ? days : null });
      dialogRef.current?.close();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : '無法連線到伺服器，請稍後再試');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sanction-dialog"
      aria-labelledby="sanction-dialog-title"
      onClose={onClose}
    >
      <h3 id="sanction-dialog-title">
        {TITLES[action]}：{userName}
      </h3>
      <form onSubmit={(event) => void handleSubmit(event)}>
        {action === 'warn' && (
          <p>警告會在對方下次開啟網站時以橫幅顯示，對方按「我知道了」後才會消失。</p>
        )}
        {action === 'suspend' && (
          <p>停權期間對方仍可瀏覽，但不能留言、評分、按讚、檢舉或提交來源。</p>
        )}
        {action === 'lift' && <p>解除後對方會立刻恢復所有功能，這筆停權會保留在處分歷史中。</p>}
        {action === 'suspend' && (
          <label className="sanction-field">
            停權期限
            <select value={duration} onChange={(event) => setDuration(event.target.value)}>
              {SUSPENSION_DURATIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {needsReason && (
          <label className="sanction-field">
            原因（會顯示給對方）
            <textarea
              rows={4}
              maxLength={REASON_MAX_LENGTH}
              value={reason}
              required
              onChange={(event) => setReason(event.target.value)}
            />
            <span className="sanction-counter">
              {reason.length} / {REASON_MAX_LENGTH}
            </span>
          </label>
        )}
        {error && (
          <p role="alert" className="sanction-error">
            {error}
          </p>
        )}
        <div className="sanction-actions">
          <button type="button" onClick={() => dialogRef.current?.close()} disabled={submitting}>
            取消
          </button>
          <button type="submit" disabled={submitting || (needsReason && !trimmed)}>
            {submitting ? '送出中…' : `確認${TITLES[action]}`}
          </button>
        </div>
      </form>
    </dialog>
  );
}
