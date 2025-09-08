import { Context } from 'telegraf';
import { apiService, formatCurrency } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';
// import { Order, OrderStatus } from '@ostatokpro/shared'; // Удаляем неиспользуемые импорты
// import { formatDate } from '../services/apiClient'; // Удаляем неиспользуемый импорт

export async function ordersCommand(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) {
      await ctx.reply('❌ Ошибка: не удалось определить пользователя');
      return;
    }

    // Обновляем активность пользователя
    await UserService.updateUserActivity(telegramId);

    // Проверяем аутентификацию
    const isAuthenticated = await UserService.isUserAuthenticated(telegramId);
    if (!isAuthenticated) {
      await ctx.reply('🔐 Для доступа к заказам необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
      return;
    }

    const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    const args = text.split(' ').slice(1);
    
    if (args.length > 0) {
      const status = args[0];
      await showOrdersByStatus(ctx, status);
    } else {
      await showRecentOrders(ctx);
    }
    
  } catch (error) {
    logger.error('Error in orders command:', error);
    await ctx.reply('❌ Произошла ошибка при получении заказов.');
  }
}

async function showRecentOrders(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getOrders({ limit: 10 });
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить данные о заказах');
      return;
    }

    const orders = response.data;
    
    // Подсчитываем статистику
    const newOrders = orders.filter(order => order.status === 'NEW').length;
    const toShip = orders.filter(order => order.status === 'READY_TO_SHIP').length;
    const processing = orders.filter(order => order.status === 'PROCESSING').length;
    const shipped = orders.filter(order => order.status === 'SHIPPED').length;

    let ordersList = '';
    if (orders.length > 0) {
      ordersList = '\n\n📋 Последние заказы:\n';
      orders.slice(0, 5).forEach(order => {
        ordersList += `• ${order.orderNumber} - ${formatCurrency(order.totalAmount)} (${order.status})\n`;
      });
    }

    const ordersMessage = `
📦 Последние заказы:

🔄 Обновлено: ${new Date().toLocaleString('ru-RU')}

📊 Статистика:
• Новых заказов: ${newOrders}
• К отправке: ${toShip}
• В обработке: ${processing}
• Отправлено: ${shipped}

${ordersList}

💡 Для просмотра заказов по статусу отправьте: /orders [статус]
    `;
    
    await ctx.reply(ordersMessage.trim());
  } catch (error) {
    logger.error('Error showing recent orders:', error);
    await ctx.reply('❌ Ошибка при загрузке заказов');
  }
}

async function showOrdersByStatus(ctx: Context, status: string): Promise<void> {
  try {
    const response = await apiService.getOrders({ status, limit: 20 });
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить заказы');
      return;
    }

    const orders = response.data;
    
    if (orders.length === 0) {
      await ctx.reply(`📦 Заказы со статусом "${status}" не найдены`);
      return;
    }

    let ordersList = '';
    orders.forEach(order => {
      const customerName = order.customer 
        ? `${order.customer.firstName} ${order.customer.lastName}`
        : 'Без клиента';
      
      ordersList += `• ${order.orderNumber} - ${customerName} - ${formatCurrency(order.totalAmount)}\n`;
    });

    const statusMessage = `
📦 Заказы со статусом: ${status}

🔄 Обновлено: ${new Date().toLocaleString('ru-RU')}

📊 Найдено заказов: ${orders.length}

${ordersList}

💡 Для просмотра деталей заказа отправьте номер заказа
    `;
    
    await ctx.reply(statusMessage.trim());
  } catch (error) {
    logger.error('Error showing orders by status:', error);
    await ctx.reply('❌ Ошибка при загрузке заказов по статусу');
  }
} 