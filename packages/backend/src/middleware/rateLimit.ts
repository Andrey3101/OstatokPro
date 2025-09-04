import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { logger } from '../utils/logger';

// Общий rate limiter для всех API
export const generalLimiter = rateLimit({
  windowMs: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] || '900000'), // 15 минут
  max: parseInt(process.env['RATE_LIMIT_MAX_REQUESTS'] || '100'), // максимум 100 запросов
  message: {
    success: false,
    error: {
      message: 'Слишком много запросов. Попробуйте позже.',
      code: 'RATE_LIMIT_EXCEEDED'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      userAgent: req.get('User-Agent')
    });
    res.status(429).json({
      success: false,
      error: {
        message: 'Слишком много запросов. Попробуйте позже.',
        code: 'RATE_LIMIT_EXCEEDED'
      }
    });
  }
});

// Специальный rate limiter для Telegram API
export const telegramLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 50, // максимум 50 запросов для Telegram
  message: {
    success: false,
    error: {
      message: 'Слишком много запросов к Telegram API. Попробуйте позже.',
      code: 'TELEGRAM_RATE_LIMIT_EXCEEDED'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn('Telegram rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      telegramId: req.body?.['telegramId'] || req.params?.['telegramId'],
      userAgent: req.get('User-Agent')
    });
    res.status(429).json({
      success: false,
      error: {
        message: 'Слишком много запросов к Telegram API. Попробуйте позже.',
        code: 'TELEGRAM_RATE_LIMIT_EXCEEDED'
      }
    });
  }
});

// Rate limiter для аутентификации
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 5, // максимум 5 попыток входа
  message: {
    success: false,
    error: {
      message: 'Слишком много попыток входа. Попробуйте позже.',
      code: 'AUTH_RATE_LIMIT_EXCEEDED'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn('Auth rate limit exceeded', {
      ip: req.ip,
      email: req.body?.email,
      userAgent: req.get('User-Agent')
    });
    res.status(429).json({
      success: false,
      error: {
        message: 'Слишком много попыток входа. Попробуйте позже.',
        code: 'AUTH_RATE_LIMIT_EXCEEDED'
      }
    });
  }
});

// Rate limiter для webhook
export const webhookLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 минута
  max: 30, // максимум 30 webhook запросов
  message: {
    success: false,
    error: {
      message: 'Слишком много webhook запросов.',
      code: 'WEBHOOK_RATE_LIMIT_EXCEEDED'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn('Webhook rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      userAgent: req.get('User-Agent')
    });
    res.status(429).json({
      success: false,
      error: {
        message: 'Слишком много webhook запросов.',
        code: 'WEBHOOK_RATE_LIMIT_EXCEEDED'
      }
    });
  }
});

export default {
  generalLimiter,
  telegramLimiter,
  authLimiter,
  webhookLimiter
}; 