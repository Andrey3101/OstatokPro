import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true } as dotenv.DotenvConfigOptions);

/**
 * Единая конфигурация приложения. Переменные окружения валидируются при старте:
 * без обязательных секретов сервер не запустится (никаких «дефолтных» секретов).
 */
const bool = (def: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === '' ? def : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase())));

const int = (def: number) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (v === undefined || v === '') return def;
      const n = Number(v);
      if (!Number.isInteger(n)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Ожидается целое число, получено "${v}"` });
        return z.NEVER;
      }
      return n;
    });

const isTest = process.env['NODE_ENV'] === 'test';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: int(3000),
  HOST: z.string().default('0.0.0.0'),
  APP_URL: z.string().url().default('http://localhost:5173'),
  /** Число доверенных прокси перед API (nginx = 1; Caddy/балансировщик + nginx = 2) */
  TRUST_PROXY: int(1),

  DATABASE_URL: isTest ? z.string().default('postgresql://test') : z.string().min(1, 'DATABASE_URL обязателен'),

  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: int(6379),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_DB: int(0),

  JWT_SECRET: isTest ? z.string().default('x'.repeat(48)) : z.string().min(32, 'JWT_SECRET должен быть не короче 32 символов'),
  JWT_REFRESH_SECRET: isTest
    ? z.string().default('y'.repeat(48))
    : z.string().min(32, 'JWT_REFRESH_SECRET должен быть не короче 32 символов'),
  JWT_ACCESS_TOKEN_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_TOKEN_EXPIRES_IN: z.string().default('30d'),
  BCRYPT_ROUNDS: int(12),

  /** Ключ шифрования API-ключей маркетплейсов: 32 байта в base64 или hex. */
  ENCRYPTION_KEY: isTest
    ? z.string().default(Buffer.alloc(32, 7).toString('base64'))
    : z.string().min(32, 'ENCRYPTION_KEY обязателен (openssl rand -base64 32)'),

  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: int(15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: int(300),

  /** Общий секрет для вызовов от Telegram-бота (сервер-сервер). */
  BOT_API_SECRET: z.string().optional(),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_BOT_USERNAME: z.string().optional(),

  /** ЮKassa */
  YOOKASSA_SHOP_ID: z.string().optional(),
  YOOKASSA_SECRET_KEY: z.string().optional(),
  /** Проверять IP-адреса уведомлений ЮKassa (в проде — всегда) */
  YOOKASSA_CHECK_IP: bool(true),

  /** LLM: OpenAI-совместимый API. По умолчанию — российский провайдер (данные не уходят за рубеж). */
  AI_ENABLED: bool(false),
  AI_BASE_URL: z.string().url().default('https://llm.api.cloud.yandex.net/v1'),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('yandexgpt-lite/latest'),
  AI_FOLDER_ID: z.string().optional(),
  AI_TEMPERATURE: z.coerce.number().default(0.3),
  AI_MAX_TOKENS: int(2000),

  /** Фоновая синхронизация маркетплейсов, минуты (0 — выключено) */
  SYNC_INTERVAL_MINUTES: int(15),
  /** Задержка синхронизации для расчёта страхового буфера, минуты */
  SYNC_LAG_MINUTES: int(15),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: int(587),
  SMTP_SECURE: bool(false),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default('OstatokPro <noreply@localhost>'),

  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
  SWAGGER_ENABLED: bool(false),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  // eslint-disable-next-line no-console
  console.error(`❌ Некорректная конфигурация окружения:\n${issues}\nСм. packages/backend/env.example`);
  process.exit(1);
}
const env = parsed.data;

export const config = {
  nodeEnv: env.NODE_ENV,
  isProduction: env.NODE_ENV === 'production',
  port: env.PORT,
  host: env.HOST,
  appUrl: env.APP_URL,
  trustProxy: env.TRUST_PROXY,
  databaseUrl: env.DATABASE_URL,
  jwt: {
    secret: env.JWT_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
    accessTokenExpiresIn: env.JWT_ACCESS_TOKEN_EXPIRES_IN,
    refreshTokenExpiresIn: env.JWT_REFRESH_TOKEN_EXPIRES_IN,
  },
  bcryptRounds: env.BCRYPT_ROUNDS,
  encryptionKey: env.ENCRYPTION_KEY,
  cors: {
    origins: env.CORS_ORIGIN.split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    credentials: true,
  },
  rateLimit: { windowMs: env.RATE_LIMIT_WINDOW_MS, max: env.RATE_LIMIT_MAX_REQUESTS },
  redis: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    ...(env.REDIS_PASSWORD ? { password: env.REDIS_PASSWORD } : {}),
    db: env.REDIS_DB,
  },
  bot: {
    apiSecret: env.BOT_API_SECRET,
    token: env.TELEGRAM_BOT_TOKEN,
    username: env.TELEGRAM_BOT_USERNAME,
  },
  yookassa: {
    shopId: env.YOOKASSA_SHOP_ID,
    secretKey: env.YOOKASSA_SECRET_KEY,
    checkIp: env.YOOKASSA_CHECK_IP,
  },
  ai: {
    enabled: env.AI_ENABLED,
    baseUrl: env.AI_BASE_URL,
    apiKey: env.AI_API_KEY,
    model: env.AI_MODEL,
    folderId: env.AI_FOLDER_ID,
    temperature: env.AI_TEMPERATURE,
    maxTokens: env.AI_MAX_TOKENS,
  },
  sync: {
    intervalMinutes: env.SYNC_INTERVAL_MINUTES,
    lagMinutes: env.SYNC_LAG_MINUTES,
  },
  smtp: {
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.SMTP_FROM,
  },
  logLevel: env.LOG_LEVEL,
  swaggerEnabled: env.SWAGGER_ENABLED,
} as const;

export type AppConfig = typeof config;
export default config;
