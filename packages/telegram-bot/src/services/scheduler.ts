import cron from 'node-cron';
import { Telegraf, Context } from 'telegraf';
import { logger } from '../utils/logger';

// Функция запуска планировщика
export function startScheduler(bot: Telegraf<Context>): void {
  try {
    logger.info('Starting scheduler...');
    
    // Ежедневный отчёт в 9:00
    cron.schedule('0 9 * * *', async () => {
      await sendDailyReport(bot);
    }, {
      timezone: 'Europe/Moscow'
    });
    
    // Проверка остатков каждый час
    cron.schedule('0 * * * *', async () => {
      await checkLowStock(bot);
    }, {
      timezone: 'Europe/Moscow'
    });
    
    // Синхронизация каждые 30 минут
    cron.schedule('*/30 * * * *', async () => {
      await syncMarketplaces(bot);
    }, {
      timezone: 'Europe/Moscow'
    });
    
    // Еженедельный отчёт по воскресеньям в 10:00
    cron.schedule('0 10 * * 0', async () => {
      await sendWeeklyReport(bot);
    }, {
      timezone: 'Europe/Moscow'
    });
    
    // Ежемесячный отчёт 1-го числа в 8:00
    cron.schedule('0 8 1 * *', async () => {
      await sendMonthlyReport(bot);
    }, {
      timezone: 'Europe/Moscow'
    });
    
    logger.info('Scheduler started successfully');
    
  } catch (error) {
    logger.error('Failed to start scheduler:', error);
  }
}

// Функция остановки планировщика
export function stopScheduler(): void {
  try {
    cron.getTasks().forEach(task => task.stop());
    logger.info('Scheduler stopped successfully');
  } catch (error) {
    logger.error('Error stopping scheduler:', error);
  }
}

// Отправка ежедневного отчёта
async function sendDailyReport(bot: Telegraf<Context>): Promise<void> {
  try {
    logger.info('Sending daily report...');
    
    // Здесь будет логика отправки отчёта всем пользователям
    // Пока что просто логируем
    
  } catch (error) {
    logger.error('Error sending daily report:', error);
  }
}

// Проверка низких остатков
async function checkLowStock(bot: Telegraf<Context>): Promise<void> {
  try {
    logger.info('Checking low stock...');
    
    // Здесь будет логика проверки остатков и уведомления пользователей
    
  } catch (error) {
    logger.error('Error checking low stock:', error);
  }
}

// Синхронизация с маркетплейсами
async function syncMarketplaces(bot: Telegraf<Context>): Promise<void> {
  try {
    logger.info('Syncing with marketplaces...');
    
    // Здесь будет логика синхронизации
    
  } catch (error) {
    logger.error('Error syncing marketplaces:', error);
  }
}

// Отправка еженедельного отчёта
async function sendWeeklyReport(bot: Telegraf<Context>): Promise<void> {
  try {
    logger.info('Sending weekly report...');
    
    // Здесь будет логика отправки еженедельного отчёта
    
  } catch (error) {
    logger.error('Error sending weekly report:', error);
  }
}

// Отправка ежемесячного отчёта
async function sendMonthlyReport(bot: Telegraf<Context>): Promise<void> {
  try {
    logger.info('Sending monthly report...');
    
    // Здесь будет логика отправки ежемесячного отчёта
    
  } catch (error) {
    logger.error('Error sending monthly report:', error);
  }
} 