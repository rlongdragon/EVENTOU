import type { RequestHandler } from 'express';
import { getDb } from '../../db/index.js';
import { getActiveSuspension } from './moderation.service.js';

/**
 * 會改動公開內容或與他人互動的 API 使用（留言、評分、按讚、檢舉、提交來源），掛在 requireAuth 之後。
 * 被停權的使用者回傳 403 `suspended`，並附上原因與到期時間讓前端顯示；訪客交給 requireAuth 處理。
 */
export const requireNotSuspended: RequestHandler = (req, res, next) => {
  if (!req.user) {
    next();
    return;
  }
  const suspension = getActiveSuspension(getDb(), req.user.id);
  if (suspension) {
    res.status(403).json({
      error: 'suspended',
      message: suspension.expiresAt
        ? `你的帳號已被停權，無法使用此功能，到期時間：${suspension.expiresAt}`
        : '你的帳號已被停權，無法使用此功能',
      suspension,
    });
    return;
  }
  next();
};
