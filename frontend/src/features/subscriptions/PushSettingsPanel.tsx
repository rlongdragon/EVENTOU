import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../auth/api';
import { fetchFollowState, updatePushSettings, type PushSettings } from './api';

const fieldStyle = { display: 'flex', flexDirection: 'column', gap: '0.25rem' } as const;
const rowStyle = { display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'end' } as const;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

/**
 * #108 推播頻率：追蹤的類別、領域與來源有新活動時，分數高的即時寄出，其餘併入每日摘要；
 * 超過每日上限或落在勿擾時段的即時信改併入摘要，不會遺失。
 */
export function PushSettingsPanel() {
  const [settings, setSettings] = useState<PushSettings | null>(null);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchFollowState(controller.signal)
      .then((state) => {
        setSettings(state.push);
        setEmailEnabled(state.emailNotifications);
      })
      .catch(() => {
        if (!controller.signal.aborted) setMessage({ ok: false, text: '無法載入推播設定' });
      });
    return () => controller.abort();
  }, []);

  if (!settings) return message ? <p role="alert">{message.text}</p> : null;

  const update = (patch: Partial<PushSettings>) => {
    setSettings({ ...settings, ...patch });
    setMessage(null);
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMessage(null);
    try {
      const state = await updatePushSettings(settings);
      setSettings(state.push);
      setMessage({ ok: true, text: '已儲存推播設定' });
    } catch (caught) {
      setMessage({
        ok: false,
        text: caught instanceof ApiError ? caught.message : '無法連線到伺服器，請稍後再試',
      });
    } finally {
      setSaving(false);
    }
  }

  const hourSelect = (name: keyof PushSettings, label: string) => (
    <label style={fieldStyle}>
      {label}
      <select value={settings[name]} onChange={(e) => update({ [name]: Number(e.target.value) })}>
        {HOURS.map((hour) => (
          <option key={hour} value={hour}>
            {hourLabel(hour)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '2rem' }}
    >
      <h2 style={{ margin: 0 }}>推播設定</h2>
      <small>
        追蹤的類別、領域與來源有新活動時一定會通知你：分數高的立即寄出，其餘併入每日摘要。
        {!emailEnabled && '（目前已在行事曆頁關閉 Email 通知，不會寄出任何信）'}
      </small>
      <div style={rowStyle}>
        <label style={fieldStyle}>
          每天最多幾封即時信
          <select
            value={settings.dailyLimit}
            onChange={(e) => update({ dailyLimit: Number(e.target.value) })}
          >
            {Array.from({ length: 11 }, (_, n) => n).map((n) => (
              <option key={n} value={n}>
                {n === 0 ? '0（全部併入摘要）' : `${n} 封`}
              </option>
            ))}
          </select>
        </label>
        {hourSelect('digestHour', '每日摘要時間')}
      </div>
      <div style={rowStyle}>
        {hourSelect('quietStart', '勿擾開始')}
        {hourSelect('quietEnd', '勿擾結束')}
      </div>
      <small>
        {settings.quietStart === settings.quietEnd
          ? '目前沒有勿擾時段。'
          : `${hourLabel(settings.quietStart)}–${hourLabel(settings.quietEnd)} 不寄即時信，改併入摘要。`}
      </small>
      {message && (
        <p role={message.ok ? 'status' : 'alert'} style={{ margin: 0 }}>
          {message.text}
        </p>
      )}
      <button type="submit" disabled={saving}>
        {saving ? '儲存中…' : '儲存推播設定'}
      </button>
    </form>
  );
}
