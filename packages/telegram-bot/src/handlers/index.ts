import { Telegraf, Context } from 'telegraf';
import { logger } from '../utils/logger';

// Функция запуска всех обработчиков
export function startHandlers(bot: Telegraf<Context>): void {
  try {
    logger.info('Starting handlers...');
    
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
    
    // Обработчик для неизвестных команд
    bot.on('text', async (ctx) => {
      const text = ctx.message?.text;
      if (text && text.startsWith('/')) {
        await ctx.reply('Неизвестная команда. Отправьте /help для справки.');
      }
    });
    
    // Обработчик для новых участников
    bot.on('new_chat_members', async (ctx) => {
      try {
        const newMembers = ctx.message?.new_chat_members || [];
        
        for (const member of newMembers) {
          if (member.is_bot && member.username === bot.botInfo?.username) {
            await ctx.reply('Спасибо за добавление бота! Отправьте /start для начала работы.');
          }
        }
      } catch (error) {
        logger.error('Error handling new chat members:', error);
      }
    });
    
    // Обработчик для удаления участников
    bot.on('left_chat_member', async (ctx) => {
      try {
        const leftMember = ctx.message?.left_chat_member;
        
        if (leftMember?.is_bot && leftMember.username === bot.botInfo?.username) {
          logger.info('Bot was removed from chat');
        }
      } catch (error) {
        logger.error('Error handling left chat member:', error);
      }
    });
    
    // Обработчик для callback запросов
    bot.on('callback_query', async (ctx) => {
      try {
        const callbackData = ('data' in ctx.callbackQuery) ? ctx.callbackQuery.data : undefined;
        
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
        } else if (callbackData.startsWith('support_')) {
          await handleSupportCallback(ctx, callbackData);
        }
        
        await ctx.answerCbQuery();
        
      } catch (error) {
        logger.error('Error handling callback query:', error);
        await ctx.answerCbQuery('Произошла ошибка');
      }
    });
    
    logger.info('Handlers started successfully');
    
  } catch (error) {
    logger.error('Failed to start handlers:', error);
  }
}

// Обработчики для различных callback данных
async function handleInventoryCallback(ctx: Context, callbackData: string): Promise<void> {
  try {
    switch (callbackData) {
      case 'inventory_all':
        await ctx.reply('📊 Все остатки:\n\nФункция в разработке');
        break;
      case 'inventory_low':
        await ctx.reply('🔴 Товары с низким остатком:\n\nФункция в разработке');
        break;
      case 'inventory_search':
        await ctx.reply('🔍 Поиск по SKU:\n\nОтправьте SKU товара');
        break;
      default:
        await ctx.reply('Неизвестное действие');
    }
  } catch (error) {
    logger.error('Error handling inventory callback:', error);
  }
}

async function handleOrdersCallback(ctx: Context, callbackData: string): Promise<void> {
  try {
    switch (callbackData) {
      case 'orders_recent':
        await ctx.reply('📦 Последние заказы:\n\nФункция в разработке');
        break;
      case 'orders_to_ship':
        await ctx.reply('🚚 Заказы к отправке:\n\nФункция в разработке');
        break;
      case 'orders_search':
        await ctx.reply('🔍 Поиск заказа:\n\nОтправьте номер заказа');
        break;
      default:
        await ctx.reply('Неизвестное действие');
    }
  } catch (error) {
    logger.error('Error handling orders callback:', error);
  }
}

async function handleReportCallback(ctx: Context, callbackData: string): Promise<void> {
  try {
    switch (callbackData) {
      case 'report_today':
        await ctx.reply('📈 Отчёт за сегодня:\n\nФункция в разработке');
        break;
      case 'report_week':
        await ctx.reply('📊 Отчёт за неделю:\n\nФункция в разработке');
        break;
      case 'report_month':
        await ctx.reply('📋 Отчёт за месяц:\n\nФункция в разработке');
        break;
      default:
        await ctx.reply('Неизвестное действие');
    }
  } catch (error) {
    logger.error('Error handling report callback:', error);
  }
}

async function handleSettingsCallback(ctx: Context, callbackData: string): Promise<void> {
  try {
    switch (callbackData) {
      case 'settings_notifications':
        await ctx.reply('🔔 Настройки уведомлений:\n\nФункция в разработке');
        break;
      case 'settings_schedule':
        await ctx.reply('⏰ Настройки расписания:\n\nФункция в разработке');
        break;
      case 'settings_channels':
        await ctx.reply('📱 Настройки каналов:\n\nФункция в разработке');
        break;
      case 'settings_sync':
        await ctx.reply('🔄 Настройки синхронизации:\n\nФункция в разработке');
        break;
      default:
        await ctx.reply('Неизвестное действие');
    }
  } catch (error) {
    logger.error('Error handling settings callback:', error);
  }
}

async function handleHelpCallback(ctx: Context, callbackData: string): Promise<void> {
  try {
    switch (callbackData) {
      case 'help_commands':
        await ctx.reply('📚 Справка по командам:\n\nФункция в разработке');
        break;
      case 'help_faq':
        await ctx.reply('❓ Часто задаваемые вопросы:\n\nФункция в разработке');
        break;
      case 'help_support':
        await ctx.reply('💬 Поддержка:\n\nФункция в разработке');
        break;
      default:
        await ctx.reply('Неизвестное действие');
    }
  } catch (error) {
    logger.error('Error handling help callback:', error);
  }
}

async function handleSupportCallback(ctx: Context, callbackData: string): Promise<void> {
  try {
    switch (callbackData) {
      case 'support_technical':
        await ctx.reply('🔧 Техническая поддержка:\n\nФункция в разработке');
        break;
      case 'support_billing':
        await ctx.reply('💳 Вопросы по оплате:\n\nФункция в разработке');
        break;
      case 'support_integration':
        await ctx.reply('🔗 Проблемы с интеграцией:\n\nФункция в разработке');
        break;
      case 'support_docs':
        await ctx.reply('📖 Документация:\n\nФункция в разработке');
        break;
      default:
        await ctx.reply('Неизвестное действие');
    }
  } catch (error) {
    logger.error('Error handling support callback:', error);
  }
} 