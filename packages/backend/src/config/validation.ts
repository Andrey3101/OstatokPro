import { z } from 'zod';

// Схема валидации конфигурации
export const configSchema = z.object({
  // Основные настройки
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.string().regex(/^\d+$/).transform(Number).default('3001'),
  
  // База данных
  DATABASE_URL: z.string().url('Invalid database URL'),
  
  // JWT
  JWT_SECRET: z.string().min(32, 'JWT secret must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('1h'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  
  // Redis
  REDIS_URL: z.string().url('Invalid Redis URL').optional(),
  
  // CORS
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  CORS_CREDENTIALS: z.string().transform(val => val === 'true').default('true'),
  
  // Rate limiting
  RATE_LIMIT_WINDOW_MS: z.string().regex(/^\d+$/).transform(Number).default('900000'), // 15 минут
  RATE_LIMIT_MAX: z.string().regex(/^\d+$/).transform(Number).default('100'),
  
  // Маркетплейсы
  OZON_API_URL: z.string().url().default('https://api-seller.ozon.ru'),
  WILDBERRIES_API_URL: z.string().url().default('https://suppliers-api.wildberries.ru'),
  YANDEX_MARKET_API_URL: z.string().url().default('https://api.partner.market.yandex.ru'),
  
  // Логирование
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  LOG_FILE_MAX_SIZE: z.string().regex(/^\d+$/).transform(Number).default('5242880'), // 5MB
  LOG_FILE_MAX_FILES: z.string().regex(/^\d+$/).transform(Number).default('5'),
  
  // Безопасность
  BCRYPT_ROUNDS: z.string().regex(/^\d+$/).transform(Number).default('12'),
  SESSION_SECRET: z.string().min(32, 'Session secret must be at least 32 characters'),
  
  // Файлы
  MAX_FILE_SIZE: z.string().regex(/^\d+$/).transform(Number).default('10485760'), // 10MB
  UPLOAD_PATH: z.string().default('./uploads'),
  
  // Мониторинг
  HEALTH_CHECK_INTERVAL: z.string().regex(/^\d+$/).transform(Number).default('30000'), // 30 секунд
  METRICS_ENABLED: z.string().transform(val => val === 'true').default('true'),
  
  // Telegram Bot
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_WEBHOOK_URL: z.string().url().optional(),
  
  // Email
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().regex(/^\d+$/).transform(Number).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().email().optional(),
  
  // Внешние сервисы
  SENTRY_DSN: z.string().url().optional(),
  NEW_RELIC_LICENSE_KEY: z.string().optional()
});

// Тип конфигурации
export type Config = z.infer<typeof configSchema>;

// Функция для валидации и загрузки конфигурации
export function loadConfig(): Config {
  try {
    const config = configSchema.parse(process.env);
    
    // Дополнительные проверки
    if (config.NODE_ENV === 'production') {
      if (!config.SENTRY_DSN) {
        console.warn('⚠️  SENTRY_DSN not set in production');
      }
      
      if (config.LOG_LEVEL === 'debug') {
        console.warn('⚠️  Debug logging enabled in production');
      }
    }
    
    return config;
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('❌ Configuration validation failed:');
      error.errors.forEach(err => {
        console.error(`  - ${err.path.join('.')}: ${err.message}`);
      });
      process.exit(1);
    }
    throw error;
  }
}

// Функция для проверки обязательных переменных окружения
export function checkRequiredEnvVars(required: string[]): void {
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach(key => console.error(`  - ${key}`));
    process.exit(1);
  }
}

// Функция для валидации конфигурации маркетплейсов
export function validateMarketplaceConfig(marketplace: string, config: any): boolean {
  const requiredFields = ['apiKey', 'apiSecret'];
  const missing = requiredFields.filter(field => !config[field]);
  
  if (missing.length > 0) {
    console.warn(`⚠️  ${marketplace} configuration incomplete. Missing: ${missing.join(', ')}`);
    return false;
  }
  
  return true;
}

