import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SUSPENSION_DURATIONS,
  formatSanctionTime,
  sanctionStatusLabel,
  suspensionExpiryLabel,
} from './sanctionText';

test('以台北時間顯示處分時間', () => {
  assert.equal(formatSanctionTime('2026-12-20T14:30:00+08:00'), '2026/12/20 14:30');
  assert.equal(formatSanctionTime('2026-12-20T06:30:00Z'), '2026/12/20 14:30');
});

test('停權期限：永久或到期時間', () => {
  assert.equal(suspensionExpiryLabel(null), '永久');
  assert.equal(suspensionExpiryLabel('2026-12-20T14:30:00+08:00'), '到 2026/12/20 14:30');
});

test('處分狀態文字', () => {
  const base = { acknowledgedAt: null, liftedAt: null };
  assert.equal(sanctionStatusLabel({ kind: 'warning', active: false, ...base }), '尚未確認');
  assert.equal(
    sanctionStatusLabel({
      kind: 'warning',
      active: false,
      acknowledgedAt: '2026-12-10T10:00:00+08:00',
      liftedAt: null,
    }),
    '使用者已確認',
  );
  assert.equal(sanctionStatusLabel({ kind: 'suspension', active: true, ...base }), '停權中');
  assert.equal(sanctionStatusLabel({ kind: 'suspension', active: false, ...base }), '已到期');
  assert.equal(
    sanctionStatusLabel({
      kind: 'suspension',
      active: false,
      acknowledgedAt: null,
      liftedAt: '2026-12-11T10:00:00+08:00',
    }),
    '已提前解除',
  );
});

test('停權期限選項不超過後端上限 365 天，且包含永久', () => {
  const days = SUSPENSION_DURATIONS.map((option) => option.days);
  assert.ok(days.includes(null));
  assert.ok(days.every((value) => value === null || (value >= 1 && value <= 365)));
});
