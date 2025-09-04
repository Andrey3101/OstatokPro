import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// Интерфейс для security events
interface SecurityEvent {
  type: 'auth_success' | 'auth_failure' | 'auth_attempt' | 'rate_limit' | 'suspicious_activity' | 'csrf_violation' | 'sql_injection_attempt' | 'xss_attempt';
  ip: string;
  userAgent: string;
  endpoint: string;
  method: string;
  userId?: string;
  companyId?: string;
  details?: any;
  timestamp: Date;
}

// Интерфейс для подозрительной активности
interface SuspiciousActivity {
  ip: string;
  count: number;
  lastAttempt: Date;
  activities: string[];
}

// In-memory storage для отслеживания подозрительной активности
const suspiciousActivityMap = new Map<string, SuspiciousActivity>();

// Функция для очистки старых записей (каждый час)
setInterval(() => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  for (const [ip, activity] of suspiciousActivityMap.entries()) {
    if (activity.lastAttempt < oneHourAgo) {
      suspiciousActivityMap.delete(ip);
    }
  }
}, 60 * 60 * 1000); // Каждый час

// Функция для логирования security events
function logSecurityEvent(event: Omit<SecurityEvent, 'timestamp'>): void {
  const securityEvent: SecurityEvent = {
    ...event,
    timestamp: new Date()
  };

  // Логируем в security log
  logger.warn('SECURITY_EVENT', securityEvent);

  // Отслеживаем подозрительную активность
  trackSuspiciousActivity(event);
}

// Функция для отслеживания подозрительной активности
function trackSuspiciousActivity(event: Omit<SecurityEvent, 'timestamp'>): void {
  const { ip, type } = event;
  
  if (!suspiciousActivityMap.has(ip)) {
    suspiciousActivityMap.set(ip, {
      ip,
      count: 0,
      lastAttempt: new Date(),
      activities: []
    });
  }

  const activity = suspiciousActivityMap.get(ip)!;
  activity.count++;
  activity.lastAttempt = new Date();
  activity.activities.push(type);

  // Если много попыток за короткое время, логируем как подозрительную активность
  if (activity.count > 10) {
    logger.error('SUSPICIOUS_ACTIVITY_DETECTED', {
      ip,
      count: activity.count,
      activities: activity.activities,
      lastAttempt: activity.lastAttempt
    });
  }
}

// Middleware для логирования аутентификации
export const authLogger = {
  // Успешная аутентификация
  logAuthSuccess: (req: Request, userId: string, companyId: string) => {
    logSecurityEvent({
      type: 'auth_success',
      ip: req.ip || 'unknown',
      userAgent: req.get('User-Agent') || 'Unknown',
      endpoint: req.path,
      method: req.method,
      userId,
      companyId,
      details: {
        success: true
      }
    });
  },

  // Неудачная аутентификация
  logAuthFailure: (req: Request, reason: string) => {
    logSecurityEvent({
      type: 'auth_failure',
      ip: req.ip || 'unknown',
      userAgent: req.get('User-Agent') || 'Unknown',
      endpoint: req.path,
      method: req.method,
      details: {
        reason,
        body: req.body ? { email: req.body.email } : undefined // Логируем только email
      }
    });
  },

  // Попытка аутентификации
  logAuthAttempt: (req: Request) => {
    logSecurityEvent({
      type: 'auth_attempt',
      ip: req.ip || 'unknown',
      userAgent: req.get('User-Agent') || 'Unknown',
      endpoint: req.path,
      method: req.method,
      details: {
        body: req.body ? { email: req.body.email } : undefined
      }
    });
  }
};

// Middleware для логирования rate limiting
export const rateLimitLogger = {
  logRateLimitExceeded: (req: Request, limit: number, windowMs: number) => {
    logSecurityEvent({
      type: 'rate_limit',
      ip: req.ip || 'unknown',
      userAgent: req.get('User-Agent') || 'Unknown',
      endpoint: req.path,
      method: req.method,
      details: {
        limit,
        windowMs,
        exceeded: true
      }
    });
  }
};

// Middleware для логирования CSRF нарушений
export const csrfLogger = {
  logCSRFViolation: (req: Request, reason: string) => {
    logSecurityEvent({
      type: 'csrf_violation',
      ip: req.ip || 'unknown',
      userAgent: req.get('User-Agent') || 'Unknown',
      endpoint: req.path,
      method: req.method,
      details: {
        reason,
        headers: {
          origin: req.get('Origin'),
          referer: req.get('Referer')
        }
      }
    });
  }
};

// Middleware для обнаружения SQL injection
export const sqlInjectionDetector = (req: Request, res: Response, next: NextFunction): void => {
  const sqlInjectionPatterns = [
    /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute|script)\b)/i,
    /(\b(or|and)\s+\d+\s*=\s*\d+)/i,
    /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute|script)\b)/i,
    /(--|\/\*|\*\/)/,
    /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute|script)\b)/i
  ];

  const checkForSQLInjection = (data: any): boolean => {
    if (typeof data === 'string') {
      return sqlInjectionPatterns.some(pattern => pattern.test(data));
    }
    if (typeof data === 'object' && data !== null) {
      return Object.values(data).some(value => checkForSQLInjection(value));
    }
    return false;
  };

  const hasSQLInjection = checkForSQLInjection(req.body) || checkForSQLInjection(req.query) || checkForSQLInjection(req.params);

  if (hasSQLInjection) {
    logSecurityEvent({
      type: 'sql_injection_attempt',
      ip: req.ip || 'unknown',
      userAgent: req.get('User-Agent') || 'Unknown',
      endpoint: req.path,
      method: req.method,
      details: {
        body: req.body,
        query: req.query,
        params: req.params
      }
    });

    res.status(403).json({
      success: false,
      error: {
        message: 'Запрещенный запрос',
        code: 'FORBIDDEN'
      }
    });
    return;
  }

  next();
};

// Middleware для обнаружения XSS
export const xssDetector = (req: Request, res: Response, next: NextFunction): void => {
  const xssPatterns = [
    /<script[^>]*>.*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe[^>]*>/gi,
    /<object[^>]*>/gi,
    /<embed[^>]*>/gi,
    /<form[^>]*>/gi,
    /<input[^>]*>/gi,
    /<textarea[^>]*>/gi,
    /<select[^>]*>/gi
  ];

  const checkForXSS = (data: any): boolean => {
    if (typeof data === 'string') {
      return xssPatterns.some(pattern => pattern.test(data));
    }
    if (typeof data === 'object' && data !== null) {
      return Object.values(data).some(value => checkForXSS(value));
    }
    return false;
  };

  const hasXSS = checkForXSS(req.body) || checkForXSS(req.query) || checkForXSS(req.params);

  if (hasXSS) {
    logSecurityEvent({
      type: 'xss_attempt',
      ip: req.ip || 'unknown',
      userAgent: req.get('User-Agent') || 'Unknown',
      endpoint: req.path,
      method: req.method,
      details: {
        body: req.body,
        query: req.query,
        params: req.params
      }
    });

    res.status(403).json({
      success: false,
      error: {
        message: 'Запрещенный запрос',
        code: 'FORBIDDEN'
      }
    });
    
    return;
  }

  next();
};

// Middleware для логирования всех запросов
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();

  // Логируем начало запроса
  logger.info('REQUEST_START', {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    endpoint: req.path,
    method: req.method,
    userId: (req as any).user?.userId,
    companyId: (req as any).user?.companyId
  });

  // Перехватываем ответ для логирования
  const originalSend = res.send;
  res.send = function(data: any) {
    const duration = Date.now() - startTime;
    
    // Логируем завершение запроса
    logger.info('REQUEST_END', {
      ip: req.ip,
      endpoint: req.path,
      method: req.method,
      statusCode: res.statusCode,
      duration,
      userId: (req as any).user?.userId,
      companyId: (req as any).user?.companyId
    });

    return originalSend.call(this, data);
  };

  next();
};

// Функция для получения статистики подозрительной активности
export const getSuspiciousActivityStats = (): SuspiciousActivity[] => {
  return Array.from(suspiciousActivityMap.values());
};

// Экспорт всех функций
export const securityLogger = {
  authLogger,
  rateLimitLogger,
  csrfLogger,
  sqlInjectionDetector,
  xssDetector,
  requestLogger,
  getSuspiciousActivityStats
}; 