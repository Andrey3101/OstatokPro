import { Context } from 'telegraf';
import { apiService, formatCurrency } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';

export async function analyticsCommand(ctx: Context): Promise<void> {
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
      await ctx.reply('🔐 Для доступа к аналитике необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
      return;
    }

    const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    const args = text.split(' ').slice(1);
    
    if (args.length > 0) {
      const period = args[0];
      await showAnalyticsByPeriod(ctx, period);
    } else {
      await showDailyAnalytics(ctx);
    }
    
  } catch (error) {
    logger.error('Error in analytics command:', error);
    await ctx.reply('❌ Произошла ошибка при получении аналитики.');
  }
}

async function showDailyAnalytics(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getDailyReport();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить данные аналитики');
      return;
    }

    const analytics = response.data;
    
    const analyticsMessage = `
📈 Ежедневный отчёт:

📅 Дата: ${new Date().toLocaleDateString('ru-RU')}

💰 Финансы:
• Выручка: ${formatCurrency(analytics.totalSales)}
• Прибыль: ${formatCurrency(analytics.totalSales * 0.15)} (примерно)
• Маржинальность: 15% (примерно)

📦 Продажи:
• Заказов: ${analytics.totalOrders}
• Товаров продано: ${analytics.recentOrders.reduce((sum, order) => sum + order.items.length, 0)} шт.
• Средний чек: ${analytics.totalOrders > 0 ? formatCurrency(analytics.totalSales / analytics.totalOrders) : '0 ₽'}

📊 ТОП товары:
${analytics.topProducts.slice(0, 3).map((product, index) => 
  `• ${index + 1}. ${product.name}: ${product.sku}`
).join('\n')}

⚠️ Товары с низким остатком: ${analytics.lowStockProducts.length} шт.

💡 Для отчёта за период отправьте: /analytics [период]
    `;
    
    await ctx.reply(analyticsMessage.trim());
  } catch (error) {
    logger.error('Error showing daily analytics:', error);
    await ctx.reply('❌ Ошибка при загрузке ежедневного отчёта');
  }
}

async function showAnalyticsByPeriod(ctx: Context, period: string): Promise<void> {
  try {
    let response;
    
    switch (period.toLowerCase()) {
      case 'неделя':
      case 'week':
        response = await apiService.getWeeklyReport();
        break;
      case 'месяц':
      case 'month':
        response = await apiService.getMonthlyReport();
        break;
      default:
        response = await apiService.getAnalytics({ period });
    }
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить данные аналитики');
      return;
    }

    const analytics = response.data;
    
    const analyticsMessage = `
📈 Отчёт за ${period}:

📅 Период: ${analytics.startDate} - ${analytics.endDate}

💰 Финансы:
• Выручка: ${formatCurrency(analytics.totalSales)}
• Прибыль: ${formatCurrency(analytics.totalProfit)}
• Маржинальность: ${analytics.profitMargin}%

📦 Продажи:
• Заказов: ${analytics.totalOrders}
• Товаров продано: ${analytics.totalProducts}
• Средний чек: ${formatCurrency(analytics.averageOrderValue)}

📊 ТОП товары:
${analytics.topProducts.slice(0, 3).map((product, index) => 
  `• ${index + 1}. ${product.name}: ${product.quantity} шт.`
).join('\n')}

📈 ТОП маркетплейсы:
${analytics.topMarketplaces.slice(0, 3).map((marketplace, index) => 
  `• ${index + 1}. ${marketplace.marketplace}: ${marketplace.orders} заказов`
).join('\n')}
    `;
    
    await ctx.reply(analyticsMessage.trim());
  } catch (error) {
    logger.error('Error showing analytics by period:', error);
    await ctx.reply('❌ Ошибка при загрузке отчёта за период');
  }
} 