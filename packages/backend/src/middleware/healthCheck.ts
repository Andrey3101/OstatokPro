import { Request, Response } from 'express';
import { redis } from '../database/redis';
import { prisma } from '../database/connection';
import { logger } from '../utils/logger';

// Интерфейс для health check статуса
interface HealthStatus {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  uptime: number;
  version: string;
  checks: {
    database: {
      status: 'healthy' | 'unhealthy';
      responseTime: number;
      error?: string;
    };
    redis: {
      status: 'healthy' | 'unhealthy';
      responseTime: number;
      error?: string;
    };
    memory: {
      status: 'healthy' | 'unhealthy';
      usage: number;
      limit: number;
    };
    disk: {
      status: 'healthy' | 'unhealthy';
      usage: number;
      limit: number;
    };
  };
}

// Функция для проверки базы данных
async function checkDatabase(): Promise<{ status: 'healthy' | 'unhealthy'; responseTime: number; error?: string }> {
  const startTime = Date.now();
  
  try {
    await prisma.$queryRaw`SELECT 1`;
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'healthy',
      responseTime
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.error('Database health check failed', { error: error instanceof Error ? error.message : 'Unknown error' });
    
    return {
      status: 'unhealthy',
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Функция для проверки Redis
async function checkRedis(): Promise<{ status: 'healthy' | 'unhealthy'; responseTime: number; error?: string }> {
  const startTime = Date.now();
  
  try {
    await redis.ping();
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'healthy',
      responseTime
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    logger.error('Redis health check failed', { error: error instanceof Error ? error.message : 'Unknown error' });
    
    return {
      status: 'unhealthy',
      responseTime,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Функция для проверки памяти
function checkMemory(): { status: 'healthy' | 'unhealthy'; usage: number; limit: number } {
  try {
    const memUsage = process.memoryUsage();
    const usagePercent = (memUsage.heapUsed / memUsage.heapTotal) * 100;
    const limit = 90; // 90% лимит использования памяти
    
    return {
      status: usagePercent < limit ? 'healthy' : 'unhealthy',
      usage: Math.round(usagePercent * 100) / 100,
      limit
    };
  } catch (error) {
    logger.error('Memory health check failed', { error: error instanceof Error ? error.message : 'Unknown error' });
    
    return {
      status: 'unhealthy',
      usage: 0,
      limit: 0
    };
  }
}

// Функция для проверки диска (упрощенная версия)
function checkDisk(): { status: 'healthy' | 'unhealthy'; usage: number; limit: number } {
  try {
    // В Node.js нет прямого доступа к информации о диске
    // Используем приблизительную оценку на основе доступной памяти
    const memUsage = process.memoryUsage();
    const usagePercent = (memUsage.rss / (1024 * 1024 * 1024)) * 100; // RSS в GB
    const limit = 80; // 80% лимит использования диска
    
    return {
      status: usagePercent < limit ? 'healthy' : 'unhealthy',
      usage: Math.round(usagePercent * 100) / 100,
      limit
    };
  } catch (error) {
    logger.error('Disk health check failed', { error: error instanceof Error ? error.message : 'Unknown error' });
    
    return {
      status: 'unhealthy',
      usage: 0,
      limit: 0
    };
  }
}

// Основная функция health check
async function performHealthCheck(): Promise<HealthStatus> {
  // Выполняем все проверки параллельно
  const [dbCheck, redisCheck, memoryCheck, diskCheck] = await Promise.all([
    checkDatabase(),
    checkRedis(),
    Promise.resolve(checkMemory()),
    Promise.resolve(checkDisk())
  ]);
  
  const checks = {
    database: dbCheck,
    redis: redisCheck,
    memory: memoryCheck,
    disk: diskCheck
  };
  
  // Определяем общий статус
  const allHealthy = Object.values(checks).every(check => check.status === 'healthy');
  const anyUnhealthy = Object.values(checks).some(check => check.status === 'unhealthy');
  
  let status: 'healthy' | 'unhealthy' | 'degraded';
  if (allHealthy) {
    status = 'healthy';
  } else if (anyUnhealthy) {
    status = 'unhealthy';
  } else {
    status = 'degraded';
  }
  
  return {
    status,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.version,
    checks
  };
}

// Middleware для health check endpoint
export const healthCheckEndpoint = async (_req: Request, res: Response): Promise<void> => {
  try {
    // TODO: Implement health check
    res.status(200).json({
      success: true,
      data: { status: 'healthy' }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: 'Health check failed' }
    });
  }
};

// Middleware для readiness check (готовность к работе)
export const readinessCheck = async (_req: Request, res: Response): Promise<void> => {
  try {
    // TODO: Implement readiness check
    res.status(200).json({
      success: true,
      data: { status: 'ready' }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: { message: 'Service not ready' }
    });
  }
};

// Middleware для liveness check (живость процесса)
export const livenessCheck = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    data: { status: 'alive' }
  });
};

// Функция для получения детального статуса
export const getDetailedHealthStatus = async (): Promise<HealthStatus> => {
  return await performHealthCheck();
};

// Экспорт всех функций
export const healthCheckMiddleware = {
  healthCheckEndpoint,
  readinessCheck,
  livenessCheck,
  getDetailedHealthStatus
}; 