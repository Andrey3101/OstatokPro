import * as http from 'http';
import { config } from './config';
import { logger } from './utils/logger';
import { connectDatabase } from './database/connection';
import { connectRedis } from './database/redis';
import app from './app';

const server = http.createServer(app);

async function startServer() {
  try {
    logger.info('Starting OstatokPro backend server...');
    await connectDatabase();
    await connectRedis();
    
    server.listen(config.server.port, config.server.host, () => {
      logger.info(`Server is running on http://${config.server.host}:${config.server.port}`);
      
      // Запускаем мониторинг остатков
      (async () => {
        const { InventoryMonitoringService } = await import('./services/inventoryMonitoringService');
        InventoryMonitoringService.startInventoryMonitoring();
        logger.info('Inventory monitoring started');
      })();
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  await stopServer();
  process.exit(0);
});

async function stopServer() {
  server.close();
}

if (require.main === module) {
  startServer();
}

export { startServer, stopServer }; 