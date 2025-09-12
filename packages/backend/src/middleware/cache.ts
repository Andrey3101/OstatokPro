import { Request, Response, NextFunction } from 'express';
import { cache, CACHE_TTL } from '../utils/cache';
import { logger } from '../utils/logger';

// Расширенный интерфейс для опций кеширования
interface CacheMiddlewareOptions {
  ttl?: number;
  prefix?: string;
  keyGenerator?: (req: Request) => string;
  skipCache?: (req: Request) => boolean;
  invalidateOnMethods?: string[];
  responseTransformer?: (data: any) => any;
}

// Базовый middleware для кеширования
export const createCacheMiddleware = (options: CacheMiddlewareOptions = {}) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Проверяем, нужно ли пропустить кеширование
    if (options.skipCache && options.skipCache(req)) {
      return next();
    }

    // Проверяем доступность кеша
    if (!cache.isAvailable()) {
      return next();
    }

    // Генерируем ключ кеша
    const cacheKey = options.keyGenerator 
      ? options.keyGenerator(req)
      : generateDefaultCacheKey(req);

    // Проверяем кеш только для GET запросов
    if (req.method === 'GET') {
      try {
        const cachedData = await cache.get(cacheKey, { ttl: options.ttl });
        if (cachedData) {
          logger.debug('Cache hit in middleware', { 
            key: cacheKey, 
            method: req.method, 
            url: req.url 
          });
          
          const responseData = options.responseTransformer 
            ? options.responseTransformer(cachedData)
            : cachedData;
            
          return res.json(responseData);
        }
      } catch (error) {
        logger.error('Error getting cache in middleware:', error);
      }
    }

    // Перехватываем ответ для сохранения в кеш
    const originalSend = res.send;
    res.send = function(data) {
      // Сохраняем в кеш только для успешных GET запросов
      if (req.method === 'GET' && res.statusCode === 200) {
        try {
          const dataToCache = options.responseTransformer 
            ? options.responseTransformer(JSON.parse(data))
            : JSON.parse(data);
            
          cache.set(cacheKey, dataToCache, { ttl: options.ttl }).catch(error => {
            logger.error('Error setting cache in middleware:', error);
          });
          
          logger.debug('Cache set in middleware', { 
            key: cacheKey, 
            method: req.method, 
            url: req.url 
          });
        } catch (error) {
          logger.error('Error parsing response for cache:', error);
        }
      }
      
      return originalSend.call(this, data);
    };

    next();
  };
};

// Генерация ключа кеша по умолчанию
function generateDefaultCacheKey(req: Request): string {
  const userId = req.user?.userId || 'anonymous';
  const companyId = req.user?.companyId || 'no-company';
  const queryString = req.url.split('?')[1] || '';
  
  return `${req.method}:${req.path}:${userId}:${companyId}:${queryString}`;
}

// Специализированные middleware для разных типов данных
export const cacheMiddleware = {
  // Кэш для продуктов
  productCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.PRODUCTS_LIST,
      prefix: 'products',
      keyGenerator: (req) => {
        const companyId = req.user?.companyId || 'no-company';
        const page = req.query['page'] || 1;
        const limit = req.query['limit'] || 10;
        const search = req.query['search'] || '';
        const sortBy = req.query['sortBy'] || '';
        const sortOrder = req.query['sortOrder'] || '';
        
        return `products:${companyId}:${page}:${limit}:${search}:${sortBy}:${sortOrder}`;
      },
      skipCache: (req) => {
        // Пропускаем кеш для администраторов или при наличии параметра skipCache
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  },

  // Кэш для инвентаря
  inventoryCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.INVENTORY_LIST,
      prefix: 'inventory',
      keyGenerator: (req) => {
        const companyId = req.user?.companyId || 'no-company';
        const page = req.query['page'] || 1;
        const limit = req.query['limit'] || 10;
        const search = req.query['search'] || '';
        
        return `inventory:${companyId}:${page}:${limit}:${search}`;
      },
      skipCache: (req) => {
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  },

  // Кэш для заказов
  orderCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.ORDERS_LIST,
      prefix: 'orders',
      keyGenerator: (req) => {
        const companyId = req.user?.companyId || 'no-company';
        const page = req.query['page'] || 1;
        const limit = req.query['limit'] || 10;
        const status = req.query['status'] || '';
        const sortBy = req.query['sortBy'] || '';
        const sortOrder = req.query['sortOrder'] || '';
        
        return `orders:${companyId}:${page}:${limit}:${status}:${sortBy}:${sortOrder}`;
      },
      skipCache: (req) => {
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  },

  // Кэш для аналитики
  analyticsCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.ANALYTICS,
      prefix: 'analytics',
      keyGenerator: (req) => {
        const companyId = req.user?.companyId || 'no-company';
        const period = req.query['period'] || 'week';
        const type = req.query['type'] || 'overview';
        
        return `analytics:${companyId}:${period}:${type}`;
      },
      skipCache: (req) => {
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  },

  // Кэш для сессий сканирования
  scanCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.SCAN_SESSIONS,
      prefix: 'scan_sessions',
      keyGenerator: (req) => {
        const companyId = req.user?.companyId || 'no-company';
        const page = req.query['page'] || 1;
        const limit = req.query['limit'] || 10;
        const status = req.query['status'] || '';
        
        return `scan_sessions:${companyId}:${page}:${limit}:${status}`;
      },
      skipCache: (req) => {
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  },

  // Кэш для клиентов
  customerCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.CUSTOMERS_LIST,
      prefix: 'customers',
      keyGenerator: (req) => {
        const companyId = req.user?.companyId || 'no-company';
        const page = req.query['page'] || 1;
        const limit = req.query['limit'] || 10;
        const search = req.query['search'] || '';
        
        return `customers:${companyId}:${page}:${limit}:${search}`;
      },
      skipCache: (req) => {
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  },

  // Кэш для профиля пользователя
  userProfileCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.USER_PROFILE,
      prefix: 'user_profile',
      keyGenerator: (req) => {
        const userId = req.user?.userId || 'anonymous';
        return `user_profile:${userId}`;
      },
      skipCache: (req) => {
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  },

  // Кэш для детальной информации о продукте
  productDetailCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.PRODUCT_DETAIL,
      prefix: 'product_detail',
      keyGenerator: (req) => {
        const productId = req.params['id'] || req.params['productId'];
        return `product_detail:${productId}`;
      },
      skipCache: (req) => {
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  },

  // Кэш для детальной информации о сессии сканирования
  scanSessionDetailCache: (options: CacheMiddlewareOptions = {}) => {
    return createCacheMiddleware({
      ttl: CACHE_TTL.SCAN_SESSION_DETAIL,
      prefix: 'scan_session_detail',
      keyGenerator: (req) => {
        const sessionId = req.params['id'] || req.params['sessionId'];
        return `scan_session_detail:${sessionId}`;
      },
      skipCache: (req) => {
        return req.user?.role === 'admin' || req.query['skipCache'] === 'true';
      },
      ...options
    });
  }
};

// Middleware для инвалидации кеша после изменений
export const cacheInvalidationMiddleware = (invalidationPatterns: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Перехватываем ответ для инвалидации кеша
    const originalSend = res.send;
    res.send = function(data) {
      // Инвалидируем кеш только для успешных операций изменения
      if (res.statusCode >= 200 && res.statusCode < 300 && 
          ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        
        cache.invalidatePattern(invalidationPatterns).catch(error => {
          logger.error('Error invalidating cache:', error);
        });
        
        logger.debug('Cache invalidated', { 
          patterns: invalidationPatterns, 
          method: req.method, 
          url: req.url 
        });
      }
      
      return originalSend.call(this, data);
    };

      next();
    };
};

// Удобные функции для инвалидации кеша
export const cacheInvalidation = {
  // Инвалидация кеша продуктов
  products: (req: Request) => {
    const companyId = req.user?.companyId || 'no-company';
    return [`products:${companyId}:*`, `product_detail:*`];
  },

  // Инвалидация кеша инвентаря
  inventory: (req: Request) => {
    const companyId = req.user?.companyId || 'no-company';
    return [`inventory:${companyId}:*`, `inventory_stats:${companyId}`];
  },

  // Инвалидация кеша заказов
  orders: (req: Request) => {
    const companyId = req.user?.companyId || 'no-company';
    return [`orders:${companyId}:*`];
  },

  // Инвалидация кеша сессий сканирования
  scanSessions: (req: Request) => {
    const companyId = req.user?.companyId || 'no-company';
    return [`scan_sessions:${companyId}:*`, `scan_session_detail:*`];
  },

  // Инвалидация кеша клиентов
  customers: (req: Request) => {
    const companyId = req.user?.companyId || 'no-company';
    return [`customers:${companyId}:*`];
  },

  // Инвалидация кеша аналитики
  analytics: (req: Request) => {
    const companyId = req.user?.companyId || 'no-company';
    return [`analytics:${companyId}:*`];
  },

  // Инвалидация кеша пользователя
  userProfile: (req: Request) => {
    const userId = req.user?.userId || 'anonymous';
    return [`user_profile:${userId}`];
  }
};

export default cacheMiddleware; 