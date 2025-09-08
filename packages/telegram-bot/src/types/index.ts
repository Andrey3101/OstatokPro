import { Context } from 'telegraf';

// Расширенные типы для Telegram
export interface ExtendedContext extends Context {
  user?: BotUser;
  session?: UserSession;
  startTime?: number;
  requestId?: string;
}

export interface BotUser {
  telegramId: string;
  userId?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  isAuthenticated: boolean;
  lastActivity: string;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  notifications: boolean;
  lowStockThreshold: number;
  reportFrequency: 'daily' | 'weekly' | 'monthly';
  language: 'ru' | 'en';
  timezone: string;
  currency: string;
}

export interface UserSession {
  id: string;
  telegramId: string;
  data: any;
  createdAt: string;
  updatedAt: string;
}

// Типы для сообщений
export interface TextMessage {
  text: string;
  message_id: number;
  date: number;
  chat: {
    id: number;
    type: string;
  };
  from?: {
    id: number;
    username?: string;
    first_name?: string;
    last_name?: string;
  };
}

export interface CallbackQuery {
  id: string;
  data: string;
  user: {
    id: number;
    username?: string;
    first_name?: string;
    last_name?: string;
  };
  message?: {
    message_id: number;
    date: number;
    chat: {
      id: number;
      type: string;
    };
  };
}

// Типы для API
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Типы для валидации
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  data?: any;
}

export interface ValidationRule {
  field: string;
  required?: boolean;
  type?: 'string' | 'number' | 'email' | 'telegram_id';
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => boolean;
}

// Типы для ошибок
export interface BotError extends Error {
  code: string;
  statusCode: number;
  userMessage?: string;
  context?: any;
}

export interface NetworkError {
  type: 'timeout' | 'connection' | 'server' | 'rate_limit' | 'unknown';
  message: string;
  retryable: boolean;
  retryDelay: number;
}

// Типы для callback данных
export interface CallbackData {
  action: string;
  params?: Record<string, any>;
  page?: number;
  limit?: number;
}

// Типы для кэширования
export interface CacheEntry<T = any> {
  key: string;
  data: T;
  ttl: number;
  createdAt: number;
  updatedAt: number;
}

export interface CacheStats {
  hits: number;
  misses: number;
  keys: number;
  memory: number;
}

// Типы для мониторинга
export interface BotMetrics {
  requests: number;
  errors: number;
  responseTime: number;
  activeUsers: number;
  commands: Record<string, number>;
}

export interface SystemHealth {
  api: boolean;
  redis: boolean;
  database: boolean;
  integrations: Record<string, boolean>;
  uptime: number;
  memory: number;
  cpu: number;
}

// Типы для уведомлений
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: any;
  isRead: boolean;
  createdAt: string;
}

export enum NotificationType {
  LOW_STOCK = 'LOW_STOCK',
  NEW_ORDER = 'NEW_ORDER',
  ORDER_SHIPPED = 'ORDER_SHIPPED',
  MARKETPLACE_SYNC = 'MARKETPLACE_SYNC',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
  USER_ACTIVITY = 'USER_ACTIVITY'
}

// Типы для планировщика
export interface ScheduledTask {
  id: string;
  name: string;
  cron: string;
  handler: string;
  enabled: boolean;
  lastRun?: string;
  nextRun?: string;
  errorCount: number;
}

// Типы для экспорта
export interface ExportOptions {
  format: 'csv' | 'xlsx' | 'pdf' | 'json';
  dataType: 'inventory' | 'orders' | 'analytics' | 'users';
  filters?: Record<string, any>;
  dateFrom?: string;
  dateTo?: string;
}

export interface ExportResult {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  url?: string;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

// Типы для поиска
export interface SearchQuery {
  query: string;
  type: 'products' | 'orders' | 'customers' | 'all';
  filters?: Record<string, any>;
  page: number;
  limit: number;
}

export interface SearchResult<T = any> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  query: string;
  filters?: Record<string, any>;
}

// Типы для пагинации
export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginationResult<T = any> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Типы для middleware
export interface MiddlewareContext extends ExtendedContext {
  startTime: number;
  requestId: string;
  rateLimit?: {
    remaining: number;
    reset: number;
  };
}

export interface MiddlewareResult {
  success: boolean;
  error?: string;
  data?: any;
}

// Типы для конфигурации
export interface BotConfig {
  telegram: {
    botToken: string;
    webhookUrl?: string;
    webhookPath?: string;
  };
  api: {
    baseUrl: string;
    timeout: number;
    retries: number;
    retryDelay: number;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    db: number;
    keyPrefix: string;
  };
  security: {
    rateLimit: {
      windowMs: number;
      max: number;
      skipSuccessfulRequests: boolean;
    };
    validation: {
      enabled: boolean;
      strict: boolean;
    };
  };
  cache: {
    enabled: boolean;
    ttl: number;
    maxKeys: number;
  };
  monitoring: {
    enabled: boolean;
    metrics: boolean;
    healthCheck: boolean;
  };
}

// Утилитарные типы
export type AsyncFunction<T = any> = (...args: any[]) => Promise<T>;
export type SyncFunction<T = any> = (...args: any[]) => T;
export type ErrorHandler = (error: BotError, ctx: ExtendedContext) => Promise<void>;
export type ValidationHandler = (data: any, rules: ValidationRule[]) => ValidationResult;
export type CacheHandler = <T>(key: string, data: T, ttl?: number) => Promise<void>;
export type LoggerHandler = (level: string, message: string, meta?: any) => void; 