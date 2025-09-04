import { Telegraf } from 'telegraf';
import { logger } from '../utils/logger';
import { apiService } from './apiClient';

// Импортируем bot из основного файла
let bot: Telegraf;

export function setBot(botInstance: Telegraf): void {
  bot = botInstance;
}

// Функция запуска сервиса уведомлений
export function startNotifications(bot: Telegraf): void {
  try {
    logger.info('Starting notifications service...');
    
    // Здесь будет логика инициализации уведомлений
    
    logger.info('Notifications service started successfully');
    
  } catch (error) {
    logger.error('Failed to start notifications service:', error);
  }
}

// Функция остановки сервиса уведомлений
export function stopNotifications(): void {
  try {
    logger.info('Notifications service stopped successfully');
  } catch (error) {
    logger.error('Error stopping notifications service:', error);
  }
}

// Отправка уведомления пользователю
export async function sendNotification(chatId: string, message: string): Promise<void> {
  try {
    if (!bot) {
      logger.error('Bot not initialized');
      return;
    }
    
    await bot.telegram.sendMessage(chatId, message, { parse_mode: 'HTML' });
    logger.info(`Notification sent to ${chatId}`);
  } catch (error) {
    logger.error('Error sending notification:', error);
  }
}

// Отправка уведомления о новом заказе
export async function sendOrderNotification(
  userId: number, 
  orderData: {
    id: string;
    number: string;
    total: number;
    items: number;
  }
): Promise<void> {
  const message = `
🆕 Новый заказ!

📦 Заказ #${orderData.number}
💰 Сумма: ${orderData.total} ₽
📋 Товаров: ${orderData.items} шт.

🔗 Подробности: ${process.env.APP_URL}/orders/${orderData.id}
  `;
  
  await sendNotification(userId.toString(), message.trim());
}

// Отправка уведомления о низком остатке
export async function sendLowStockNotification(
  userId: number, 
  productData: {
    sku: string;
    name: string;
    currentStock: number;
    minStock: number;
  }
): Promise<void> {
  const message = `
⚠️ Низкий остаток!

📦 ${productData.name}
🔢 SKU: ${productData.sku}
📊 Текущий остаток: ${productData.currentStock} шт.
🚨 Минимальный: ${productData.minStock} шт.

💡 Необходимо пополнить остатки
  `;
  
  await sendNotification(userId.toString(), message.trim());
}

// Отправка уведомления об ошибке синхронизации
export async function sendSyncErrorNotification(
  userId: number, 
  marketplace: string, 
  error: string
): Promise<void> {
  const message = `
❌ Ошибка синхронизации!

🏪 Маркетплейс: ${marketplace}
🚨 Ошибка: ${error}

💡 Проверьте настройки интеграции
  `;
  
  await sendNotification(userId.toString(), message.trim());
}

// Отправка уведомления о завершении синхронизации
export async function sendSyncCompleteNotification(
  userId: number, 
  marketplace: string, 
  stats: {
    products: number;
    orders: number;
    duration: number;
  }
): Promise<void> {
  const message = `
✅ Синхронизация завершена!

🏪 Маркетплейс: ${marketplace}
📦 Товаров: ${stats.products}
📋 Заказов: ${stats.orders}
⏱️ Время: ${stats.duration} сек.
  `;
  
  await sendNotification(userId.toString(), message.trim());
}

// Массовая отправка уведомлений
export async function sendBulkNotifications(
  userIds: number[], 
  message: string, 
  options?: {
    parseMode?: 'HTML' | 'Markdown';
    replyMarkup?: any;
  }
): Promise<{
  total: number;
  sent: number;
  failed: number;
}> {
  let sent = 0;
  let failed = 0;
  
  for (const userId of userIds) {
    try {
      const success = await sendNotification(userId.toString(), message, options);
      if (success) {
        sent++;
      } else {
        failed++;
      }
    } catch (error) {
      failed++;
      logger.error(`Failed to send bulk notification to user ${userId}:`, error);
    }
  }
  
  logger.info(`Bulk notifications: ${sent} sent, ${failed} failed`);
  
  return {
    total: userIds.length,
    sent,
    failed
  };
} 