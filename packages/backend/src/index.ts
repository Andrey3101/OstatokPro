import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { config } from './config';
import { logger } from './utils/logger';
import { connectDatabase, disconnectDatabase, checkDatabaseHealth } from './database/connection';
import { connectRedis, disconnectRedis, checkRedisHealth } from './database/redis';
import routes from './routes';
import { errorMiddleware, notFoundMiddleware } from './middleware/errorHandler';
import { apiRateLimit } from './middleware/rateLimit';
import { startScheduler, stopScheduler } from './services/scheduler';

export const app = express();

// За обратными прокси — корректный IP клиента для rate limit, логов и проверки IP ЮKassa
app.set('trust proxy', config.trustProxy);
app.disable('x-powered-by');

app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: config.cors.origins,
    credentials: config.cors.credentials,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  }),
);
app.use(morgan(config.isProduction ? 'combined' : 'dev'));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

app.get('/health', async (_req, res) => {
  const [db, redis] = await Promise.all([checkDatabaseHealth(), checkRedisHealth()]);
  res.status(db ? 200 : 503).json({
    status: db ? 'OK' : 'DEGRADED',
    database: db ? 'up' : 'down',
    redis: redis ? 'up' : 'down',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiRateLimit, routes);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

async function start(): Promise<void> {
  await connectDatabase();
  try {
    await connectRedis();
  } catch (error) {
    logger.warn('Redis недоступен, работаем без кэша', { error: (error as Error).message });
  }

  const server = app.listen(config.port, config.host, () => {
    logger.info(`🚀 OstatokPro API: http://${config.host}:${config.port} (${config.nodeEnv})`);
  });

  startScheduler();

  const shutdown = async (signal: string) => {
    logger.info(`${signal}: завершение работы...`);
    stopScheduler();
    server.close();
    await Promise.allSettled([disconnectDatabase(), disconnectRedis()]);
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
}

if (require.main === module) {
  start().catch((error) => {
    logger.error('Не удалось запустить сервер', { error: (error as Error).message });
    process.exit(1);
  });
}

export default app;
