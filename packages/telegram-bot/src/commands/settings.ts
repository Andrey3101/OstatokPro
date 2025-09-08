import { Context } from 'telegraf';
import { apiService } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';
// import { NotificationType, NotificationPriority, TelegramNotification } from '@ostatokpro/shared'; // Удаляем неиспользуемые импорты

export async function settingsCommand(ctx: Context): Promise<void> {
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
      await ctx.reply('🔐 Для доступа к настройкам необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
      return;
    }

    const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    const args = text.split(' ').slice(1);
    
    if (args.length > 0) {
      const action = args[0];
      await handleSettingsAction(ctx, action, args.slice(1));
    } else {
      await showSettingsMenu(ctx);
    }
    
  } catch (error) {
    logger.error('Error in settings command:', error);
    await ctx.reply('❌ Произошла ошибка при получении настроек.');
  }
}

async function showSettingsMenu(ctx: Context): Promise<void> {
  try {
    const settingsMessage = `
⚙️ Настройки системы:

🔔 Уведомления:
• /settings notifications - Настройки уведомлений
• /settings telegram - Настройки Telegram
• /settings email - Настройки Email

📊 Отчёты:
• /settings reports - Настройки отчётов
• /settings alerts - Настройки алертов
• /settings dashboard - Настройки дашборда

🔐 Безопасность:
• /settings security - Настройки безопасности
• /settings privacy - Настройки приватности
• /settings access - Управление доступом

🌐 Интерфейс:
• /settings language - Язык интерфейса
• /settings timezone - Часовой пояс
• /settings currency - Валюта

💡 Для изменения настроек используйте команды выше
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing settings menu:', error);
    await ctx.reply('❌ Ошибка при загрузке меню настроек');
  }
}

async function handleSettingsAction(ctx: Context, action: string, _args: string[]): Promise<void> {
  // Добавляем префикс _ к неиспользуемому параметру
  switch (action.toLowerCase()) {
    case 'notifications':
      await showNotificationSettings(ctx);
        break;
    case 'telegram':
      await showTelegramSettings(ctx);
        break;
    case 'email':
      await showEmailSettings(ctx);
        break;
    case 'reports':
      await showReportSettings(ctx);
        break;
    case 'alerts':
      await showAlertSettings(ctx);
        break;
    case 'dashboard':
      await showDashboardSettings(ctx);
        break;
    case 'access':
      await showAccessSettings(ctx);
        break;
      default:
      await ctx.reply('❌ Неизвестное действие. Используйте: /settings [notifications|telegram|email|reports|alerts|dashboard|access]');
  }
}

async function showNotificationSettings(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getNotificationSettings();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки уведомлений');
      return;
    }

    const settings = response.data;
    
    const settingsMessage = `
🔔 Настройки уведомлений:

📱 Telegram уведомления:
• Новые заказы: ${settings.telegramNewOrders ? '✅' : '❌'}
• Низкие остатки: ${settings.telegramLowStock ? '✅' : '❌'}
• Ежедневные отчёты: ${settings.telegramDailyReports ? '✅' : '❌'}
• Алерты: ${settings.telegramAlerts ? '✅' : '❌'}

📧 Email уведомления:
• Новые заказы: ${settings.emailNewOrders ? '✅' : '❌'}
• Низкие остатки: ${settings.emailLowStock ? '✅' : '❌'}
• Ежедневные отчёты: ${settings.emailDailyReports ? '✅' : '❌'}
• Алерты: ${settings.emailAlerts ? '✅' : '❌'}

⏰ Частота:
• Отчёты: ${settings.reportFrequency}
• Алерты: ${settings.alertFrequency}
• Напоминания: ${settings.reminderFrequency}

💡 Для изменения отправьте:
/settings notification [тип] [включить/выключить]
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing notification settings:', error);
    await ctx.reply('❌ Ошибка при загрузке настроек уведомлений');
  }
}

async function showTelegramSettings(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getTelegramSettings();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки Telegram');
      return;
    }

    const settings = response.data;
    
    const settingsMessage = `
📱 Настройки Telegram:

🔗 Подключение:
• Статус: ${settings.isConnected ? '✅ Подключен' : '❌ Не подключен'}
• ID чата: ${settings.chatId || 'Не указан'}
• Username: ${settings.username || 'Не указан'}

🔔 Уведомления:
• Новые заказы: ${settings.notifyNewOrders ? '✅' : '❌'}
• Низкие остатки: ${settings.notifyLowStock ? '✅' : '❌'}
• Ежедневные отчёты: ${settings.notifyDailyReports ? '✅' : '❌'}
• Алерты: ${settings.notifyAlerts ? '✅' : '❌'}

⚙️ Дополнительно:
• Автоответы: ${settings.autoReplies ? '✅' : '❌'}
• Команды: ${settings.enableCommands ? '✅' : '❌'}
• Статистика: ${settings.sendStats ? '✅' : '❌'}

💡 Для изменения отправьте:
/settings telegram [параметр] [значение]
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing telegram settings:', error);
    await ctx.reply('❌ Ошибка при загрузке настроек Telegram');
  }
}

async function showEmailSettings(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getEmailSettings();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки Email');
      return;
    }

    const settings = response.data;
    
    const settingsMessage = `
📧 Настройки Email:

📮 Основные:
• Email: ${settings.email || 'Не указан'}
• Подтверждён: ${settings.isVerified ? '✅' : '❌'}
• Формат: ${settings.format || 'HTML'}

🔔 Уведомления:
• Новые заказы: ${settings.notifyNewOrders ? '✅' : '❌'}
• Низкие остатки: ${settings.notifyLowStock ? '✅' : '❌'}
• Ежедневные отчёты: ${settings.notifyDailyReports ? '✅' : '❌'}
• Алерты: ${settings.notifyAlerts ? '✅' : '❌'}

📊 Отчёты:
• Частота: ${settings.reportFrequency}
• Время отправки: ${settings.reportTime}
• Формат: ${settings.reportFormat}

💡 Для изменения отправьте:
/settings email [параметр] [значение]
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing email settings:', error);
    await ctx.reply('❌ Ошибка при загрузке настроек Email');
  }
}

async function showReportSettings(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getReportSettings();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки отчётов');
      return;
    }

    const settings = response.data;
    
    const settingsMessage = `
📊 Настройки отчётов:

📅 Расписание:
• Ежедневные: ${settings.dailyReports ? '✅' : '❌'}
• Еженедельные: ${settings.weeklyReports ? '✅' : '❌'}
• Ежемесячные: ${settings.monthlyReports ? '✅' : '❌'}

⏰ Время отправки:
• Ежедневные: ${settings.dailyReportTime}
• Еженедельные: ${settings.weeklyReportDay} в ${settings.weeklyReportTime}
• Ежемесячные: ${settings.monthlyReportDay} в ${settings.monthlyReportTime}

📋 Содержание:
• Продажи: ${settings.includeSales ? '✅' : '❌'}
• Остатки: ${settings.includeInventory ? '✅' : '❌'}
• Финансы: ${settings.includeFinance ? '✅' : '❌'}
• Аналитика: ${settings.includeAnalytics ? '✅' : '❌'}

💡 Для изменения отправьте:
/settings report [параметр] [значение]
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing report settings:', error);
    await ctx.reply('❌ Ошибка при загрузке настроек отчётов');
  }
}

async function showAlertSettings(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getAlertSettings();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки алертов');
      return;
    }

    const settings = response.data;
    
    const settingsMessage = `
⚠️ Настройки алертов:

📦 Остатки:
• Порог низких остатков: ${settings.lowStockThreshold} шт.
• Критический порог: ${settings.criticalStockThreshold} шт.
• Уведомления: ${settings.lowStockAlerts ? '✅' : '❌'}

💰 Финансы:
• Порог убытков: ${settings.lossThreshold} ₽
• Порог прибыли: ${settings.profitThreshold} ₽
• Уведомления: ${settings.financeAlerts ? '✅' : '❌'}

📊 Производительность:
• Порог заказов: ${settings.orderThreshold} шт.
• Порог ошибок: ${settings.errorThreshold}%
• Уведомления: ${settings.performanceAlerts ? '✅' : '❌'}

💡 Для изменения отправьте:
/settings alert [параметр] [значение]
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing alert settings:', error);
    await ctx.reply('❌ Ошибка при загрузке настроек алертов');
  }
}

async function showDashboardSettings(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getDashboardSettings();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки дашборда');
      return;
    }

    const settings = response.data;
    
    const settingsMessage = `
📊 Настройки дашборда:

📈 Виджеты:
• Продажи: ${settings.showSales ? '✅' : '❌'}
• Остатки: ${settings.showInventory ? '✅' : '❌'}
• Финансы: ${settings.showFinance ? '✅' : '❌'}
• Аналитика: ${settings.showAnalytics ? '✅' : '❌'}

🔄 Обновление:
• Автообновление: ${settings.autoRefresh ? '✅' : '❌'}
• Интервал: ${settings.refreshInterval} сек.
• Реальное время: ${settings.realTime ? '✅' : '❌'}

📱 Отображение:
• Компактный режим: ${settings.compactMode ? '✅' : '❌'}
• Темная тема: ${settings.darkTheme ? '✅' : '❌'}
• Анимации: ${settings.animations ? '✅' : '❌'}

💡 Для изменения отправьте:
/settings dashboard [параметр] [значение]
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing dashboard settings:', error);
    await ctx.reply('❌ Ошибка при загрузке настроек дашборда');
  }
}

async function showSecuritySettings(ctx: Context): Promise<void> {
  const securityMessage = `
🔐 Настройки безопасности:

🔑 Аутентификация:
• Двухфакторная аутентификация: Настройте в веб-интерфейсе
• Биометрическая аутентификация: Настройте в веб-интерфейсе
• Сессии: Управляйте в веб-интерфейсе

🔒 Пароли:
• Минимальная длина: 8 символов
• Сложность: Буквы + цифры + символы
• Срок действия: 90 дней

🌐 Доступ:
• IP-ограничения: Настройте в веб-интерфейсе
• Время доступа: Настройте в веб-интерфейсе
• Устройства: Управляйте в веб-интерфейсе

💡 Для изменения настроек безопасности используйте веб-интерфейс
    `;
  
  await ctx.reply(securityMessage.trim());
}

async function showPrivacySettings(ctx: Context): Promise<void> {
  const privacyMessage = `
🔒 Настройки приватности:

📊 Данные:
• Сбор аналитики: Настройте в веб-интерфейсе
• Персональные данные: Управляйте в веб-интерфейсе
• Экспорт данных: Запросите в веб-интерфейсе

👥 Профиль:
• Видимость профиля: Настройте в веб-интерфейсе
• Публичная информация: Управляйте в веб-интерфейсе
• Контакты: Настройте в веб-интерфейсе

🗑️ Удаление:
• Удаление аккаунта: Обратитесь к поддержке
• Удаление данных: Запросите в веб-интерфейсе
• Архивирование: Настройте в веб-интерфейсе

💡 Для изменения настроек приватности используйте веб-интерфейс
    `;
  
  await ctx.reply(privacyMessage.trim());
}

async function showAccessSettings(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getAccessSettings();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки доступа');
      return;
    }

    const settings = response.data;
    
    const settingsMessage = `
🔓 Настройки доступа:

👥 Пользователи:
• Максимум пользователей: ${settings.maxUsers}
• Активных пользователей: ${settings.activeUsers}
• Приглашения: ${settings.allowInvitations ? '✅' : '❌'}

🔑 Роли:
• Администраторы: ${settings.adminCount}
• Менеджеры: ${settings.managerCount}
• Операторы: ${settings.operatorCount}

🌐 API:
• API ключи: ${settings.apiKeysEnabled ? '✅' : '❌'}
• Webhooks: ${settings.webhooksEnabled ? '✅' : '❌'}
• Интеграции: ${settings.integrationsEnabled ? '✅' : '❌'}

💡 Для изменения отправьте:
/settings access [параметр] [значение]
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing access settings:', error);
    await ctx.reply('❌ Ошибка при загрузке настроек доступа');
  }
}

async function showLanguageSettings(ctx: Context): Promise<void> {
  const languageMessage = `
🌐 Настройки языка:

🇷🇺 Доступные языки:
• Русский (ru) - По умолчанию
• English (en) - English
• Español (es) - Español
• Français (fr) - Français

💡 Для изменения языка отправьте:
/settings language [код_языка]

Примеры:
/settings language en
/settings language es
/settings language fr
    `;
  
  await ctx.reply(languageMessage.trim());
}

async function showTimezoneSettings(ctx: Context): Promise<void> {
  const timezoneMessage = `
⏰ Настройки часового пояса:

🌍 Доступные часовые пояса:
• Europe/Moscow (UTC+3) - Москва
• Europe/London (UTC+0) - Лондон
• America/New_York (UTC-5) - Нью-Йорк
• Asia/Tokyo (UTC+9) - Токио

💡 Для изменения часового пояса отправьте:
/settings timezone [часовой_пояс]

Примеры:
/settings timezone Europe/London
/settings timezone America/New_York
/settings timezone Asia/Tokyo
    `;
  
  await ctx.reply(timezoneMessage.trim());
}

async function showCurrencySettings(ctx: Context): Promise<void> {
  const currencyMessage = `
💱 Настройки валюты:

💰 Доступные валюты:
• RUB (₽) - Российский рубль
• USD ($) - Доллар США
• EUR (€) - Евро
• GBP (£) - Фунт стерлингов

💡 Для изменения валюты отправьте:
/settings currency [код_валюты]

Примеры:
/settings currency USD
/settings currency EUR
/settings currency GBP
    `;
  
  await ctx.reply(currencyMessage.trim());
} 