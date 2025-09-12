import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// Паттерны для обнаружения SQL injection
const SQL_INJECTION_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
  /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
  /(\b(OR|AND)\s+['"]\s*=\s*['"])/i,
  /(\bUNION\s+SELECT\b)/i,
  /(\bDROP\s+TABLE\b)/i,
  /(\bINSERT\s+INTO\b)/i,
  /(\bUPDATE\s+.*\s+SET\b)/i,
  /(\bDELETE\s+FROM\b)/i,
  /(\bEXEC\s*\()/i,
  /(\bSCRIPT\b)/i,
  /(--|\/\*|\*\/)/,
  /(\bXP_\w+\b)/i,
  /(\bSP_\w+\b)/i,
  /(\bWAITFOR\s+DELAY\b)/i,
  /(\bBENCHMARK\b)/i,
  /(\bSLEEP\b)/i,
  /(\bLOAD_FILE\b)/i,
  /(\bINTO\s+OUTFILE\b)/i,
  /(\bINTO\s+DUMPFILE\b)/i
];

// Функция для проверки SQL injection
function detectSqlInjection(input: string): boolean {
  return SQL_INJECTION_PATTERNS.some(pattern => pattern.test(input));
}

// Функция для очистки входных данных
function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, '') // Удаляем угловые скобки
    .replace(/['"]/g, '') // Удаляем кавычки
    .replace(/[;]/g, '') // Удаляем точку с запятой
    .replace(/[--]/g, '') // Удаляем двойные дефисы
    .replace(/\/\*.*?\*\//g, '') // Удаляем комментарии
    .trim();
}

// Middleware для защиты от SQL injection
export const sqlInjectionProtection = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Проверяем query параметры
    if (req.query) {
      for (const [key, value] of Object.entries(req.query)) {
        if (typeof value === 'string' && detectSqlInjection(value)) {
          logger.warn('SQL injection attempt detected in query params', {
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            key,
            value,
            path: req.path
          });

          res.status(400).json({
            success: false,
            error: {
              message: 'Invalid input detected',
              code: 'INVALID_INPUT'
            }
          });
          return;
        }
      }
    }

    // Проверяем body параметры
    if (req.body && typeof req.body === 'object') {
      for (const [key, value] of Object.entries(req.body)) {
        if (typeof value === 'string' && detectSqlInjection(value)) {
          logger.warn('SQL injection attempt detected in body', {
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            key,
            value,
            path: req.path
          });

          res.status(400).json({
            success: false,
            error: {
              message: 'Invalid input detected',
              code: 'INVALID_INPUT'
            }
          });
          return;
        }
      }
    }

    // Проверяем params
    if (req.params) {
      for (const [key, value] of Object.entries(req.params)) {
        if (typeof value === 'string' && detectSqlInjection(value)) {
          logger.warn('SQL injection attempt detected in params', {
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            key,
            value,
            path: req.path
          });

          res.status(400).json({
            success: false,
            error: {
              message: 'Invalid input detected',
              code: 'INVALID_INPUT'
            }
          });
          return;
        }
      }
    }

    next();
  } catch (error) {
    logger.error('SQL injection protection error:', error);
    next();
  }
};

// Функция для санитизации данных перед сохранением в БД
export function sanitizeData(data: any): any {
  if (typeof data === 'string') {
    return sanitizeInput(data);
  }

  if (Array.isArray(data)) {
    return data.map(item => sanitizeData(item));
  }

  if (data && typeof data === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      sanitized[key] = sanitizeData(value);
    }
    return sanitized;
  }

  return data;
}

