import { Telegraf, Context } from 'telegraf';
import { message } from 'telegraf/filters';
import dotenv from 'dotenv';
import cron from 'node-cron';
import { logger } from './utils/logger';
import { config } from './config';
import { connectRedis, disconnectRedis } from './database/redis';
import { startCommands } from './commands';
import { startHandlers } from './handlers';
import { startScheduler, stopScheduler } from './services/scheduler';
import { startNotifications, stopNotifications } from './services/notifications';
import { analyticsCommand } from './commands/analytics';
import { ordersCommand } from './commands/orders';
import { inventoryCommand } from './commands/inventory';
import { statusCommand } from './commands/status';
import { syncCommand } from './commands/sync';

// Загрузка переменных окружения
dotenv.config();

// Создание экземпляра бота
const bot = new Telegraf(config.telegram.botToken);

// Middleware для логирования
bot.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  const ms = Date.now() - start;
  
  logger.info(`${ctx.from?.username || 'Unknown'} used ${ctx.updateType} in ${ms}ms`);
});

// Middleware для обработки ошибок
bot.catch((err, ctx) => {
  logger.error(`Error for ${ctx.updateType}:`, err);
  
  try {
    ctx.reply('Произошла ошибка. Попробуйте позже или обратитесь к администратору.');
  } catch (replyError) {
    logger.error('Error sending error message:', replyError);
  }
});

// Обработка команды /start
bot.start(async (ctx) => {
  try {
    const welcomeMessage = `
🚀 Добро пожаловать в OstatokPro!

Я помогу вам управлять остатками, заказами и прибыльностью на маркетплейсах.

📋 Доступные команды:
/help - Справка по командам
/status - Статус системы
/inventory - Просмотр остатков
/orders - Последние заказы
/analytics - Отчёты и аналитика
/settings - Настройки уведомлений
/support - Поддержка

🔗 Для начала работы подключите ваш аккаунт на сайте: ${config.app.url}
    `;
    
    await ctx.reply(welcomeMessage.trim());
    
    // Отправляем клавиатуру с основными командами
    await ctx.reply('Выберите действие:', {
      reply_markup: {
        keyboard: [
          ['📊 Остатки', '📦 Заказы'],
          ['📈 Отчёты', '⚙️ Настройки'],
          ['❓ Помощь']
        ],
        resize_keyboard: true,
        one_time_keyboard: false
      }
    });
    
  } catch (error) {
    logger.error('Error in start command:', error);
    await ctx.reply('Произошла ошибка при запуске бота.');
  }
});

// Обработка команды /help
bot.help(async (ctx) => {
  try {
    const helpMessage = `
📚 Справка по командам OstatokPro:

🔍 Основные команды:
/start - Запуск бота
/help - Эта справка
/status - Статус системы и подключений

📊 Управление остатками:
/inventory - Просмотр всех остатков
/inventory [SKU] - Остаток по конкретному товару
/lowstock - Товары с низким остатком
/stockalert [количество] - Установить порог уведомлений

📦 Управление заказами:
/orders - Последние заказы
/orders [статус] - Заказы по статусу
/shipments - Отгрузки к отправке
/order [номер] - Детали заказа

📈 Отчёты и аналитика:
/analytics - Ежедневный отчёт
/analytics [период] - Отчёт за период
/profit - Анализ прибыльности
/top - ТОП товаров

⚙️ Настройки:
/settings - Настройки уведомлений
/notifications - Управление уведомлениями
/integrations - Статус интеграций
/profile - Профиль пользователя

🔄 Синхронизация:
/sync - Принудительная синхронизация
/sync [маркетплейс] - Синхронизация конкретного маркетплейса
/status - Статус последней синхронизации

💬 Поддержка:
/support - Связаться с поддержкой
/feedback - Отправить отзыв
/version - Версия бота

📱 Быстрые действия:
• Отправьте SKU товара для просмотра остатков
• Отправьте номер заказа для просмотра деталей
• Отправьте "отгружено [номер]" для отметки отгрузки
• Отправьте "закупка [SKU] [количество]" для планирования закупки
    `;
    
    await ctx.reply(helpMessage.trim());
    
  } catch (error) {
    logger.error('Error in help command:', error);
    await ctx.reply('Произошла ошибка при отображении справки.');
  }
});

// Обработка текстовых сообщений
bot.on(message('text'), async (ctx) => {
  try {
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
    
  } catch (error) {
    logger.error('Error handling text message:', error);
    await ctx.reply('Произошла ошибка при обработке сообщения.');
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
    logger.error('Error handling callback query:', error);
    await ctx.answerCbQuery('Произошла ошибка');
  }
});

// Обработчики callback кнопок
bot.action('analytics', async (ctx, _callbackData) => {
  try {
    await analyticsCommand(ctx);
  } catch (error) {
    logger.error('Error in analytics action:', error);
    await ctx.reply('❌ Произошла ошибка при получении аналитики.');
  }
});

bot.action('orders', async (ctx, _callbackData) => {
  try {
    await ordersCommand(ctx);
  } catch (error) {
    logger.error('Error in orders action:', error);
    await ctx.reply('❌ Произошла ошибка при получении заказов.');
  }
});

bot.action('inventory', async (ctx, _callbackData) => {
  try {
    await inventoryCommand(ctx);
  } catch (error) {
    logger.error('Error in inventory action:', error);
    await ctx.reply('❌ Произошла ошибка при получении инвентаря.');
  }
});

bot.action('status', async (ctx, _callbackData) => {
  try {
    await statusCommand(ctx);
  } catch (error) {
    logger.error('Error in status action:', error);
    await ctx.reply('❌ Произошла ошибка при получении статуса.');
  }
});

bot.action('sync', async (ctx, _callbackData) => {
  try {
    await syncCommand(ctx);
  } catch (error) {
    logger.error('Error in sync action:', error);
    await ctx.reply('❌ Произошла ошибка при синхронизации.');
  }
});

// Функция запуска бота
export async function startBot(): Promise<void> {
  try {
    // Подключение к Redis
    await connectRedis();
    logger.info('✅ Redis connected successfully');
    
    // Запуск команд
    startCommands(bot);
    logger.info('✅ Commands started successfully');
    
    // Запуск обработчиков
    startHandlers(bot);
    logger.info('✅ Handlers started successfully');
    
    // Запуск планировщика
    startScheduler(bot);
    logger.info('✅ Scheduler started successfully');
    
    // Запуск уведомлений
    startNotifications(bot);
    logger.info('✅ Notifications started successfully');
    
    // Запуск бота
    await bot.launch();
    logger.info('🚀 Telegram bot started successfully');
    
    // Graceful stop
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
    
  } catch (error) {
    logger.error('❌ Failed to start bot:', error);
    throw error;
  }
}

// Функция остановки бота
export async function stopBot(): Promise<void> {
  try {
    // Останавливаем планировщик
    stopScheduler();
    
    // Останавливаем уведомления
    stopNotifications();
    
    // Останавливаем бота
    bot.stop('SIGTERM');
    
    // Отключаемся от Redis
    await disconnectRedis();
    
    logger.info('✅ Telegram bot stopped successfully');
    
  } catch (error) {
    logger.error('❌ Error stopping bot:', error);
    throw error;
  }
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

// Экспорт для тестирования
export { bot }; 