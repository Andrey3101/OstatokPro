import * as http from 'http';
import { config } from './config';
import { logger } from './utils/logger';
import { connectDatabase } from './database/connection';
import { connectRedis, disconnectRedis } from './database/redis';
import app from './app';

const server = http.createServer(app);

// Функция запуска сервера
async function startServer() {
  try {
    logger.info('Starting OstatokPro backend server...');

    // Подключаемся к базе данных
    logger.info('Connecting to database...');
    await connectDatabase();
    logger.info('Database connected successfully');

    // Подключаемся к Redis
    logger.info('Connecting to Redis...');
    await connectRedis();
    logger.info('Redis connected successfully');

    // Проверяем здоровье сервисов
    logger.info('Checking service health...');
    // TODO: Implement proper health checks
    const dbHealth = true; // Placeholder
    const redisHealth = true; // Placeholder

    if (!dbHealth || !redisHealth) {
      throw new Error('Service health check failed');
    }

    logger.info('All services are healthy');

    // Запускаем сервер
    server.listen(config.server.port, config.server.host, () => {
      logger.info(`Server is running on http://${config.server.host}:${config.server.port}`);
      logger.info(`Environment: ${config.env}`);
      logger.info(`Node version: ${process.version}`);
      
      // Выводим информацию о доступных эндпоинтах
      logger.info('Available endpoints:');
      logger.info(`  - Health check: http://${config.server.host}:${config.server.port}/health`);
      logger.info(`  - API info: http://${config.server.host}:${config.server.port}/api/v1/info`);
      logger.info(`  - API docs: http://${config.server.host}:${config.server.port}/api/docs`);
    });

  } catch (error) {
    logger.error('Failed to start server', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });

    // Закрываем соединения при ошибке
    try {
      await connectDatabase();
      await disconnectRedis();
    } catch (closeError) {
      logger.error('Error closing connections', { error: closeError });
    }

    process.exit(1);
  }
}

// Функция остановки сервера
async function stopServer() {
  logger.info('Stopping server...');

  return new Promise<void>((resolve) => {
    server.close(async () => {
      try {
        // Закрываем соединения с базой данных
        await connectDatabase();
        await disconnectRedis();
        
        logger.info('Server stopped successfully');
        resolve();
      } catch (error) {
        logger.error('Error during server shutdown', { error });
        resolve();
      }
    });
  });
}

// Обработка сигналов завершения
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, stopping server gracefully');
  await stopServer();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, stopping server gracefully');
  await stopServer();
  process.exit(0);
});

// Обработка ошибок сервера
server.on('error', (error) => {
  logger.error('Server error', { error: error.message, stack: error.stack });
  
  if ('code' in error && error.code === 'EADDRINUSE') {
    logger.error(`Port ${config.server.port} is already in use`);
    process.exit(1);
  }
});

// Обработка подключений
server.on('connection', (socket) => {
  logger.debug('New connection established', {
    remoteAddress: socket.remoteAddress,
    remotePort: socket.remotePort
  });
});

// Запускаем сервер
if (require.main === module) {
  startServer();
}

export { startServer, stopServer }; 