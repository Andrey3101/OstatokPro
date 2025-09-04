import winston from 'winston';
import { config } from '../config';

// Создаем форматтер для логов
const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Создаем логгер
export const logger = winston.createLogger({
  level: config.logging.level,
  format: logFormat,
  defaultMeta: { service: 'telegram-bot' },
  transports: [
    // Логирование в консоль
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    // Логирование в файл
    new winston.transports.File({ 
      filename: 'logs/telegram-bot-error.log', 
      level: 'error' 
    }),
    new winston.transports.File({ 
      filename: 'logs/telegram-bot-combined.log' 
    })
  ]
});

// Если не продакшн, добавляем детальное логирование
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp(),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        return `${timestamp} [${level}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''}`;
      })
    )
  }));
} 