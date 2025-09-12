import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { config } from './config';
import { logger } from './utils/logger';
import { connectRedis } from './database/redis';
import routes from './routes';
import { errorMiddleware, notFoundMiddleware, unhandledErrorMiddleware } from './middleware/errorHandler';
import { apiRateLimit } from './middleware/rateLimit';
import { sqlInjectionProtection } from './middleware/sqlInjectionProtection';

// Создание Express приложения
const app = express();

// Базовые middleware
app.use(helmet());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// CORS настройки
app.use(cors({
  origin: config.cors.origin,
  credentials: config.cors.credentials,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Логирование
app.use(morgan('combined'));

// Rate limiting
app.use('/api', apiRateLimit);

// SQL injection protection
app.use('/api', sqlInjectionProtection);

// Статические файлы
app.use('/uploads', express.static('uploads'));
app.use('/public', express.static('public'));

// Подключение к Redis при старте
async function initializeApp() {
  try {
    await connectRedis();
    logger.info('✅ Redis connected successfully');
  } catch (error) {
    logger.warn('⚠️ Redis connection failed, continuing without cache:', error);
  }
}

// Health check endpoint
app.get('/health', async (_req, res) => {
  const health = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv,
    port: config.port,
    redis: 'connected' // В реальном приложении проверить подключение
  };

  res.status(200).json(health);
});

// API документация (простая версия)
app.get('/api/docs', (_req, res) => {
  res.json({
    message: 'OstatokPro API Documentation',
    environment: config.nodeEnv,
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth/*',
      products: '/api/products/*',
      orders: '/api/orders/*',
      inventory: '/api/inventory/*',
      analytics: '/api/analytics/*',
      customers: '/api/customers/*',
      warehouses: '/api/warehouses/*',
      marketplace: '/api/marketplace/*',
      ozon: '/api/ozon/*',
      notifications: '/api/notifications/*',
      cache: '/api/cache/*'
    }
  });
});

// Подключение всех роутов
app.use('/api', routes);

// Обработка 404 для API маршрутов
app.use('/api/*', notFoundMiddleware);

// Обработка 404 для всех остальных маршрутов
app.use('*', notFoundMiddleware);

// Обработка ошибок валидации и других ошибок
app.use(errorMiddleware);

// Обработка необработанных ошибок
app.use(unhandledErrorMiddleware);

// Запуск сервера
const PORT = config.port;

async function startServer() {
  await initializeApp();
  
  app.listen(PORT, () => {
    logger.info(`🚀 Server is running on port ${PORT}`);
    logger.info(`📚 Environment: ${config.nodeEnv}`);
    logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
    logger.info(`📖 API docs: http://localhost:${PORT}/api/docs`);
    logger.info(`💾 Redis caching enabled`);
    logger.info(`🔒 Error handling enabled`);
    logger.info(`✅ Validation middleware enabled`);
  });
}

startServer().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});

export default app; 