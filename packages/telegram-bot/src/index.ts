import { createBot } from './bot';
import { logger } from './logger';

const bot = createBot();

bot.telegram
  .setMyCommands([
    { command: 'status', description: 'Сводка за 30 дней' },
    { command: 'today', description: 'Заказы за сегодня' },
    { command: 'stock', description: 'Что скоро закончится' },
    { command: 'sync', description: 'Синхронизировать маркетплейсы' },
    { command: 'help', description: 'Помощь' },
  ])
  .catch((e) => logger.warn('setMyCommands не выполнен', { error: (e as Error).message }));

// long polling; для webhook используйте bot.launch({ webhook: { domain, port } })
bot.launch(() => logger.info('🤖 Telegram-бот запущен')).catch((e) => {
  logger.error('Не удалось запустить бота', { error: (e as Error).message });
  process.exit(1);
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
