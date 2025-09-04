import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

// Интерфейс для cookie токенов
interface CookieTokens {
  accessToken: string;
  refreshToken: string;
}

// Middleware для установки токенов в httpOnly cookies
export const setAuthCookies = (res: Response, tokens: CookieTokens): void => {
  const isProduction = config.nodeEnv === 'production';
  
  // Устанавливаем access token
  res.cookie('accessToken', tokens.accessToken, {
    httpOnly: true,
    secure: isProduction, // HTTPS только в production
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000, // 15 минут
    path: '/'
  });

  // Устанавливаем refresh token
  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 дней
    path: '/api/auth/refresh' // Ограничиваем путь для refresh
  });

  logger.debug('Auth cookies set', { 
    accessTokenExpires: '15m',
    refreshTokenExpires: '7d',
    secure: isProduction 
  });
};

// Middleware для очистки токенов
export const clearAuthCookies = (res: Response): void => {
  res.clearCookie('accessToken', { path: '/' });
  res.clearCookie('refreshToken', { path: '/api/auth/refresh' });
  
  logger.debug('Auth cookies cleared');
};

// Middleware для извлечения токенов из cookies
export const extractTokensFromCookies = (req: Request): CookieTokens | null => {
  const accessToken = req.cookies?.accessToken;
  const refreshToken = req.cookies?.refreshToken;

  if (!accessToken && !refreshToken) {
    return null;
  }

  return {
    accessToken: accessToken || '',
    refreshToken: refreshToken || ''
  };
};

// Middleware для проверки наличия токенов в cookies
export const checkAuthCookies = (_req: Request, _res: Response, next: NextFunction): void => {
  // TODO: Implement cookie authentication check
  next();
};

// Middleware для логирования cookie событий
export const logCookieEvents = (req: Request, res: Response, next: NextFunction): void => {
  const originalSend = res.send;
  
  res.send = function(data: any) {
    // Логируем установку cookies при успешной аутентификации
    if (res.statusCode === 200 || res.statusCode === 201) {
      const responseData = typeof data === 'string' ? JSON.parse(data) : data;
      
      if (responseData?.success && responseData?.data?.accessToken) {
        logger.info('Auth cookies will be set', {
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          endpoint: req.path
        });
      }
    }
    
    return originalSend.call(this, data);
  };
  
  next();
};

// Функция для валидации cookie настроек
export const validateCookieSettings = (): void => {
  const isProduction = config.nodeEnv === 'production';
  
  if (isProduction && !config.cors.credentials) {
    logger.warn('CORS credentials should be enabled in production for cookie auth');
  }
  
  if (isProduction && !config.cors.origin) {
    logger.warn('CORS origin should be configured in production for cookie auth');
  }
};

// Экспорт всех функций
export const cookieAuthMiddleware = {
  setAuthCookies,
  clearAuthCookies,
  extractTokensFromCookies,
  checkAuthCookies,
  logCookieEvents,
  validateCookieSettings
}; 