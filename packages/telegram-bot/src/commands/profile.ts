import { Context } from 'telegraf';
import { apiService } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';
import { User, UserRole, UserStatus, AuthType, SubscriptionPlan } from '@ostatokpro/shared';

export async function profileCommand(ctx: Context): Promise<void> {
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
      await ctx.reply('🔐 Для доступа к профилю необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
      return;
    }

    const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    const args = text.split(' ').slice(1);
    
    if (args.length > 0) {
      const action = args[0];
      await handleProfileAction(ctx, action, args.slice(1));
    } else {
      await showProfile(ctx);
    }
    
  } catch (error) {
    logger.error('Error in profile command:', error);
    await ctx.reply('❌ Произошла ошибка при получении профиля.');
  }
}

async function showProfile(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const response = await apiService.getCurrentUser();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить данные профиля');
      return;
    }

    const user: User = response.data.user;
    
    const profileMessage = `
👤 Профиль пользователя:

📝 Основная информация:
• Имя: ${user.firstName} ${user.lastName}
• Email: ${user.email}
• Роль: ${getRoleLabel(user.role)}
• Статус: ${getStatusLabel(user.status)}

🔐 Аутентификация:
• Тип: ${getAuthTypeLabel(user.authType)}
• Email подтверждён: ${user.isEmailVerified ? '✅' : '❌'}
• Telegram подключен: ${user.isTelegramVerified ? '✅' : '❌'}

💳 Подписка:
• План: ${getSubscriptionLabel(user.subscriptionPlan)}
• Создан: ${new Date(user.createdAt).toLocaleDateString('ru-RU')}
• Последний вход: ${user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('ru-RU') : 'Неизвестно'}

💡 Команды:
• /profile edit - Редактировать профиль
• /profile password - Сменить пароль
• /profile notifications - Настройки уведомлений
    `;

    await ctx.reply(profileMessage.trim());
  } catch (error) {
    logger.error('Error showing profile:', error);
    await ctx.reply('❌ Ошибка при загрузке профиля');
  }
}

async function handleProfileAction(ctx: Context, action: string, _args: string[]): Promise<void> {
  // Добавляем префикс _ к неиспользуемому параметру
    switch (action.toLowerCase()) {
      case 'stats':
      await showUserStats(ctx);
        break;
    case 'notifications':
      await showNotificationSettings(ctx);
        break;
      default:
      await ctx.reply('❌ Неизвестное действие. Используйте: /profile [stats|notifications]');
  }
}

async function showEditProfile(ctx: Context): Promise<void> {
    const editMessage = `
✏️ Редактирование профиля:

Для изменения данных отправьте сообщение в формате:
/edit_profile [поле] [значение]

Доступные поля:
• first_name - Имя
• last_name - Фамилия
• email - Email

Пример:
/edit_profile first_name Иван
/edit_profile last_name Петров
/edit_profile email ivan@example.com
    `;

    await ctx.reply(editMessage.trim());
}

async function showChangePassword(ctx: Context): Promise<void> {
  const passwordMessage = `
🔐 Смена пароля:

Для смены пароля отправьте сообщение в формате:
/change_password [текущий_пароль] [новый_пароль]

Пример:
/change_password oldpass123 newpass456

⚠️ Пароль должен содержать минимум 8 символов
    `;
  
  await ctx.reply(passwordMessage.trim());
}

async function showNotificationSettings(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const response = await apiService.getTelegramNotificationSettings();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить настройки уведомлений');
      return;
    }

    const settings = response.data;
    
    const settingsMessage = `
🔔 Настройки уведомлений:

📧 Email уведомления:
• Новые заказы: ${settings.emailNewOrders ? '✅' : '❌'}
• Низкие остатки: ${settings.emailLowStock ? '✅' : '❌'}
• Ежедневные отчёты: ${settings.emailDailyReports ? '✅' : '❌'}

📱 Telegram уведомления:
• Новые заказы: ${settings.telegramNewOrders ? '✅' : '❌'}
• Низкие остатки: ${settings.telegramLowStock ? '✅' : '❌'}
• Ежедневные отчёты: ${settings.telegramDailyReports ? '✅' : '❌'}

💡 Для изменения отправьте:
/notification [тип] [включить/выключить]

Пример:
/notification email_new_orders включить
/notification telegram_low_stock выключить
    `;
    
    await ctx.reply(settingsMessage.trim());
  } catch (error) {
    logger.error('Error showing notification settings:', error);
    await ctx.reply('❌ Ошибка при загрузке настроек уведомлений');
  }
}

async function showUserStats(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const response = await apiService.getUserStats();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить статистику');
      return;
    }

    const stats = response.data;
    
    const statsMessage = `
📊 Статистика пользователя:

📅 Активность:
• Последний вход: ${new Date(stats.lastLoginAt).toLocaleDateString('ru-RU')}
• Дней в системе: ${stats.daysInSystem}
• Команд выполнено: ${stats.commandsExecuted}

📈 Использование:
• Заказов создано: ${stats.ordersCreated}
• Товаров добавлено: ${stats.productsAdded}
• Отчётов сгенерировано: ${stats.reportsGenerated}

🔔 Уведомления:
• Отправлено: ${stats.notificationsSent}
• Прочитано: ${stats.notificationsRead}
• Процент прочтения: ${stats.readRate}%
    `;

    await ctx.reply(statsMessage.trim());
  } catch (error) {
    logger.error('Error showing user stats:', error);
    await ctx.reply('❌ Ошибка при загрузке статистики');
  }
}

// Helper functions
function getRoleLabel(role: UserRole): string {
  const roleLabels: Record<UserRole, string> = {
    [UserRole.ADMIN]: 'Администратор',
    [UserRole.MODERATOR]: 'Модератор',
    [UserRole.USER]: 'Пользователь'
  };
  return roleLabels[role] || role;
}

function getStatusLabel(status: UserStatus): string {
  const statusLabels: Record<UserStatus, string> = {
    [UserStatus.ACTIVE]: 'Активен',
    [UserStatus.INACTIVE]: 'Неактивен',
    [UserStatus.SUSPENDED]: 'Приостановлен',
    [UserStatus.PENDING_VERIFICATION]: 'Ожидает подтверждения',
  };
  return statusLabels[status] || status;
}

function getAuthTypeLabel(authType: AuthType): string {
  const authTypeLabels: Record<AuthType, string> = {
    [AuthType.EMAIL]: 'Email',
    [AuthType.TELEGRAM]: 'Telegram',
    [AuthType.GOOGLE]: 'Google',
    //[AuthType.GITHUB]: 'GitHub'
  };
  return authTypeLabels[authType] || authType;
}

function getSubscriptionLabel(subscription: SubscriptionPlan): string {
  const subscriptionLabels: Record<SubscriptionPlan, string> = {
    [SubscriptionPlan.FREE]: 'Бесплатный',
    [SubscriptionPlan.BASIC]: 'Базовый',
    [SubscriptionPlan.PRO]: 'Профессиональный',
    [SubscriptionPlan.ENTERPRISE]: 'Корпоративный'
  };
  return subscriptionLabels[subscription] || subscription;
} 