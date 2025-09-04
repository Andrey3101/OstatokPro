import winston from 'winston';
import path from 'path';
import { config } from '../config';

// Создание директории для логов
const logDir = path.join(process.cwd(), 'logs');

// Базовый формат для логов
const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Основной логгер
export const logger = winston.createLogger({
  level: config.nodeEnv === 'development' ? 'debug' : 'info',
  format: logFormat,
  defaultMeta: { service: 'ostatokpro-backend' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      tailable: true
    })
  ]
});

// Логгер для запросов
export const requestLogger = winston.createLogger({
  level: 'info',
  format: logFormat,
  defaultMeta: { service: 'ostatokpro-requests' },
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, 'requests.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      tailable: true
    })
  ]
});

// Логгер для ошибок
export const errorLogger = winston.createLogger({
  level: 'error',
  format: logFormat,
  defaultMeta: { service: 'ostatokpro-errors' },
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      tailable: true
    })
  ]
});

// Создание отдельного логгера для аудита
export const auditLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'ostatokpro-audit' },
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, 'audit.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 10,
      tailable: true
    })
  ]
});

// Функции для логирования различных типов событий
export const logUserAction = (userId: string, action: string, details?: any) => {
  auditLogger.info('User action', {
    userId,
    action,
    details,
    timestamp: new Date().toISOString()
  });
};

export const logApiRequest = (req: any, res: any, duration: number) => {
  requestLogger.info('API request', {
    method: req.method,
    url: req.url,
    statusCode: res.statusCode,
    duration,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.userId,
    timestamp: new Date().toISOString()
  });
};

export const logSecurityEvent = (event: string, details: any) => {
  errorLogger.warn('Security event', {
    event,
    details,
    timestamp: new Date().toISOString()
  });
};

export const logDatabaseQuery = (query: string, duration: number, params?: any) => {
  if (config.nodeEnv === 'development') {
    logger.debug('Database query', {
      query,
      duration,
      params,
      timestamp: new Date().toISOString()
    });
  }
};

export const logMarketplaceSync = (marketplace: string, status: string, details?: any) => {
  logger.info('Marketplace sync', {
    marketplace,
    status,
    details,
    timestamp: new Date().toISOString()
  });
};

// Graceful shutdown для логгера
export const closeLogger = () => {
  logger.end();
  requestLogger.end();
  errorLogger.end();
  auditLogger.end();
};

// Обработка необработанных ошибок
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at Promise:', { reason, promise });
  process.exit(1);
});

export default logger; 