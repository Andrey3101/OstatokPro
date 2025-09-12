import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { logger } from '../utils/logger';

// Базовый rate limiter
export const createRateLimit = (options: {
  windowMs: number;
  max: number;
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}) => {
  return rateLimit({
    ...options,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: Request, res: Response) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        path: req.path,
        method: req.method
      });

      res.status(429).json({
        success: false,
        error: {
          message: options.message || 'Too many requests, please try again later',
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfter: Math.ceil(options.windowMs / 1000)
        }
      });
    }
  });
};

// Строгий rate limiter для аутентификации
export const authRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 5, // 5 попыток входа за 15 минут
  message: 'Too many login attempts, please try again later',
  skipSuccessfulRequests: true
});

// Rate limiter для API
export const apiRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // 100 запросов за 15 минут
  message: 'Too many API requests, please try again later'
});

// Rate limiter для сканирования
export const scanRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 минута
  max: 30, // 30 сканирований в минуту
  message: 'Too many scan requests, please slow down'
});

// Rate limiter для создания товаров
export const productCreationRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 минута
  max: 10, // 10 товаров в минуту
  message: 'Too many product creation requests, please slow down'
});

// Rate limiter для маркетплейсов
export const marketplaceRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 минута
  max: 20, // 20 запросов к маркетплейсам в минуту
  message: 'Too many marketplace requests, please slow down'
});