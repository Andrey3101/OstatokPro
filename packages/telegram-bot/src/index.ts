import { startBot, stopBot } from './bot';
import { logger } from './utils/logger';

// Функция запуска приложения
async function main() {
  try {
    logger.info('Starting OstatokPro Telegram Bot...');
    
    // Запускаем бота
    await startBot();
    
    logger.info('OstatokPro Telegram Bot is running');
    
  } catch (error) {
    logger.error('Failed to start Telegram Bot', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    process.exit(1);
  }
}

// Обработка сигналов завершения
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await stopBot();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await stopBot();
  process.exit(0);
});

// Обработка необработанных ошибок
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { 
    error: error.message, 
    stack: error.stack 
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise });
  process.exit(1);
});

// Запускаем приложение
if (require.main === module) {
  main();
}

export { main }; 