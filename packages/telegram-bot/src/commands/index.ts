import { Telegraf, Context } from 'telegraf';
import { message } from 'telegraf/filters';
import { startCommand } from './start';
import { helpCommand } from './help';
import { statusCommand } from './status';
import { inventoryCommand } from './inventory';
import { ordersCommand } from './orders';
import { analyticsCommand } from './analytics';
import { settingsCommand } from './settings';
import { supportCommand } from './support';
import { notificationsCommand } from './notifications';

// Функция запуска всех команд
export function startCommands(bot: Telegraf<Context>): void {
  // Основные команды
  bot.start(startCommand);
  bot.help(helpCommand);
  bot.command('status', statusCommand);
  bot.command('inventory', inventoryCommand);
  bot.command('orders', ordersCommand);
  bot.command('analytics', analyticsCommand);
  bot.command('settings', settingsCommand);
  bot.command('support', supportCommand);
  bot.command('notifications', notificationsCommand);

  // Обработка текстовых сообщений
  bot.on(message('text'), async (ctx) => {
    const text = ctx.message.text;
    
    // Обработка быстрых команд
    if (text.startsWith('отгружено ')) {
      const orderNumber = text.replace('отгружено ', '').trim();
      await handleShipmentMark(ctx, orderNumber);
      return;
    }
    
    if (text.startsWith('закупка ')) {
      const parts = text.replace('закупка ', '').split(' ');
      if (parts.length >= 2) {
        const sku = parts[0];
        const quantity = parseInt(parts[1]);
        await handlePurchasePlanning(ctx, sku, quantity);
        return;
      }
    }
    
    // Проверка, является ли текст SKU
    if (/^[A-Z0-9\-_]{3,20}$/i.test(text)) {
      await handleSKUQuery(ctx, text);
      return;
    }
    
    // Проверка, является ли текст номером заказа
    if (/^\d{6,12}$/.test(text)) {
      await handleOrderQuery(ctx, text);
      return;
    }

    // Обработка кнопок клавиатуры
    switch (text) {
      case '📊 Остатки':
        await ctx.reply('Выберите действие:', {
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Все остатки', callback_data: 'inventory_all' }],
              [{ text: 'Низкий остаток', callback_data: 'inventory_low' }],
              [{ text: 'Поиск по SKU', callback_data: 'inventory_search' }]
            ]
          }
        });
        break;
        
      case '📦 Заказы':
        await ctx.reply('Выберите действие:', {
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Последние заказы', callback_data: 'orders_recent' }],
              [{ text: 'К отправке', callback_data: 'orders_to_ship' }],
              [{ text: 'Поиск заказа', callback_data: 'orders_search' }]
            ]
          }
        });
        break;
        
      case '📈 Отчёты':
        await ctx.reply('Выберите отчёт:', {
          reply_markup: {
            inline_keyboard: [
              [{ text: 'За сегодня', callback_data: 'report_today' }],
              [{ text: 'За неделю', callback_data: 'report_week' }],
              [{ text: 'За месяц', callback_data: 'report_month' }]
            ]
          }
        });
        break;
        
      case '⚙️ Настройки':
        await ctx.reply('Настройки уведомлений:', {
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Уведомления', callback_data: 'settings_notifications' }],
              [{ text: 'Интеграции', callback_data: 'settings_integrations' }],
              [{ text: 'Профиль', callback_data: 'settings_profile' }]
            ]
          }
        });
        break;
        
      case '❓ Помощь':
        await ctx.reply('Выберите раздел помощи:', {
          reply_markup: {
            inline_keyboard: [
              [{ text: 'Команды', callback_data: 'help_commands' }],
              [{ text: 'FAQ', callback_data: 'help_faq' }],
              [{ text: 'Поддержка', callback_data: 'help_support' }]
            ]
          }
        });
        break;
        
      default:
        await ctx.reply('Не понимаю команду. Отправьте /help для справки.');
    }
  });

  // Обработка callback запросов
  bot.on('callback_query', async (ctx) => {
    try {
      const callbackData = 'data' in ctx.callbackQuery ? ctx.callbackQuery.data : undefined;
      
      if (!callbackData) {
        await ctx.answerCbQuery('Неверные данные');
        return;
      }
      
      // Обработка различных callback данных
      if (callbackData.startsWith('inventory_')) {
        await handleInventoryCallback(ctx, callbackData);
      } else if (callbackData.startsWith('orders_')) {
        await handleOrdersCallback(ctx, callbackData);
      } else if (callbackData.startsWith('report_')) {
        await handleReportCallback(ctx, callbackData);
      } else if (callbackData.startsWith('settings_')) {
        await handleSettingsCallback(ctx, callbackData);
      } else if (callbackData.startsWith('help_')) {
        await handleHelpCallback(ctx, callbackData);
      }
      
      await ctx.answerCbQuery();
      
    } catch (error) {
      console.error('Error handling callback query:', error);
      await ctx.answerCbQuery('Произошла ошибка');
    }
  });
}

// Вспомогательные функции
async function handleShipmentMark(ctx: Context, orderNumber: string) {
  await ctx.reply(`✅ Заказ ${orderNumber} отмечен как отгруженный`);
}

async function handlePurchasePlanning(ctx: Context, sku: string, quantity: number) {
  await ctx.reply(`📋 Запланирована закупка: ${sku} - ${quantity} шт.`);
}

async function handleSKUQuery(ctx: Context, sku: string) {
  await ctx.reply(`🔍 Поиск товара по SKU: ${sku}\n\nИнформация о товаре будет загружена...`);
}

async function handleOrderQuery(ctx: Context, orderNumber: string) {
  await ctx.reply(`📦 Поиск заказа: ${orderNumber}\n\nИнформация о заказе будет загружена...`);
}

async function handleInventoryCallback(ctx: Context, callbackData: string) {
  // Обработка callback для остатков
  await ctx.reply('Функция в разработке');
}

async function handleOrdersCallback(ctx: Context, callbackData: string) {
  // Обработка callback для заказов
  await ctx.reply('Функция в разработке');
}

async function handleReportCallback(ctx: Context, callbackData: string) {
  // Обработка callback для отчётов
  await ctx.reply('Функция в разработке');
}

async function handleSettingsCallback(ctx: Context, callbackData: string) {
  // Обработка callback для настроек
  await ctx.reply('Функция в разработке');
}

async function handleHelpCallback(ctx: Context, callbackData: string) {
  // Обработка callback для помощи
  await ctx.reply('Функция в разработке');
} 