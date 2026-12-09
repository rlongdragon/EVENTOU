import { Router } from 'express';
import type { Response } from 'express';
import { getDb } from '../../db/index.js';
import { requireRole } from '../auth/auth.middleware.js';
import {
  REASON_MAX_LENGTH,
  SUSPENSION_MAX_DAYS,
  getUserDetail,
  liftSuspension,
  listUsers,
  suspendUser,
  warnUser,
} from './moderation.service.js';
import type { SanctionError } from './moderation.service.js';

// 管理員的使用者管理：查詢使用者、警告、停權與解除。權限一律以後端為準。
export const adminUsersRouter = Router();
adminUsersRouter.use(requireRole('admin'));

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 50;

function parseUserId(value: string | undefined): number | undefined {
  const id = Number(value);
  return /^\d+$/.test(value ?? '') && Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function sendUserNotFound(res: Response): void {
  res.status(404).json({ error: 'user_not_found', message: '找不到這位使用者' });
}

const SANCTION_ERRORS: Record<SanctionError, { status: number; message: string }> = {
  user_not_found: { status: 404, message: '找不到這位使用者' },
  self: { status: 400, message: '不能處分自己的帳號' },
  is_admin: { status: 400, message: '不能處分管理員，請先把對方降為一般使用者' },
  already_suspended: { status: 409, message: '這位使用者已被停權，請先解除再重新停權' },
};

function sendSanctionError(res: Response, error: SanctionError): void {
  const { status, message } = SANCTION_ERRORS[error];
  res.status(status).json({ error, message });
}

/** 讀取並驗證原因；不合格時回 400 並回傳 undefined */
function readReason(body: unknown, res: Response): string | undefined {
  const raw = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const reason = typeof raw.reason === 'string' ? raw.reason.trim() : '';
  if (!reason) {
    res.status(400).json({ error: 'invalid_reason', message: '請填寫原因' });
    return undefined;
  }
  if (reason.length > REASON_MAX_LENGTH) {
    res.status(400).json({
      error: 'invalid_reason',
      message: `原因不可超過 ${REASON_MAX_LENGTH} 個字元`,
    });
    return undefined;
  }
  return reason;
}

adminUsersRouter.get('/', (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q : undefined;
  const filter = req.query.filter === 'suspended' ? 'suspended' : 'all';
  const pageSize = Math.min(
    Math.max(Number.parseInt(String(req.query.pageSize ?? ''), 10) || DEFAULT_PAGE_SIZE, 1),
    MAX_PAGE_SIZE,
  );
  const page = Math.max(Number.parseInt(String(req.query.page ?? ''), 10) || 1, 1);
  const { items, total } = listUsers(getDb(), {
    query,
    filter,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  res.json({ items, page, pageSize, total });
});

adminUsersRouter.get('/:userId', (req, res) => {
  const userId = parseUserId(req.params.userId);
  const detail = userId === undefined ? undefined : getUserDetail(getDb(), userId);
  if (!detail) {
    sendUserNotFound(res);
    return;
  }
  res.json(detail);
});

adminUsersRouter.post('/:userId/warnings', (req, res) => {
  const userId = parseUserId(req.params.userId);
  if (userId === undefined || !req.user) {
    sendUserNotFound(res);
    return;
  }
  const reason = readReason(req.body, res);
  if (reason === undefined) return;
  const result = warnUser(getDb(), { actorId: req.user.id, userId, reason });
  if (!result.ok) {
    sendSanctionError(res, result.error);
    return;
  }
  res.status(201).json(getUserDetail(getDb(), userId));
});

adminUsersRouter.post('/:userId/suspensions', (req, res) => {
  const userId = parseUserId(req.params.userId);
  if (userId === undefined || !req.user) {
    sendUserNotFound(res);
    return;
  }
  const reason = readReason(req.body, res);
  if (reason === undefined) return;
  const raw = typeof req.body === 'object' && req.body !== null ? req.body : {};
  // durationDays 省略或 null 為永久停權；否則須為 1 ～ SUSPENSION_MAX_DAYS 的整數
  const days: unknown = (raw as Record<string, unknown>).durationDays ?? null;
  const durationDays =
    days === null
      ? null
      : typeof days === 'number' &&
          Number.isInteger(days) &&
          days >= 1 &&
          days <= SUSPENSION_MAX_DAYS
        ? days
        : undefined;
  if (durationDays === undefined) {
    res.status(400).json({
      error: 'invalid_duration',
      message: `停權天數須為 1 到 ${SUSPENSION_MAX_DAYS} 的整數，永久停權請不要帶天數`,
    });
    return;
  }
  const result = suspendUser(getDb(), { actorId: req.user.id, userId, reason, durationDays });
  if (!result.ok) {
    sendSanctionError(res, result.error);
    return;
  }
  res.status(201).json(getUserDetail(getDb(), userId));
});

adminUsersRouter.post('/:userId/suspensions/lift', (req, res) => {
  const userId = parseUserId(req.params.userId);
  if (userId === undefined || !req.user || !getUserDetail(getDb(), userId)) {
    sendUserNotFound(res);
    return;
  }
  if (!liftSuspension(getDb(), { actorId: req.user.id, userId })) {
    res.status(409).json({ error: 'not_suspended', message: '這位使用者目前沒有被停權' });
    return;
  }
  res.json(getUserDetail(getDb(), userId));
});
