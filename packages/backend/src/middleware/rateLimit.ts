import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { config } from '../config';

export const createRateLimit = (options: {
  windowMs: number;
  max: number;
  message?: string;
  skipSuccessfulRequests?: boolean;
}) =>
  rateLimit({
    ...options,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: Request, res: Response) => {
      logger.warn('Rate limit exceeded', { ip: req.ip, path: req.path, method: req.method });
      res.status(429).json({
        success: false,
        error: {
          message: options.message || 'Слишком много запросов, попробуйте позже',
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfter: Math.ceil(options.windowMs / 1000),
        },
      });
    },
  });

/** Общий лимит на API (один раз, на уровне приложения). */
export const apiRateLimit = createRateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
});

/** Защита от перебора паролей: считаются только неуспешные попытки входа/регистрации. */
export const loginRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Слишком много попыток входа, попробуйте через 15 минут',
  skipSuccessfulRequests: true,
});

/** Сканирование штрихкодов. */
export const scanRateLimit = createRateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: 'Слишком много сканирований, замедлитесь',
});

/** Ручной запуск синхронизации с маркетплейсами (лимиты площадок ограничены). */
export const marketplaceRateLimit = createRateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: 'Слишком частый запуск синхронизации',
});
