// Константы для проекта OstatokPro

// Лимиты для бесплатного тарифа
export const FREE_TIER_LIMITS = {
  MAX_PRODUCTS: 50,
  MAX_ORDERS_PER_MONTH: 100,
  MAX_INTEGRATIONS: 1,
  MAX_REPORTS_PER_MONTH: 5,
  MAX_USERS: 1
} as const;

// Лимиты для базового тарифа
export const BASIC_TIER_LIMITS = {
  MAX_PRODUCTS: 200,
  MAX_ORDERS_PER_MONTH: 1000,
  MAX_INTEGRATIONS: 2,
  MAX_REPORTS_PER_MONTH: 20,
  MAX_USERS: 3
} as const;

// Лимиты для PRO тарифа
export const PRO_TIER_LIMITS = {
  MAX_PRODUCTS: 500,
  MAX_ORDERS_PER_MONTH: 5000,
  MAX_INTEGRATIONS: 3,
  MAX_REPORTS_PER_MONTH: 100,
  MAX_USERS: 10
} as const;

// Лимиты для Enterprise тарифа
export const ENTERPRISE_TIER_LIMITS = {
  MAX_PRODUCTS: -1, // безлимитно
  MAX_ORDERS_PER_MONTH: -1, // безлимитно
  MAX_INTEGRATIONS: -1, // безлимитно
  MAX_REPORTS_PER_MONTH: -1, // безлимитно
  MAX_USERS: -1 // безлимитно
} as const;

// Пороги для уведомлений об остатках
export const STOCK_THRESHOLDS = {
  CRITICAL: 2,
  WARNING: 5,
  INFO: 10
} as const;

// Интервалы синхронизации (в секундах)
export const SYNC_INTERVALS = {
  MIN: 300, // 5 минут
  DEFAULT: 3600, // 1 час
  MAX: 86400 // 24 часа
} as const;

// Статусы API запросов
export const API_STATUS = {
  SUCCESS: 'success',
  ERROR: 'error',
  VALIDATION_ERROR: 'validation_error',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
  NOT_FOUND: 'not_found',
  RATE_LIMITED: 'rate_limited'
} as const;

// HTTP статус коды
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500
} as const;

// Форматы файлов для экспорта
export const EXPORT_FORMATS = {
  CSV: 'csv',
  EXCEL: 'excel',
  PDF: 'pdf'
} as const;

// Поддерживаемые языки
export const SUPPORTED_LANGUAGES = {
  RU: 'ru',
  EN: 'en'
} as const;

// Поддерживаемые валюты
export const SUPPORTED_CURRENCIES = {
  RUB: 'RUB',
  USD: 'USD',
  EUR: 'EUR'
} as const;

// Временные зоны
export const SUPPORTED_TIMEZONES = {
  MOSCOW: 'Europe/Moscow',
  UTC: 'UTC',
  NEW_YORK: 'America/New_York',
  LONDON: 'Europe/London'
} as const;

// Размеры файлов (в байтах)
export const FILE_SIZE_LIMITS = {
  AVATAR: 5 * 1024 * 1024, // 5MB
  PRODUCT_IMAGE: 10 * 1024 * 1024, // 10MB
  EXCEL_IMPORT: 50 * 1024 * 1024, // 50MB
  REPORT_EXPORT: 100 * 1024 * 1024 // 100MB
} as const;

// Пагинация
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  MIN_PAGE_SIZE: 1
} as const;

// JWT токены
export const JWT_CONFIG = {
  ACCESS_TOKEN_EXPIRES_IN: '15m',
  REFRESH_TOKEN_EXPIRES_IN: '7d',
  RESET_PASSWORD_TOKEN_EXPIRES_IN: '1h',
  EMAIL_VERIFICATION_TOKEN_EXPIRES_IN: '24h'
} as const;

// Redis ключи
export const REDIS_KEYS = {
  USER_SESSION: 'user:session:',
  USER_PROFILE: 'user:profile:',
  PRODUCT_CACHE: 'product:',
  INVENTORY_CACHE: 'inventory:',
  ORDER_CACHE: 'order:',
  ANALYTICS_CACHE: 'analytics:',
  RATE_LIMIT: 'rate_limit:'
} as const;

// Кэширование
export const CACHE_TTL = {
  USER_PROFILE: 3600, // 1 час
  PRODUCT: 1800, // 30 минут
  INVENTORY: 900, // 15 минут
  ORDER: 300, // 5 минут
  ANALYTICS: 7200, // 2 часа
  REPORT: 86400 // 24 часа
} as const;

// Уведомления
export const NOTIFICATION_TYPES = {
  LOW_STOCK: 'low_stock',
  ORDER_RECEIVED: 'order_received',
  SHIPMENT_DUE: 'shipment_due',
  DAILY_REPORT: 'daily_report',
  KPI_ALERT: 'kpi_alert',
  SYSTEM_UPDATE: 'system_update'
} as const;

// Telegram команды
export const TELEGRAM_COMMANDS = {
  START: '/start',
  HELP: '/help',
  STATUS: '/status',
  INVENTORY: '/inventory',
  ORDERS: '/orders',
  REPORT: '/report',
  SETTINGS: '/settings'
} as const; 