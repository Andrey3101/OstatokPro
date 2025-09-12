import { redis, getCache as redisGetCache, setCache as redisSetCache, deleteCache as redisDeleteCache, invalidateCachePattern as redisInvalidatePattern } from '../database/redis';
import { logger } from './logger';

// Константы для TTL (в секундах)
export const CACHE_TTL = {
  USER_PROFILE: 5 * 60, // 5 минут
  COMPANY_INFO: 10 * 60, // 10 минут
  PRODUCTS_LIST: 5 * 60, // 5 минут
  PRODUCT_DETAIL: 10 * 60, // 10 минут
  INVENTORY_LIST: 3 * 60, // 3 минуты
  INVENTORY_STATS: 5 * 60, // 5 минут
  SCAN_SESSIONS: 2 * 60, // 2 минуты
  SCAN_SESSION_DETAIL: 5 * 60, // 5 минут
  MARKETPLACE_INTEGRATIONS: 15 * 60, // 15 минут
  WAREHOUSE_LIST: 20 * 60, // 20 минут
  ANALYTICS: 10 * 60, // 10 минут
  ORDERS_LIST: 3 * 60, // 3 минуты
  CUSTOMERS_LIST: 10 * 60, // 10 минут
} as const;

// Типы для кеша
export type CacheKey = string;
export type CacheValue = any;
export type CacheTTL = number;

// Интерфейс для опций кеширования
export interface CacheOptions {
  ttl?: CacheTTL;
  prefix?: string;
  skipCache?: boolean;
  invalidatePatterns?: string[];
}

// Интерфейс для результата кеширования
export interface CacheResult<T> {
  data: T;
  fromCache: boolean;
  cacheKey: string;
}

// Унифицированная система кеширования
export class CacheService {
  private static instance: CacheService;
  private isRedisAvailable: boolean = true;

  private constructor() {
    this.checkRedisConnection();
  }

  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  // Проверка доступности Redis
  private async checkRedisConnection(): Promise<void> {
    try {
      await redis.ping();
      this.isRedisAvailable = true;
      logger.info('✅ Cache service: Redis is available');
    } catch (error) {
      this.isRedisAvailable = false;
      logger.warn('⚠️ Cache service: Redis is not available, caching disabled');
    }
  }

  // Генерация ключа кеша
  private generateCacheKey(prefix: string, ...parts: (string | number | undefined)[]): string {
    const validParts = parts.filter(part => part !== undefined && part !== null);
    return `cache:${prefix}:${validParts.join(':')}`;
  }

  // Получение данных из кеша
  public async get<T>(key: string, options: CacheOptions = {}): Promise<T | null> {
    if (!this.isRedisAvailable || options.skipCache) {
      return null;
    }

    try {
      const cacheKey = options.prefix ? this.generateCacheKey(options.prefix, key) : key;
      const data = await redisGetCache<T>(cacheKey);
      
      if (data) {
        logger.debug('Cache hit', { key: cacheKey });
        return data;
      }
      
      logger.debug('Cache miss', { key: cacheKey });
      return null;
    } catch (error) {
      logger.error('Error getting from cache:', error);
      return null;
    }
  }

  // Сохранение данных в кеш
  public async set<T>(key: string, value: T, options: CacheOptions = {}): Promise<void> {
    if (!this.isRedisAvailable || options.skipCache) {
      return;
    }

    try {
      const cacheKey = options.prefix ? this.generateCacheKey(options.prefix, key) : key;
      const ttl = options.ttl || CACHE_TTL.PRODUCTS_LIST;
      
      await redisSetCache(cacheKey, value, ttl);
      logger.debug('Cache set', { key: cacheKey, ttl });
    } catch (error) {
      logger.error('Error setting cache:', error);
    }
  }

  // Удаление из кеша
  public async delete(key: string, options: CacheOptions = {}): Promise<void> {
    if (!this.isRedisAvailable) {
      return;
    }

    try {
      const cacheKey = options.prefix ? this.generateCacheKey(options.prefix, key) : key;
      await redisDeleteCache(cacheKey);
      logger.debug('Cache deleted', { key: cacheKey });
    } catch (error) {
      logger.error('Error deleting cache:', error);
    }
  }

  // Инвалидация по паттерну
  public async invalidatePattern(patterns: string[]): Promise<void> {
    if (!this.isRedisAvailable) {
      return;
    }

    try {
      await redisInvalidatePattern(patterns);
      logger.debug('Cache invalidated by patterns', { patterns });
    } catch (error) {
      logger.error('Error invalidating cache patterns:', error);
    }
  }

  // Получение или создание с кешированием
  public async getOrSet<T>(
    key: string,
    fetchFunction: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<CacheResult<T>> {
    const cacheKey = options.prefix ? this.generateCacheKey(options.prefix, key) : key;
    
    // Пытаемся получить из кеша
    const cachedData = await this.get<T>(key, options);
    if (cachedData !== null) {
      return {
        data: cachedData,
        fromCache: true,
        cacheKey
      };
    }

    // Если нет в кеше - получаем данные
    try {
      const data = await fetchFunction();
      
      // Сохраняем в кеш
      await this.set(key, data, options);
      
      return {
        data,
        fromCache: false,
        cacheKey
      };
    } catch (error) {
      logger.error('Error in getOrSet:', error);
      throw error;
    }
  }

  // Инвалидация кеша для пользователя/компании
  public async invalidateUserCache(userId: string, companyId: string): Promise<void> {
    const patterns = [
      `user_profile:${userId}`,
      `user_integrations:${userId}`,
      `products:${companyId}:*`,
      `inventory:${companyId}:*`,
      `scan_sessions:${companyId}:*`,
      `orders:${companyId}:*`,
      `customers:${companyId}:*`,
      `analytics:${companyId}:*`
    ];

    await this.invalidatePattern(patterns);
    logger.info('User cache invalidated', { userId, companyId });
  }

  // Инвалидация кеша продукта
  public async invalidateProductCache(productId: string, companyId: string): Promise<void> {
    const patterns = [
      `product_detail:${productId}`,
      `products:${companyId}:*`,
      `inventory:${companyId}:*`,
      `analytics:${companyId}:*`
    ];

    await this.invalidatePattern(patterns);
    logger.info('Product cache invalidated', { productId, companyId });
  }

  // Инвалидация кеша инвентаря
  public async invalidateInventoryCache(companyId: string, productId?: string): Promise<void> {
    const patterns = [
      `inventory:${companyId}:*`,
      `inventory_stats:${companyId}`,
      `analytics:${companyId}:*`
    ];

    if (productId) {
      patterns.push(`product_detail:${productId}`);
    }

    await this.invalidatePattern(patterns);
    logger.info('Inventory cache invalidated', { companyId, productId });
  }

  // Инвалидация кеша сессий сканирования
  public async invalidateScanCache(companyId: string, sessionId?: string): Promise<void> {
    const patterns = [
      `scan_sessions:${companyId}:*`,
      `scan_session_detail:*`
    ];

    if (sessionId) {
      patterns.push(`scan_session_detail:${sessionId}`);
    }

    await this.invalidatePattern(patterns);
    logger.info('Scan cache invalidated', { companyId, sessionId });
  }

  // Получение статистики кеша
  public async getStats(): Promise<any> {
    if (!this.isRedisAvailable) {
      return { available: false };
    }

    try {
      const info = await redis.info();
      const keyspace = await redis.info('keyspace');
      
      return {
        available: true,
        info: info.split('\r\n').reduce((acc: any, line: string) => {
          if (line.includes(':')) {
            const parts = line.split(':');
            if (parts.length >= 2) {
              const [key, value] = parts;
              if (key && value) {
                acc[key] = value;
              }
            }
          }
          return acc;
        }, {}),
        keyspace: keyspace.split('\r\n').reduce((acc: any, line: string) => {
          if (line.includes(':')) {
            const parts = line.split(':');
            if (parts.length >= 2) {
              const [key, value] = parts;
              if (key && value) {
                acc[key] = value;
              }
            }
          }
          return acc;
        }, {})
      };
    } catch (error) {
      logger.error('Error getting cache stats:', error);
      return { available: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Проверка доступности кеша
  public isAvailable(): boolean {
    return this.isRedisAvailable;
  }
}

// Экспорт singleton instance
export const cacheService = CacheService.getInstance();

// Удобные функции для быстрого доступа
export const cache = {
  get: <T>(key: string, options?: CacheOptions) => cacheService.get<T>(key, options),
  set: <T>(key: string, value: T, options?: CacheOptions) => cacheService.set(key, value, options),
  delete: (key: string, options?: CacheOptions) => cacheService.delete(key, options),
  getOrSet: <T>(key: string, fetchFunction: () => Promise<T>, options?: CacheOptions) => 
    cacheService.getOrSet(key, fetchFunction, options),
  invalidatePattern: (patterns: string[]) => cacheService.invalidatePattern(patterns),
  invalidateUserCache: (userId: string, companyId: string) => 
    cacheService.invalidateUserCache(userId, companyId),
  invalidateProductCache: (productId: string, companyId: string) => 
    cacheService.invalidateProductCache(productId, companyId),
  invalidateInventoryCache: (companyId: string, productId?: string) => 
    cacheService.invalidateInventoryCache(companyId, productId),
  invalidateScanCache: (companyId: string, sessionId?: string) => 
    cacheService.invalidateScanCache(companyId, sessionId),
  getStats: () => cacheService.getStats(),
  isAvailable: () => cacheService.isAvailable()
};

export default cache;
