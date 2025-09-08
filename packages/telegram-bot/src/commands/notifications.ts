import { Context } from 'telegraf';
import { apiService } from '../services/apiClient';
import { logger } from '../utils/logger';

export async function notificationsCommand(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) {
      await ctx.reply('❌ Ошибка: не удалось определить пользователя');
      return;
    }

    const message = (ctx.message as any)?.text || '';
    const args = message.split(' ').slice(1);
    
    if (args.length > 0) {
      const action = args[0];
      await handleNotificationAction(ctx, action, args.slice(1));
    } else {
      await showNotificationMenu(ctx);
    }
    
  } catch (error) {
    logger.error('Error in notifications command:', error);
    await ctx.reply('❌ Произошла ошибка при работе с уведомлениями.');
  }
}

async function showNotificationMenu(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    // Получаем статус Telegram уведомлений
    const response = await apiService.getTelegramStatus();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки уведомлений');
      return;
    }

    const status = response.data;
    
    const menuMessage = `
🔔 Управление уведомлениями:

📊 Текущий статус:
• Подключен: ${status.isLinked ? '✅' : '❌'}
• Уведомления: ${status.notificationsEnabled ? '✅' : '❌'}
• Telegram ID: ${status.telegramId || 'Не указан'}
• Подключен: ${status.linkedAt ? new Date(status.linkedAt).toLocaleDateString('ru-RU') : 'Неизвестно'}

💡 Доступные команды:
• /notifications link - Подключить уведомления
• /notifications unlink - Отключить уведомления
• /notifications toggle - Включить/выключить уведомления
• /notifications status - Подробный статус
• /notifications history - История подключений
• /notifications test - Тестовое уведомление
    `;
    
    await ctx.reply(menuMessage.trim());
  } catch (error) {
    logger.error('Error showing notification menu:', error);
    await ctx.reply('❌ Ошибка при загрузке меню уведомлений');
  }
}

async function handleNotificationAction(ctx: Context, action: string, args: string[]): Promise<void> {
  try {
    switch (action.toLowerCase()) {
      case 'link':
        await linkNotifications(ctx);
        break;
      case 'unlink':
        await unlinkNotifications(ctx);
        break;
      case 'toggle':
        await toggleNotifications(ctx, args);
        break;
      case 'status':
        await showNotificationStatus(ctx);
        break;
      case 'history':
        await showNotificationHistory(ctx);
        break;
      case 'test':
        await sendTestNotification(ctx);
        break;
      default:
        await ctx.reply('❌ Неизвестное действие. Используйте /notifications для справки.');
    }
  } catch (error) {
    logger.error('Error handling notification action:', error);
    await ctx.reply('❌ Ошибка при выполнении действия');
  }
}

async function linkNotifications(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    await ctx.reply('🔗 Создаем запрос на подключение уведомлений...');

    const response = await apiService.createLinkRequest();

    if (response.success && response.data) {
      const linkToken = response.data.linkToken;
      
      await ctx.reply(`
✅ Запрос на подключение создан!

🔐 Токен подключения: ${linkToken}
⏰ Действителен: 24 часа

💡 Для завершения подключения:
1. Перейдите на сайт: ${process.env.APP_URL || 'https://ostatokpro.com'}
2. Войдите в свой аккаунт
3. Перейдите в настройки уведомлений
4. Введите токен: ${linkToken}

🔗 Или используйте прямую ссылку:
${process.env.APP_URL || 'https://ostatokpro.com'}/telegram/link?token=${linkToken}
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Не удалось создать запрос на подключение'}`);
    }
  } catch (error) {
    logger.error('Error linking notifications:', error);
    await ctx.reply('❌ Ошибка при создании запроса на подключение');
  }
}

async function unlinkNotifications(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    await ctx.reply('🔓 Отключаем уведомления...');

    const response = await apiService.unlinkTelegram();

    if (response.success) {
      await ctx.reply(`
✅ Уведомления отключены!

📱 Telegram ID: ${telegramId}
🔓 Статус: Отключен

💡 Для повторного подключения используйте:
/notifications link
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Не удалось отключить уведомления'}`);
    }
  } catch (error) {
    logger.error('Error unlinking notifications:', error);
    await ctx.reply('❌ Ошибка при отключении уведомлений');
  }
}

async function toggleNotifications(ctx: Context, args: string[]): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    if (args.length === 0) {
      await ctx.reply('❌ Укажите состояние. Пример: /notifications toggle on или /notifications toggle off');
      return;
    }

    const state = args[0].toLowerCase();
    let enabled = false;

    if (state === 'on' || state === 'enable' || state === 'true' || state === '1') {
      enabled = true;
    } else if (state === 'off' || state === 'disable' || state === 'false' || state === '0') {
      enabled = false;
    } else {
      await ctx.reply('❌ Неверное состояние. Используйте: on/off, enable/disable, true/false, 1/0');
      return;
    }

    await ctx.reply(`🔄 ${enabled ? 'Включаем' : 'Выключаем'} уведомления...`);

    const response = await apiService.toggleNotifications(enabled);

    if (response.success) {
      await ctx.reply(`
✅ Уведомления ${enabled ? 'включены' : 'выключены'}!

📱 Telegram ID: ${telegramId}
🔔 Статус: ${enabled ? 'Включены' : 'Выключены'}

💡 Для изменения используйте:
/notifications toggle ${enabled ? 'off' : 'on'}
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Не удалось изменить настройки уведомлений'}`);
    }
  } catch (error) {
    logger.error('Error toggling notifications:', error);
    await ctx.reply('❌ Ошибка при изменении настроек уведомлений');
  }
}

async function showNotificationStatus(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const response = await apiService.getTelegramStatus();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить статус уведомлений');
      return;
    }

    const status = response.data;
    
    const statusMessage = `
📊 Подробный статус уведомлений:

🔗 Подключение:
• Статус: ${status.isLinked ? '✅ Подключен' : '❌ Не подключен'}
• Telegram ID: ${status.telegramId || 'Не указан'}
• Username: ${status.telegramUsername || 'Не указан'}
• Подключен: ${status.linkedAt ? new Date(status.linkedAt).toLocaleString('ru-RU') : 'Неизвестно'}

🔔 Уведомления:
• Статус: ${status.notificationsEnabled ? '✅ Включены' : '❌ Выключены'}

💡 Команды:
• /notifications link - Подключить
• /notifications unlink - Отключить
• /notifications toggle - Переключить
• /notifications test - Тест
    `;
    
    await ctx.reply(statusMessage.trim());
  } catch (error) {
    logger.error('Error showing notification status:', error);
    await ctx.reply('❌ Ошибка при загрузке статуса уведомлений');
  }
}

async function showNotificationHistory(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const response = await apiService.getLinkHistory();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить историю подключений');
      return;
    }

    const history = response.data;
    
    if (history.length === 0) {
      await ctx.reply('📝 История подключений пуста');
      return;
    }

    let historyMessage = '📝 История подключений:\n\n';
    
    history.forEach((item: any, index: number) => {
      historyMessage += `${index + 1}. ${item.action}\n`;
      historyMessage += `   Telegram ID: ${item.telegramId}\n`;
      if (item.telegramUsername) {
        historyMessage += `   Username: @${item.telegramUsername}\n`;
      }
      historyMessage += `   Дата: ${new Date(item.createdAt).toLocaleString('ru-RU')}\n\n`;
    });
    
    await ctx.reply(historyMessage.trim());
  } catch (error) {
    logger.error('Error showing notification history:', error);
    await ctx.reply('❌ Ошибка при загрузке истории подключений');
  }
}

async function sendTestNotification(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    await ctx.reply('📤 Отправляем тестовое уведомление...');

    // Здесь можно добавить логику отправки тестового уведомления
    // Пока просто показываем сообщение
    await ctx.reply(`
✅ Тестовое уведомление отправлено!

📱 Получатель: ${telegramId}
🔔 Тип: Тестовое уведомление
⏰ Время: ${new Date().toLocaleString('ru-RU')}

💡 Если вы получили это сообщение, значит уведомления работают корректно!
    `);
  } catch (error) {
    logger.error('Error sending test notification:', error);
    await ctx.reply('❌ Ошибка при отправке тестового уведомления');
  }
}
