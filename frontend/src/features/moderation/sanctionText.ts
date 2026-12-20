/** 與後端 REASON_MAX_LENGTH 相同 */
export const REASON_MAX_LENGTH = 500;

/** 停權期限選項；days 為 null 表示永久（後端上限 365 天） */
export const SUSPENSION_DURATIONS: { value: string; days: number | null; label: string }[] = [
  { value: '1', days: 1, label: '1 天' },
  { value: '3', days: 3, label: '3 天' },
  { value: '7', days: 7, label: '7 天' },
  { value: '30', days: 30, label: '30 天' },
  { value: '90', days: 90, label: '90 天' },
  { value: '365', days: 365, label: '365 天' },
  { value: 'permanent', days: null, label: '永久' },
];

const dateTimeFormat = new Intl.DateTimeFormat('zh-TW', {
  timeZone: 'Asia/Taipei',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** 例：「2026/12/20 14:30」（台北時間）；以 formatToParts 組字串，避免各環境的分隔字元不同 */
export function formatSanctionTime(iso: string): string {
  const parts = Object.fromEntries(
    dateTimeFormat.formatToParts(new Date(iso)).map((part) => [part.type, part.value]),
  );
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`;
}

/** 停權期限的說明：「永久」或「到 2026/12/20 14:30」 */
export function suspensionExpiryLabel(expiresAt: string | null): string {
  return expiresAt === null ? '永久' : `到 ${formatSanctionTime(expiresAt)}`;
}

/** 處分歷史中一筆停權的狀態文字 */
export function sanctionStatusLabel(sanction: {
  kind: 'warning' | 'suspension';
  active: boolean;
  acknowledgedAt: string | null;
  liftedAt: string | null;
}): string {
  if (sanction.kind === 'warning') return sanction.acknowledgedAt ? '使用者已確認' : '尚未確認';
  if (sanction.active) return '停權中';
  return sanction.liftedAt ? '已提前解除' : '已到期';
}
