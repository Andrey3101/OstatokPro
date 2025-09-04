import dotenv from 'dotenv';

// Загружаем переменные окружения
dotenv.config();

export interface Config {
  telegram: {
    botToken: string;
    webhookUrl?: string;
    webhookPath?: string;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    db: number;
  };
  app: {
    url: string;
    name: string;
    version: string;
  };
  logging: {
    level: string;
    format: string;
  };
}

export const config: Config = {
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    webhookUrl: process.env.TELEGRAM_WEBHOOK_URL,
    webhookPath: process.env.TELEGRAM_WEBHOOK_PATH || '/webhook'
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0')
  },
  app: {
    url: process.env.APP_URL || 'http://localhost:3000',
    name: 'OstatokPro Telegram Bot',
    version: process.env.npm_package_version || '1.0.0'
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json'
  }
};

// Проверяем обязательные переменные
if (!config.telegram.botToken) {
  throw new Error('TELEGRAM_BOT_TOKEN is required');
} 