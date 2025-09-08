import { logger } from '../utils/logger';
import { apiService } from './apiClient';
import { BotUser } from '../types';
// import { User } from '@ostatokpro/shared'; // Удаляем неиспользуемый импорт

// Мок Redis клиента для демонстрации
const redis = {
  get: async (key: string): Promise<string | null> => {
    logger.info(`Redis GET: ${key}`);
    return null; // Мок возвращает null
  },
  set: async (key: string, value: string, ttl?: number): Promise<void> => {
    logger.info(`Redis SET: ${key} = ${value}, TTL: ${ttl}`);
  },
  del: async (key: string): Promise<void> => {
    logger.info(`Redis DEL: ${key}`);
  },
  exists: async (key: string): Promise<boolean> => {
    logger.info(`Redis EXISTS: ${key}`);
    return false; // Мок возвращает false
  },
  // helper for setex used below
  setex: async (key: string, ttl: number, value: string): Promise<void> => {
    logger.info(`Redis SETEX: ${key} = ${value}, TTL: ${ttl}`);
  },
  keys: async (pattern: string): Promise<string[]> => {
    logger.info(`Redis KEYS: ${pattern}`);
    return [];
  }
};

// Тип BotUser импортируется из ../types

// Ключи для Redis
const USER_KEY_PREFIX = 'bot:user:';
const USER_SESSION_PREFIX = 'bot:session:';
const USER_TOKEN_PREFIX = 'bot:token:';

// TTL для кэша (в секундах)
const USER_CACHE_TTL = 3600; // 1 час
const SESSION_CACHE_TTL = 86400; // 24 часа
const TOKEN_CACHE_TTL = 3600; // 1 час

export class UserService {
  // Получение пользователя по Telegram ID
  static async getUser(telegramId: string): Promise<BotUser | null> {
    try {
      const key = `${USER_KEY_PREFIX}${telegramId}`;
      const cached = await redis.get(key);
      
      if (cached) {
        return JSON.parse(cached);
      }

      // Если нет в кэше, создаем нового пользователя
      const user: BotUser = {
        telegramId,
        isAuthenticated: false,
        lastActivity: new Date().toISOString(),
        preferences: {
          notifications: true,
          lowStockThreshold: 10,
          reportFrequency: 'daily',
          language: 'ru',
          timezone: 'Europe/Moscow',
          currency: 'RUB'
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Сохраняем в Redis
      await redis.setex(key, USER_CACHE_TTL, JSON.stringify(user));
      
      return user;
    } catch (error) {
      logger.error('Error getting user:', error);
      return null;
    }
  }

  // Создание или обновление пользователя
  static async createOrUpdateUser(telegramId: string, userData: Partial<BotUser>): Promise<BotUser> {
    try {
      const existingUser = await this.getUser(telegramId);
      const now = new Date().toISOString();
      const baseUser: BotUser = existingUser ?? {
        telegramId,
        isAuthenticated: false,
        lastActivity: now,
        preferences: {
          notifications: true,
          lowStockThreshold: 10,
          reportFrequency: 'daily',
          language: 'ru',
          timezone: 'Europe/Moscow',
          currency: 'RUB'
        },
        createdAt: now,
        updatedAt: now
      };
      const updatedUser: BotUser = {
        ...baseUser,
        ...userData,
        telegramId,
        updatedAt: now,
        lastActivity: now
      };

      const key = `${USER_KEY_PREFIX}${telegramId}`;
      await redis.setex(key, USER_CACHE_TTL, JSON.stringify(updatedUser));
      
      return updatedUser;
    } catch (error) {
      logger.error('Error creating/updating user:', error);
      throw error;
    }
  }

  // Аутентификация пользователя
  static async authenticateUser(telegramId: string, email: string): Promise<boolean> {
    try {
      // Проверяем, существует ли пользователь в основной системе
      // В текущем API нет метода getUserByTelegramId, используем getCurrentUser как фолбэк
      const response = await apiService.getCurrentUser();
      
      if (response.success && response.data) {
        // Пользователь найден, обновляем данные
        const u = response.data.user;
        await this.createOrUpdateUser(telegramId, {
          userId: u.id,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          isAuthenticated: true
        });
        
        logger.info(`User ${telegramId} authenticated successfully`);
        return true;
      }

      // Если пользователь не найден, пытаемся создать связь
      const authResponse = await apiService.authenticateUser(telegramId, email);
      
      if (authResponse.success && authResponse.data) {
        await this.createOrUpdateUser(telegramId, {
          userId: authResponse.data.user.id,
          email: authResponse.data.user.email,
          firstName: authResponse.data.user.firstName,
          lastName: authResponse.data.user.lastName,
          isAuthenticated: true
        });
        
        // Сохраняем токен
        await this.saveUserToken(telegramId, authResponse.data.token);
        
        logger.info(`User ${telegramId} linked to email ${email}`);
        return true;
      }

      return false;
    } catch (error) {
      logger.error('Error authenticating user:', error);
      return false;
    }
  }

  // Сохранение токена пользователя
  static async saveUserToken(telegramId: string, token: string): Promise<void> {
    try {
      const key = `${USER_TOKEN_PREFIX}${telegramId}`;
      await redis.setex(key, TOKEN_CACHE_TTL, token);
    } catch (error) {
      logger.error('Error saving user token:', error);
    }
  }

  // Получение токена пользователя
  static async getUserToken(telegramId: string): Promise<string | null> {
    try {
      const key = `${USER_TOKEN_PREFIX}${telegramId}`;
      return await redis.get(key);
    } catch (error) {
      logger.error('Error getting user token:', error);
      return null;
    }
  }

  // Обновление активности пользователя
  static async updateUserActivity(telegramId: string): Promise<void> {
    try {
      const user = await this.getUser(telegramId);
      if (user) {
        user.lastActivity = new Date().toISOString();
        user.updatedAt = new Date().toISOString();
        
        const key = `${USER_KEY_PREFIX}${telegramId}`;
        await redis.setex(key, USER_CACHE_TTL, JSON.stringify(user));
      }
    } catch (error) {
      logger.error('Error updating user activity:', error);
    }
  }

  // Обновление настроек пользователя
  static async updateUserPreferences(telegramId: string, preferences: Partial<BotUser['preferences']>): Promise<boolean> {
    try {
      const user = await this.getUser(telegramId);
      if (!user) return false;

      const updatedUser = {
        ...user,
        preferences: { ...user.preferences, ...preferences },
        updatedAt: new Date().toISOString()
      };

      const key = `${USER_KEY_PREFIX}${telegramId}`;
      await redis.setex(key, USER_CACHE_TTL, JSON.stringify(updatedUser));
      
      return true;
    } catch (error) {
      logger.error('Error updating user preferences:', error);
      return false;
    }
  }

  // Получение всех пользователей (для админов)
  static async getAllUsers(): Promise<BotUser[]> {
    try {
      const keys = await redis.keys(`${USER_KEY_PREFIX}*`);
      const users: BotUser[] = [];
      
      for (const key of keys) {
        const userData = await redis.get(key);
        if (userData) {
          users.push(JSON.parse(userData));
        }
      }
      
      return users.sort((a, b) => new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime());
    } catch (error) {
      logger.error('Error getting all users:', error);
      return [];
    }
  }

  // Удаление пользователя
  static async deleteUser(telegramId: string): Promise<boolean> {
    try {
      const userKey = `${USER_KEY_PREFIX}${telegramId}`;
      const tokenKey = `${USER_TOKEN_PREFIX}${telegramId}`;
      const sessionKey = `${USER_SESSION_PREFIX}${telegramId}`;
      
      await redis.del(userKey);
      await redis.del(tokenKey);
      await redis.del(sessionKey);
      
      logger.info(`User ${telegramId} deleted`);
      return true;
    } catch (error) {
      logger.error('Error deleting user:', error);
      return false;
    }
  }

  // Проверка аутентификации пользователя
  static async isUserAuthenticated(telegramId: string): Promise<boolean> {
    try {
      const user = await this.getUser(telegramId);
      return user?.isAuthenticated || false;
    } catch (error) {
      logger.error('Error checking user authentication:', error);
      return false;
    }
  }

  // Получение статистики пользователей
  static async getUserStats(): Promise<{
    total: number;
    authenticated: number;
    activeToday: number;
    activeWeek: number;
  }> {
    try {
      const users = await this.getAllUsers();
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      const stats = {
        total: users.length,
        authenticated: users.filter(u => u.isAuthenticated).length,
        activeToday: users.filter(u => new Date(u.lastActivity) >= today).length,
        activeWeek: users.filter(u => new Date(u.lastActivity) >= weekAgo).length
      };
      
      return stats;
    } catch (error) {
      logger.error('Error getting user stats:', error);
      return { total: 0, authenticated: 0, activeToday: 0, activeWeek: 0 };
    }
  }

  // Очистка неактивных пользователей
  static async cleanupInactiveUsers(daysInactive: number = 30): Promise<number> {
    try {
      const users = await this.getAllUsers();
      const cutoffDate = new Date(Date.now() - daysInactive * 24 * 60 * 60 * 1000);
      let deletedCount = 0;
      
      for (const user of users) {
        if (new Date(user.lastActivity) < cutoffDate && !user.isAuthenticated) {
          await this.deleteUser(user.telegramId);
          deletedCount++;
        }
      }
      
      logger.info(`Cleaned up ${deletedCount} inactive users`);
      return deletedCount;
    } catch (error) {
      logger.error('Error cleaning up inactive users:', error);
      return 0;
    }
  }

  // Создание сессии для пользователя
  static async createSession(telegramId: string, sessionData: any): Promise<string> {
    try {
      const sessionId = `${telegramId}_${Date.now()}`;
      const key = `${USER_SESSION_PREFIX}${telegramId}`;
      
      await redis.setex(key, SESSION_CACHE_TTL, JSON.stringify({
        sessionId,
        data: sessionData,
        createdAt: new Date().toISOString()
      }));
      
      return sessionId;
    } catch (error) {
      logger.error('Error creating session:', error);
      throw error;
    }
  }

  // Получение сессии пользователя
  static async getSession(telegramId: string): Promise<any | null> {
    try {
      const key = `${USER_SESSION_PREFIX}${telegramId}`;
      const sessionData = await redis.get(key);
      
      return sessionData ? JSON.parse(sessionData) : null;
    } catch (error) {
      logger.error('Error getting session:', error);
      return null;
    }
  }

  // Удаление сессии пользователя
  static async deleteSession(telegramId: string): Promise<void> {
    try {
      const key = `${USER_SESSION_PREFIX}${telegramId}`;
      await redis.del(key);
    } catch (error) {
      logger.error('Error deleting session:', error);
    }
  }
}

// Экспорт
export default UserService; 