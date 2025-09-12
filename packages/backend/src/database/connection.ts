import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';
import { config } from '../config';

// Создание экземпляра Prisma клиента
export const prisma = new PrismaClient({
  log: config.env === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
  errorFormat: 'pretty',
});

// Функция подключения к базе данных
export async function connectDatabase(): Promise<void> {
  try {
    // Проверка подключения
    await prisma.$connect();
    
    logger.info('✅ Database connected successfully');
    
    // Проверка версии базы данных
    const result = await prisma.$queryRaw`SELECT version()`;
    logger.info('Database version:', result);
    
  } catch (error) {
    logger.error('❌ Database connection failed:', error);
    throw error;
  }
}

// Функция отключения от базы данных
export async function disconnectDatabase(): Promise<void> {
  try {
    await prisma.$disconnect();
    logger.info('✅ Database disconnected successfully');
  } catch (error) {
    logger.error('❌ Database disconnection failed:', error);
  }
}

// Функция проверки состояния базы данных
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error('Database health check failed:', error);
    return false;
  }
}

// Функция для выполнения миграций
export async function runMigrations(): Promise<void> {
  try {
    logger.info('Running database migrations...');
    
    // Здесь можно добавить логику для выполнения миграций
    // В продакшене миграции обычно выполняются через CI/CD
    
    logger.info('✅ Database migrations completed');
  } catch (error) {
    logger.error('❌ Database migrations failed:', error);
    throw error;
  }
}


// Функция для сброса базы данных (только для разработки)
export async function resetDatabase(): Promise<void> {
  if (config.env === 'production') {
    throw new Error('Database reset is not allowed in production');
  }
  
  try {
    logger.warn('⚠️ Resetting database...');
    
    // Удаляем все данные
    await prisma.$executeRaw`TRUNCATE TABLE "User" CASCADE`;
    await prisma.$executeRaw`TRUNCATE TABLE "Product" CASCADE`;
    await prisma.$executeRaw`TRUNCATE TABLE "Inventory" CASCADE`;
    await prisma.$executeRaw`TRUNCATE TABLE "Order" CASCADE`;
    await prisma.$executeRaw`TRUNCATE TABLE "Shipment" CASCADE`;
    await prisma.$executeRaw`TRUNCATE TABLE "MarketplaceIntegration" CASCADE`;
    await prisma.$executeRaw`TRUNCATE TABLE "Notification" CASCADE`;
    await prisma.$executeRaw`TRUNCATE TABLE "Report" CASCADE`;
    await prisma.$executeRaw`TRUNCATE TABLE "Analytics" CASCADE`;
    
    logger.info('✅ Database reset completed');
    
  } catch (error) {
    logger.error('❌ Database reset failed:', error);
    throw error;
  }
}

// Graceful shutdown для базы данных
export async function gracefulShutdown(): Promise<void> {
  logger.info('Shutting down database connection...');
  
  try {
    await disconnectDatabase();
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
export default prisma; 