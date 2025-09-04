import { BotError, NetworkError, ExtendedContext } from '../types';
import { logger } from './logger';
import { getRedisClient } from '../database/redis';

export class ErrorHandler {
  private static retryQueue = new Map<string, { attempts: number; lastAttempt: number; delay: number }>();
  private static maxRetries = 3;
  private static baseDelay = 1000; // 1 секунда

  // Классификация ошибок
  static classifyError(error: any): NetworkError {
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      return {
        type: 'connection',
        message: 'Ошибка подключения к серверу',
        retryable: true,
        retryDelay: this.baseDelay
      };
    }

    if (error.code === 'ETIMEDOUT' || error.message?.includes('timeout')) {
      return {
        type: 'timeout',
        message: 'Превышено время ожидания',
        retryable: true,
        retryDelay: this.baseDelay * 2
      };
    }

    if (error.response?.status === 429) {
      return {
        type: 'rate_limit',
        message: 'Превышен лимит запросов',
        retryable: true,
        retryDelay: this.baseDelay * 5
      };
    }

    if (error.response?.status >= 500) {
      return {
        type: 'server',
        message: 'Ошибка сервера',
        retryable: true,
        retryDelay: this.baseDelay * 3
      };
    }

    return {
      type: 'unknown',
      message: error.message || 'Неизвестная ошибка',
      retryable: false,
      retryDelay: 0
    };
  }

  // Обработка ошибок с retry логикой
  static async handleWithRetry<T>(
    operation: () => Promise<T>,
    context: string,
    maxRetries: number = this.maxRetries
  ): Promise<T> {
    let lastError: any;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        const networkError = this.classifyError(error);
        
        // Логируем ошибку
        this.logError(error, context, attempt);
        
        // Если ошибка не подлежит повторной попытке или достигнут лимит
        if (!networkError.retryable || attempt === maxRetries) {
          break;
        }
        
        // Ждем перед следующей попыткой
        const delay = networkError.retryDelay * Math.pow(2, attempt);
        await this.sleep(delay);
        
        logger.info(`Retry attempt ${attempt + 1}/${maxRetries} for ${context}`, {
          error: networkError.message,
          delay
        });
      }
    }
    
    // Если все попытки исчерпаны, создаем финальную ошибку
    const finalError = this.createBotError(
      lastError?.message || 'Операция не удалась после всех попыток',
      'RETRY_FAILED',
      500,
      context
    );
    
    throw finalError;
  }

  // Обработка ошибок Telegram бота
  static async handleBotError(error: BotError, ctx: ExtendedContext): Promise<void> {
    try {
      // Логируем ошибку
      this.logBotError(error, ctx);
      
      // Определяем пользовательское сообщение
      const userMessage = this.getUserMessage(error);
      
      // Отправляем сообщение пользователю
      await ctx.reply(userMessage);
      
      // Если это критическая ошибка, уведомляем администратора
      if (error.statusCode >= 500) {
        await this.notifyAdmin(error, ctx);
      }
      
    } catch (replyError) {
      logger.error('Error sending error message to user:', replyError);
    }
  }

  // Обработка сетевых ошибок API
  static async handleApiError(error: any, context: string): Promise<never> {
    const networkError = this.classifyError(error);
    
    logger.error('API Error', {
      context,
      error: networkError,
      originalError: error.message,
      status: error.response?.status,
      data: error.response?.data
    });
    
    const botError = this.createBotError(
      networkError.message,
      'API_ERROR',
      error.response?.status || 500,
      context
    );
    
    throw botError;
  }

  // Обработка ошибок валидации
  static handleValidationError(errors: string[], field?: string): BotError {
    const message = field ? 
      `Ошибка валидации в поле "${field}": ${errors.join(', ')}` :
      `Ошибка валидации: ${errors.join(', ')}`;
    
    return this.createBotError(message, 'VALIDATION_ERROR', 400);
  }

  // Обработка ошибок аутентификации
  static handleAuthError(message: string = 'Ошибка аутентификации'): BotError {
    return this.createBotError(message, 'AUTH_ERROR', 401);
  }

  // Обработка ошибок авторизации
  static handlePermissionError(message: string = 'Недостаточно прав'): BotError {
    return this.createBotError(message, 'PERMISSION_ERROR', 403);
  }

  // Обработка ошибок ресурсов
  static handleNotFoundError(resource: string): BotError {
    return this.createBotError(
      `${resource} не найден`,
      'NOT_FOUND',
      404
    );
  }

  // Создание BotError
  static createBotError(
    message: string,
    code: string,
    statusCode: number = 500,
    context?: string
  ): BotError {
    const error = new Error(message) as BotError;
    error.code = code;
    error.statusCode = statusCode;
    error.userMessage = this.getUserMessage(error);
    error.context = context;
    return error;
  }

  // Получение пользовательского сообщения
  static getUserMessage(error: BotError): string {
    if (error.userMessage) {
      return error.userMessage;
    }
    
    switch (error.code) {
      case 'VALIDATION_ERROR':
        return '❌ Ошибка в данных. Проверьте введенную информацию.';
      case 'AUTH_ERROR':
        return '🔐 Ошибка авторизации. Попробуйте войти снова.';
      case 'PERMISSION_ERROR':
        return '🚫 Недостаточно прав для выполнения операции.';
      case 'NOT_FOUND':
        return '🔍 Запрашиваемый ресурс не найден.';
      case 'API_ERROR':
        return '🌐 Ошибка подключения к серверу. Попробуйте позже.';
      case 'RETRY_FAILED':
        return '⏱️ Операция не удалась. Попробуйте позже.';
      case 'RATE_LIMIT':
        return '⏳ Слишком много запросов. Подождите немного.';
      default:
        return '❌ Произошла ошибка. Попробуйте позже или обратитесь к поддержке.';
    }
  }

  // Логирование ошибок
  static logError(error: any, context: string, attempt: number = 0): void {
    const logData = {
      context,
      error: error.message,
      stack: error.stack,
      code: error.code,
      statusCode: error.response?.status,
      attempt,
      timestamp: new Date().toISOString()
    };
    
    if (error.response?.status >= 500) {
      logger.error('Server Error', logData);
    } else if (error.response?.status >= 400) {
      logger.warn('Client Error', logData);
    } else {
      logger.error('Network Error', logData);
    }
  }

  // Логирование ошибок бота
  static logBotError(error: BotError, ctx: ExtendedContext): void {
    const logData = {
      telegramId: ctx.from?.id,
      username: ctx.from?.username,
      chatId: ctx.chat?.id,
      error: error.message,
      code: error.code,
      statusCode: error.statusCode,
      context: error.context,
      timestamp: new Date().toISOString()
    };
    
    logger.error('Bot Error', logData);
  }

  // Уведомление администратора
  static async notifyAdmin(error: BotError, ctx: ExtendedContext): Promise<void> {
    try {
      const adminIds = process.env.TELEGRAM_ADMIN_IDS?.split(',') || [];
      
      for (const adminId of adminIds) {
        const message = `
🚨 Критическая ошибка бота!

👤 Пользователь: ${ctx.from?.id} (@${ctx.from?.username})
💬 Чат: ${ctx.chat?.id}
❌ Ошибка: ${error.message}
🔧 Код: ${error.code}
📊 Статус: ${error.statusCode}
⏰ Время: ${new Date().toLocaleString('ru-RU')}
        `;
        
        // Здесь должна быть логика отправки сообщения администратору
        // Пока что просто логируем
        logger.error('Admin notification', { adminId, message });
      }
    } catch (notifyError) {
      logger.error('Error notifying admin:', notifyError);
    }
  }

  // Управление retry очереди
  static canRetry(operationId: string): boolean {
    const retryInfo = this.retryQueue.get(operationId);
    if (!retryInfo) return true;
    
    const now = Date.now();
    const timeSinceLastAttempt = now - retryInfo.lastAttempt;
    
    return retryInfo.attempts < this.maxRetries && timeSinceLastAttempt >= retryInfo.delay;
  }

  static registerRetry(operationId: string): void {
    const retryInfo = this.retryQueue.get(operationId) || {
      attempts: 0,
      lastAttempt: 0,
      delay: this.baseDelay
    };
    
    retryInfo.attempts++;
    retryInfo.lastAttempt = Date.now();
    retryInfo.delay = this.baseDelay * Math.pow(2, retryInfo.attempts - 1);
    
    this.retryQueue.set(operationId, retryInfo);
  }

  static resetRetryCount(operationId: string): void {
    this.retryQueue.delete(operationId);
  }

  // Очистка старых записей retry
  static cleanupRetryQueue(): void {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 минут
    
    for (const [operationId, retryInfo] of this.retryQueue.entries()) {
      if (now - retryInfo.lastAttempt > maxAge) {
        this.retryQueue.delete(operationId);
      }
    }
  }

  // Утилитарные функции
  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Получение статистики ошибок
  static async getErrorStats(): Promise<{
    total: number;
    byType: Record<string, number>;
    byCode: Record<string, number>;
    recent: any[];
  }> {
    try {
      const redis = getRedisClient();
      const errorKeys = await redis.keys('error:*');
      
      const stats = {
        total: 0,
        byType: {} as Record<string, number>,
        byCode: {} as Record<string, number>,
        recent: [] as any[]
      };
      
      for (const key of errorKeys.slice(0, 100)) { // Ограничиваем для производительности
        const errorData = await redis.get(key);
        if (errorData) {
          const error = JSON.parse(errorData);
          stats.total++;
          
          stats.byType[error.type || 'unknown'] = (stats.byType[error.type || 'unknown'] || 0) + 1;
          stats.byCode[error.code || 'unknown'] = (stats.byCode[error.code || 'unknown'] || 0) + 1;
          
          if (stats.recent.length < 10) {
            stats.recent.push(error);
          }
        }
      }
      
      return stats;
    } catch (error) {
      logger.error('Error getting error stats:', error);
      return {
        total: 0,
        byType: {},
        byCode: {},
        recent: []
      };
    }
  }
}

// Экспорт утилитарных функций
export const handleWithRetry = ErrorHandler.handleWithRetry;
export const handleBotError = ErrorHandler.handleBotError;
export const handleApiError = ErrorHandler.handleApiError;
export const handleValidationError = ErrorHandler.handleValidationError;
export const handleAuthError = ErrorHandler.handleAuthError;
export const handlePermissionError = ErrorHandler.handlePermissionError;
export const handleNotFoundError = ErrorHandler.handleNotFoundError;
export const createBotError = ErrorHandler.createBotError;
export const classifyError = ErrorHandler.classifyError; 