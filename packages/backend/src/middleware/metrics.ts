import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// Интерфейс для метрик
interface Metrics {
  requestCount: number;
  responseTime: number[];
  errorCount: number;
  cacheHitRate: number;
  cacheMissRate: number;
  activeConnections: number;
  memoryUsage: number;
  cpuUsage: number;
}

// In-memory storage для метрик
const metrics: Metrics = {
  requestCount: 0,
  responseTime: [],
  errorCount: 0,
  cacheHitRate: 0,
  cacheMissRate: 0,
  activeConnections: 0,
  memoryUsage: 0,
  cpuUsage: 0
};

// Функция для обновления метрик
function updateMetrics(type: keyof Metrics, value: number): void {
  switch (type) {
    case 'requestCount':
      metrics.requestCount += value;
      break;
    case 'responseTime':
      metrics.responseTime.push(value);
      // Ограничиваем массив до последних 1000 значений
      if (metrics.responseTime.length > 1000) {
        metrics.responseTime = metrics.responseTime.slice(-1000);
      }
      break;
    case 'errorCount':
      metrics.errorCount += value;
      break;
    case 'cacheHitRate':
      metrics.cacheHitRate = value;
      break;
    case 'cacheMissRate':
      metrics.cacheMissRate = value;
      break;
    case 'activeConnections':
      metrics.activeConnections = value;
      break;
    case 'memoryUsage':
      metrics.memoryUsage = value;
      break;
    case 'cpuUsage':
      metrics.cpuUsage = value;
      break;
  }
}

// Функция для получения статистики
function getMetricsStats() {
  const avgResponseTime = metrics.responseTime.length > 0 
    ? metrics.responseTime.reduce((a, b) => a + b, 0) / metrics.responseTime.length 
    : 0;

  const p95ResponseTime = metrics.responseTime.length > 0
    ? metrics.responseTime.sort((a, b) => a - b)[Math.floor(metrics.responseTime.length * 0.95)] || 0
    : 0;

  const p99ResponseTime = metrics.responseTime.length > 0
    ? metrics.responseTime.sort((a, b) => a - b)[Math.floor(metrics.responseTime.length * 0.99)] || 0
    : 0;

  return {
    ...metrics,
    avgResponseTime: Math.round(avgResponseTime * 100) / 100,
    p95ResponseTime: Math.round(p95ResponseTime * 100) / 100,
    p99ResponseTime: Math.round(p99ResponseTime * 100) / 100,
    errorRate: metrics.requestCount > 0 ? (metrics.errorCount / metrics.requestCount) * 100 : 0,
    cacheHitRate: Math.round(metrics.cacheHitRate * 100) / 100,
    cacheMissRate: Math.round(metrics.cacheMissRate * 100) / 100
  };
}

// Middleware для отслеживания метрик запросов
export const requestMetrics = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();
  
  // Увеличиваем счетчик запросов
  updateMetrics('requestCount', 1);

  // Перехватываем ответ для логирования метрик
  const originalSend = res.send;
  res.send = function(data: any) {
    const duration = Date.now() - startTime;
    
    // Записываем время ответа
    updateMetrics('responseTime', duration);

    // Если ошибка, увеличиваем счетчик ошибок
    if (res.statusCode >= 400) {
      updateMetrics('errorCount', 1);
    }

    // Логируем медленные запросы (>1 секунды)
    if (duration > 1000) {
      logger.warn('Slow request detected', {
        endpoint: req.path,
        method: req.method,
        duration,
        statusCode: res.statusCode,
        ip: req.ip || 'unknown'
      });
    }

    return originalSend.call(this, data);
  };

  next();
};

// Middleware для отслеживания метрик кэша
export const cacheMetrics = {
  // Успешное попадание в кэш
  logCacheHit: (key: string, source: 'redis' | 'memory') => {
    const hitRate = source === 'redis' ? 0.8 : 0.2; // Приоритет Redis
    updateMetrics('cacheHitRate', hitRate);
    
    logger.debug('Cache hit', { key, source });
  },

  // Промах кэша
  logCacheMiss: (key: string) => {
    updateMetrics('cacheMissRate', 1);
    
    logger.debug('Cache miss', { key });
  },

  // Установка в кэш
  logCacheSet: (key: string, source: 'redis' | 'memory') => {
    logger.debug('Cache set', { key, source });
  }
};

// Middleware для отслеживания активных соединений
export const connectionMetrics = {
  // Новое соединение
  logNewConnection: () => {
    updateMetrics('activeConnections', 1);
  },

  // Закрытие соединения
  logConnectionClosed: () => {
    updateMetrics('activeConnections', -1);
  }
};

// Функция для обновления системных метрик
export const updateSystemMetrics = (): void => {
  try {
    // Получаем использование памяти
    const memUsage = process.memoryUsage();
    const memoryUsagePercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;
    updateMetrics('memoryUsage', Math.round(memoryUsagePercent * 100) / 100);

    // CPU usage (приблизительно)
    const startUsage = process.cpuUsage();
    setTimeout(() => {
      const endUsage = process.cpuUsage(startUsage);
      const cpuUsagePercent = (endUsage.user + endUsage.system) / 1000000; // в секундах
      updateMetrics('cpuUsage', Math.round(cpuUsagePercent * 100) / 100);
    }, 100);

  } catch (error) {
    logger.error('Error updating system metrics', { error: error instanceof Error ? error.message : 'Unknown error' });
  }
};

// Обновляем системные метрики каждые 30 секунд
setInterval(updateSystemMetrics, 30000);

// Middleware для endpoint с метриками
export const metricsEndpoint = (_req: Request, res: Response): void => {
  // TODO: Implement metrics collection
  res.status(200).json({
    success: true,
    data: { metrics: {} }
  });
};

// Функция для логирования метрик
export const logMetrics = (): void => {
  const stats = getMetricsStats();
  
  logger.info('SYSTEM_METRICS', {
    requestCount: stats.requestCount,
    avgResponseTime: stats.avgResponseTime,
    errorRate: stats.errorRate,
    cacheHitRate: stats.cacheHitRate,
    activeConnections: stats.activeConnections,
    memoryUsage: stats.memoryUsage,
    cpuUsage: stats.cpuUsage
  });
};

// Логируем метрики каждые 5 минут
setInterval(logMetrics, 5 * 60 * 1000);

// Экспорт всех функций
export const metricsMiddleware = {
  requestMetrics,
  cacheMetrics,
  connectionMetrics,
  updateSystemMetrics,
  metricsEndpoint,
  getMetricsStats,
  logMetrics
}; 