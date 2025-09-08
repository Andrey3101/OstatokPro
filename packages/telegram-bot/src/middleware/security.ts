import { Telegraf, Context } from 'telegraf';
import { ExtendedContext, BotError } from '../types';
import { logger } from '../utils/logger';
import { getRedisClient } from '../database/redis';
import { validateTelegramId, sanitizeText } from '../utils/validation';
import { handleAuthError, handlePermissionError, createBotError } from '../utils/errorHandler';
import { UserService } from '../services/userService';

export class SecurityMiddleware {
  private static rateLimitStore = new Map<string, { count: number; resetTime: number }>();
  private static spamStore = new Map<string, { count: number; lastMessage: number }>();
  
  // Конфигурация безопасности
  private static config = {
    rateLimit: {
      windowMs: 60 * 1000, // 1 минута
      max: 10, // максимум 10 запросов в минуту
      skipSuccessfulRequests: false
    },
    spamProtection: {
      windowMs: 10 * 1000, // 10 секунд
      max: 3, // максимум 3 сообщения за 10 секунд
      blockDuration: 5 * 60 * 1000 // блокировка на 5 минут
    },
    blockedUsers: new Set<string>()
  };

  // Инициализация middleware
  static init(bot: Telegraf<Context>): void {
    logger.info('Initializing security middleware...');
    
    // Middleware для логирования запросов
    bot.use(async (ctx, next) => {
      const startTime = Date.now();
      const requestId = this.generateRequestId();
      
      // Расширяем контекст
      (ctx as ExtendedContext).startTime = startTime;
      (ctx as ExtendedContext).requestId = requestId;
      
      logger.info('Request started', {
        requestId,
        telegramId: ctx.from?.id,
        username: ctx.from?.username,
        chatId: ctx.chat?.id,
        updateType: ctx.updateType
      });
      
      await next();
      
      const duration = Date.now() - startTime;
      logger.info('Request completed', {
        requestId,
        duration,
        telegramId: ctx.from?.id
      });
    });

    // Middleware для валидации Telegram ID
    bot.use(async (ctx, next) => {
      if (ctx.from?.id) {
        const validation = validateTelegramId(ctx.from.id.toString());
        if (!validation.isValid) {
          logger.warn('Invalid Telegram ID', {
            telegramId: ctx.from.id,
            errors: validation.errors
          });
          await ctx.reply('❌ Ошибка: неверный Telegram ID');
          return;
        }
      }
      
      await next();
    });

    // Middleware для защиты от спама
    bot.use(async (ctx, next) => {
      if (ctx.from?.id) {
        const telegramId = ctx.from.id.toString();
        
        if (this.config.blockedUsers.has(telegramId)) {
          logger.warn('Blocked user attempt', { telegramId });
          await ctx.reply('🚫 Вы заблокированы за нарушение правил использования бота');
          return;
        }
        
        const isSpam = await this.checkSpam(telegramId);
        if (isSpam) {
          logger.warn('Spam detected', { telegramId });
          await this.blockUser(telegramId);
          await ctx.reply('🚫 Вы заблокированы за спам');
          return;
        }
      }
      
      await next();
    });

    // Middleware для rate limiting
    bot.use(async (ctx, next) => {
      if (ctx.from?.id) {
        const telegramId = ctx.from.id.toString();
        const isRateLimited = await this.checkRateLimit(telegramId);
        
        if (isRateLimited) {
          logger.warn('Rate limit exceeded', { telegramId });
          await ctx.reply('⏳ Слишком много запросов. Подождите немного.');
          return;
        }
      }
      
      await next();
    });

    // Middleware для обработки ошибок
    bot.catch(async (error, ctx) => {
      const err = error as { message?: string; stack?: string };
      logger.error('Unhandled error', {
        error: err.message,
        stack: err.stack,
        telegramId: ctx.from?.id,
        updateType: ctx.updateType
      });
      
      try {
        if (error instanceof Error && (error as BotError).code) {
          await this.handleBotError(error as BotError, ctx as ExtendedContext);
        } else {
          await ctx.reply('❌ Произошла неожиданная ошибка. Попробуйте позже.');
        }
      } catch (replyError) {
        logger.error('Error sending error message:', replyError);
      }
    });

    logger.info('Security middleware initialized successfully');
  }

  // Проверка аутентификации
  static async requireAuth(ctx: ExtendedContext, next: () => Promise<void>): Promise<void> {
    try {
      const telegramId = ctx.from?.id?.toString();
      if (!telegramId) {
        throw handleAuthError('Telegram ID не найден');
      }

      const user = await UserService.getUser(telegramId);
      if (!user || !user.isAuthenticated) {
        await ctx.reply('🔐 Для доступа к этой функции необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
        return;
      }

      // Добавляем пользователя в контекст
      ctx.user = user;
      
      await next();
    } catch (error) {
      await this.handleBotError(error as BotError, ctx);
    }
  }

  // Проверка прав доступа
  static async requirePermission(
    ctx: ExtendedContext, 
    requiredRole: string,
    next: () => Promise<void>
  ): Promise<void> {
    try {
      if (!ctx.user) {
        throw handleAuthError('Пользователь не аутентифицирован');
      }

      // Здесь можно добавить проверку ролей
      // Пока что просто проверяем, что пользователь аутентифицирован
      
      await next();
    } catch (error) {
      await this.handleBotError(error as BotError, ctx);
    }
  }

  // Проверка rate limit
  private static async checkRateLimit(telegramId: string): Promise<boolean> {
    const now = Date.now();
    const key = `rate_limit:${telegramId}`;
    
    const current = this.rateLimitStore.get(key);
    
    if (!current || now > current.resetTime) {
      this.rateLimitStore.set(key, {
        count: 1,
        resetTime: now + this.config.rateLimit.windowMs
      });
      return false;
    }
    
    if (current.count >= this.config.rateLimit.max) {
      return true;
    }
    
    current.count++;
    return false;
  }

  // Проверка спама
  private static async checkSpam(telegramId: string): Promise<boolean> {
    const now = Date.now();
    const key = `spam:${telegramId}`;
    
    const current = this.spamStore.get(key);
    
    if (!current || now > current.lastMessage + this.config.spamProtection.windowMs) {
      this.spamStore.set(key, {
        count: 1,
        lastMessage: now
      });
      return false;
    }
    
    if (current.count >= this.config.spamProtection.max) {
      return true;
    }
    
    current.count++;
    current.lastMessage = now;
    return false;
  }

  // Блокировка пользователя
  private static async blockUser(telegramId: string): Promise<void> {
    this.config.blockedUsers.add(telegramId);
    
    try {
      const redis = getRedisClient();
      await redis.setex(`blocked:${telegramId}`, 300, Date.now().toString()); // 5 минут
    } catch (error) {
      logger.error('Error blocking user in Redis:', error);
    }
    
    logger.warn('User blocked', { telegramId });
  }

  // Разблокировка пользователя
  static async unblockUser(telegramId: string): Promise<void> {
    this.config.blockedUsers.delete(telegramId);
    
    try {
      const redis = getRedisClient();
      await redis.del(`blocked:${telegramId}`);
    } catch (error) {
      logger.error('Error unblocking user in Redis:', error);
    }
    
    logger.info('User unblocked', { telegramId });
  }

  // Загрузка заблокированных пользователей из Redis
  static async loadBlockedUsers(): Promise<void> {
    try {
      const redis = getRedisClient();
      const blockedKeys = await redis.keys('blocked:*');
      
      for (const key of blockedKeys) {
        const telegramId = key.replace('blocked:', '');
        const blockTime = await redis.get(key);
        
        if (blockTime) {
          const blockTimestamp = parseInt(blockTime);
          const now = Date.now();
          
          // Если блокировка еще активна
          if (now - blockTimestamp < this.config.spamProtection.blockDuration) {
            this.config.blockedUsers.add(telegramId);
          } else {
            // Удаляем истекшую блокировку
            await redis.del(key);
          }
        }
      }
      
      logger.info(`Loaded ${this.config.blockedUsers.size} blocked users`);
    } catch (error) {
      logger.error('Error loading blocked users:', error);
    }
  }

  // Очистка старых записей
  static cleanup(): void {
    const now = Date.now();
    
    // Очистка rate limit
    for (const [key, data] of this.rateLimitStore.entries()) {
      if (now > data.resetTime) {
        this.rateLimitStore.delete(key);
      }
    }
    
    // Очистка spam store
    for (const [key, data] of this.spamStore.entries()) {
      if (now > data.lastMessage + this.config.spamProtection.windowMs) {
        this.spamStore.delete(key);
      }
    }
  }

  // Валидация входящих данных
  static validateInput(data: any, rules: any[]): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    for (const rule of rules) {
      const value = data[rule.field];
      
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(`Поле "${rule.field}" обязательно`);
        continue;
      }
      
      if (value !== undefined && value !== null && value !== '') {
        // Санитизация строк
        if (typeof value === 'string') {
          data[rule.field] = sanitizeText(value);
          
          if (rule.maxLength && data[rule.field].length > rule.maxLength) {
            errors.push(`Поле "${rule.field}" слишком длинное`);
          }
        }
        
        // Проверка паттерна
        if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
          errors.push(`Поле "${rule.field}" не соответствует формату`);
        }
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Обработка ошибок бота
  private static async handleBotError(error: BotError, ctx: ExtendedContext): Promise<void> {
    try {
      logger.error('Bot error handled', {
        error: error.message,
        code: error.code,
        statusCode: error.statusCode,
        telegramId: ctx.from?.id,
        context: error.context
      });
      
      const userMessage = error.userMessage || '❌ Произошла ошибка. Попробуйте позже.';
      await ctx.reply(userMessage);
      
      // Уведомление администратора для критических ошибок
      if (error.statusCode >= 500) {
        await this.notifyAdmin(error, ctx);
      }
    } catch (replyError) {
      logger.error('Error handling bot error:', replyError);
    }
  }

  // Уведомление администратора
  private static async notifyAdmin(error: BotError, ctx: ExtendedContext): Promise<void> {
    try {
      const adminIds = process.env.TELEGRAM_ADMIN_IDS?.split(',') || [];
      
      for (const adminId of adminIds) {
        const message = `
🚨 Критическая ошибка безопасности!

👤 Пользователь: ${ctx.from?.id} (@${ctx.from?.username})
💬 Чат: ${ctx.chat?.id}
❌ Ошибка: ${error.message}
🔧 Код: ${error.code}
📊 Статус: ${error.statusCode}
⏰ Время: ${new Date().toLocaleString('ru-RU')}
        `;
        
        logger.error('Admin security notification', { adminId, message });
      }
    } catch (notifyError) {
      logger.error('Error notifying admin about security issue:', notifyError);
    }
  }

  // Генерация ID запроса
  private static generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Получение статистики безопасности
  static getSecurityStats(): {
    blockedUsers: number;
    rateLimitHits: number;
    spamDetections: number;
    activeBlocks: number;
  } {
    return {
      blockedUsers: this.config.blockedUsers.size,
      rateLimitHits: this.rateLimitStore.size,
      spamDetections: this.spamStore.size,
      activeBlocks: this.config.blockedUsers.size
    };
  }
}

// Экспорт middleware функций
export const requireAuth = SecurityMiddleware.requireAuth;
export const requirePermission = SecurityMiddleware.requirePermission;
export const initSecurity = SecurityMiddleware.init;
export const loadBlockedUsers = SecurityMiddleware.loadBlockedUsers;
export const cleanupSecurity = SecurityMiddleware.cleanup;
export const unblockUser = SecurityMiddleware.unblockUser;
export const getSecurityStats = SecurityMiddleware.getSecurityStats; 