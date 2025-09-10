import Redis from 'ioredis';
import { logger } from '../utils/logger';
import { config } from '../config';

// Создание экземпляра Redis клиента
export const redis = new Redis({
  host: config.redis.host,
  port: config.redis.port,
  ...(config.redis.password && { password: config.redis.password }),
  db: config.redis.db,
  
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  keepAlive: 30000,
  connectTimeout: 10000,
  commandTimeout: 5000,
  
  enableOfflineQueue: false,
  
});

// Функция подключения к Redis
export async function connectRedis(): Promise<void> {
  try {
    // Проверка подключения
    await redis.ping();
    
    logger.info('✅ Redis connected successfully');
    
    // Установка обработчиков событий
    redis.on('connect', () => {
      logger.info('Redis client connected');
    });
    
    redis.on('ready', () => {
      logger.info('Redis client ready');
    });
    
    redis.on('error', (error) => {
      logger.error('Redis client error:', error);
    });
    
    redis.on('close', () => {
      logger.warn('Redis client connection closed');
    });
    
    redis.on('reconnecting', () => {
      logger.info('Redis client reconnecting...');
    });
    
    redis.on('end', () => {
      logger.warn('Redis client connection ended');
    });
    
  } catch (error) {
    logger.warn('⚠️ Redis connection failed, continuing without cache:', error);
    // Don't throw error, just log warning and continue
  }
}

// Функция отключения от Redis
export async function disconnectRedis(): Promise<void> {
  try {
    await redis.quit();
    logger.info('✅ Redis disconnected successfully');
  } catch (error) {
    logger.error('❌ Redis disconnection failed:', error);
  }
}

// Функция проверки состояния Redis
export async function checkRedisHealth(): Promise<boolean> {
  try {
    await redis.ping();
    return true;
  } catch (error) {
    logger.error('Redis health check failed:', error);
    return false;
  }
}

// Функция для получения значения из кэша
export async function getCache<T>(key: string): Promise<T | null> {
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    logger.error('Error getting cache:', error);
    return null;
  }
}

// Функция для установки значения в кэш
export async function setCache<T>(key: string, value: T, ttl?: number): Promise<void> {
  try {
    const serializedValue = JSON.stringify(value);
    
    if (ttl) {
      await redis.setex(key, ttl, serializedValue);
    } else {
      await redis.set(key, serializedValue);
    }
  } catch (error) {
    logger.error('Error setting cache:', error);
  }
}

// Функция для удаления значения из кэша
export async function deleteCache(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (error) {
    logger.error('Error deleting cache:', error);
  }
}

// Функция для инвалидации кэша по паттерну
export async function invalidateCachePattern(patterns: string[]): Promise<void> {
  try {
    for (const pattern of patterns) {
      const keys = await redis.keys(`cache:*${pattern}*`);
      if (keys.length > 0) {
        await redis.del(...keys);
        logger.debug('Cache invalidated by pattern', { pattern, keysCount: keys.length });
      }
    }
  } catch (error) {
    logger.error('Error invalidating cache pattern:', error);
  }
}

// Функция для очистки всего кэша
export async function clearCache(): Promise<void> {
  try {
    await redis.flushdb();
    logger.info('Cache cleared successfully');
  } catch (error) {
    logger.error('Error clearing cache:', error);
  }
}

// Функция для получения статистики кэша
export async function getCacheStats(): Promise<any> {
  try {
    const info = await redis.info();
    const keyspace = await redis.info('keyspace');
    
    return {
      info: info.split('\r\n').reduce((acc: any, line: string) => {
        if (line.includes(':')) {
          const parts = line.split(':');
          if (parts.length >= 2) {
            const [key, value] = parts;
            if (key && value) {
              acc[key] = value;
            }
          } else if (parts[0]) {
            acc[parts[0]] = parts.slice(1).join(':');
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
          } else if (parts[0]) {
            acc[parts[0]] = parts.slice(1).join(':');
          }
        }
        return acc;
      }, {})
    };
  } catch (error) {
    logger.error('Error getting cache stats:', error);
    return null;
  }
}

// Функция для установки блокировки
export async function acquireLock(key: string, ttl: number = 60): Promise<boolean> {
  try {
    const result = await redis.set(key, '1', 'EX', ttl, 'NX');
    return result === 'OK';
  } catch (error) {
    logger.error('Error acquiring lock:', error);
    return false;
  }
}

// Функция для освобождения блокировки
export async function releaseLock(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (error) {
    logger.error('Error releasing lock:', error);
  }
}

// Функция для работы с очередями
export async function enqueue(queueName: string, data: any): Promise<void> {
  try {
    await redis.lpush(queueName, JSON.stringify(data));
  } catch (error) {
    logger.error('Error enqueuing data:', error);
  }
}

// Функция для получения элемента из очереди
export async function dequeue(queueName: string): Promise<any | null> {
  try {
    const data = await redis.rpop(queueName);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    logger.error('Error dequeuing data:', error);
    return null;
  }
}

// Функция для получения размера очереди
export async function getQueueSize(queueName: string): Promise<number> {
  try {
    return await redis.llen(queueName);
  } catch (error) {
    logger.error('Error getting queue size:', error);
    return 0;
  }
}

// Функция для работы с счетчиками
export async function incrementCounter(key: string, value: number = 1): Promise<number> {
  try {
    return await redis.incrby(key, value);
  } catch (error) {
    logger.error('Error incrementing counter:', error);
    return 0;
  }
}

// Функция для получения значения счетчика
export async function getCounter(key: string): Promise<number> {
  try {
    const value = await redis.get(key);
    return value ? parseInt(value) : 0;
  } catch (error) {
    logger.error('Error getting counter:', error);
    return 0;
  }
}

// Функция для сброса счетчика
export async function resetCounter(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (error) {
    logger.error('Error resetting counter:', error);
  }
}

// Graceful shutdown для Redis
export async function gracefulShutdown(): Promise<void> {
  logger.info('Shutting down Redis connection...');
  
  try {
    await disconnectRedis();
    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
}

// Обработка сигналов завершения
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

// Экспорт для использования в других модулях
export default redis; 
