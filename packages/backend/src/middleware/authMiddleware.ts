import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { verifyAccessToken } from '../utils/tokens';
import { safeEqual } from '../utils/crypto';

export type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'VIEWER';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        companyId: string;
        email: string;
        role: Role;
      };
    }
  }
}

const unauthorized = (res: Response, message: string, code: string) =>
  res.status(401).json({ success: false, error: { message, code } });

function extractBearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header) return undefined;
  return header.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
}

export const authMiddleware = {
  /** Проверка access-токена (JWT, Authorization: Bearer <token>). */
  authenticate(req: Request, res: Response, next: NextFunction) {
    const token = extractBearer(req);
    if (!token) return unauthorized(res, 'Требуется авторизация', 'TOKEN_REQUIRED');
    try {
      const payload = verifyAccessToken(token);
      req.user = {
        userId: payload.userId,
        companyId: payload.companyId ?? '',
        email: payload.email,
        role: (String(payload.role).toUpperCase() as Role) || 'VIEWER',
      };
      return next();
    } catch (error) {
      const expired = (error as Error).name === 'TokenExpiredError';
      return unauthorized(res, expired ? 'Срок действия токена истёк' : 'Недействительный токен', expired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN');
    }
  },

  /** Ограничение по ролям (регистр не важен). */
  requireRole(roles: Role | Role[]) {
    const allowed = (Array.isArray(roles) ? roles : [roles]).map((r) => r.toUpperCase());
    return (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) return unauthorized(res, 'Требуется авторизация', 'UNAUTHORIZED');
      if (!allowed.includes(req.user.role)) {
        return res.status(403).json({ success: false, error: { message: 'Недостаточно прав', code: 'FORBIDDEN' } });
      }
      return next();
    };
  },

  /**
   * Вызовы от Telegram-бота (сервер-сервер). Бот передаёт заголовок X-Bot-Secret,
   * совпадающий с BOT_API_SECRET. Без настроенного секрета маршруты бота закрыты.
   */
  requireBotSecret(req: Request, res: Response, next: NextFunction) {
    const expected = config.bot.apiSecret;
    const provided = req.header('x-bot-secret');
    if (!expected || !provided || !safeEqual(provided, expected)) {
      return res.status(403).json({ success: false, error: { message: 'Forbidden', code: 'BOT_SECRET_INVALID' } });
    }
    return next();
  },
};

export const isAdmin = (req: Request): boolean => req.user?.role === 'ADMIN';

export default authMiddleware;
