import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { logger } from '../utils/logger';

// Интерфейс для CSRF токена
interface CSRFToken {
  token: string;
  expiresAt: number;
}

// In-memory хранилище токенов (в production использовать Redis)
const csrfTokens = new Map<string, CSRFToken>();

// Генерация CSRF токена
function generateCSRFToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Проверка CSRF токена
function validateCSRFToken(token: string, sessionId: string): boolean {
  const storedToken = csrfTokens.get(sessionId);
  
  if (!storedToken) {
    return false;
  }

  // Проверяем истечение токена
  if (Date.now() > storedToken.expiresAt) {
    csrfTokens.delete(sessionId);
    return false;
  }

  return storedToken.token === token;
}

// Middleware для генерации CSRF токена
export const generateCSRF = (req: Request, res: Response, next: NextFunction) => {
  try {
    // Генерируем уникальный session ID
    const sessionId = (req as any).session?.id || req.ip || crypto.randomBytes(16).toString('hex');
    
    // Генерируем CSRF токен
    const token = generateCSRFToken();
    const expiresAt = Date.now() + (24 * 60 * 60 * 1000); // 24 часа

    // Сохраняем токен
    csrfTokens.set(sessionId, { token, expiresAt });

    // Устанавливаем заголовок с токеном
    res.setHeader('X-CSRF-Token', token);
    
    // Добавляем токен в response для фронтенда
    (res.locals as any)['csrfToken'] = token;

    logger.debug('CSRF token generated', { sessionId, token: token.substring(0, 8) + '...' });

    next();
  } catch (error) {
    logger.error('CSRF token generation failed', { error: error instanceof Error ? error.message : 'Unknown error' });
    next();
  }
};

// Middleware для валидации CSRF токена
export const validateCSRF = (req: Request, res: Response, next: NextFunction) => {
  try {
    // Пропускаем GET запросы
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next();
    }

    const sessionId = (req as any).session?.id || req.ip;
    const token = req.headers['x-csrf-token'] as string || req.body._csrf;

    if (!token) {
      logger.warn('CSRF token missing', {
        method: req.method,
        path: req.path,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });

      return res.status(403).json({
        success: false,
        error: {
          message: 'CSRF токен отсутствует',
          code: 'CSRF_TOKEN_MISSING'
        }
      });
    }

    if (!validateCSRFToken(token, sessionId)) {
      logger.warn('CSRF token validation failed', {
        method: req.method,
        path: req.path,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        providedToken: token.substring(0, 8) + '...'
      });

      return res.status(403).json({
        success: false,
        error: {
          message: 'Недействительный CSRF токен',
          code: 'CSRF_TOKEN_INVALID'
        }
      });
    }

    logger.debug('CSRF token validated successfully', { sessionId, token: token.substring(0, 8) + '...' });
    next();
  } catch (error) {
    logger.error('CSRF validation error', { error: error instanceof Error ? error.message : 'Unknown error' });
    
    return res.status(500).json({
      success: false,
      error: {
        message: 'Ошибка валидации CSRF токена',
        code: 'CSRF_VALIDATION_ERROR'
      }
    });
  }
};

// Middleware для очистки истекших токенов
export const cleanupCSRF = () => {
  const now = Date.now();
  let cleanedCount = 0;

  for (const [sessionId, token] of csrfTokens.entries()) {
    if (now > token.expiresAt) {
      csrfTokens.delete(sessionId);
      cleanedCount++;
    }
  }

  if (cleanedCount > 0) {
    logger.debug('CSRF tokens cleaned up', { cleanedCount });
  }
};

// Запускаем очистку каждые 6 часов
setInterval(cleanupCSRF, 6 * 60 * 60 * 1000);

// Функция для получения CSRF токена
export const getCSRFToken = (sessionId: string): string | null => {
  const token = csrfTokens.get(sessionId);
  return token && Date.now() < token.expiresAt ? token.token : null;
};

// Функция для принудительной очистки токена
export const clearCSRFToken = (sessionId: string): void => {
  csrfTokens.delete(sessionId);
  logger.debug('CSRF token cleared', { sessionId });
};

// Middleware для исключения определенных маршрутов из CSRF защиты
export const skipCSRF = (paths: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (paths.includes(req.path)) {
      return next();
    }
    return validateCSRF(req, res, next);
  };
};

// Экспорт всех middleware
export const csrfMiddleware = {
  generate: generateCSRF,
  validate: validateCSRF,
  skip: skipCSRF,
  cleanup: cleanupCSRF,
  getToken: getCSRFToken,
  clearToken: clearCSRFToken
}; 