import { Context } from 'telegraf';
import { apiService } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';
import { 
  User, 
  UserRole, 
  UserStatus,
  AuthType,
  SubscriptionPlan 
} from '@ostatokpro/shared';

export async function linkCommand(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) {
      await ctx.reply('❌ Ошибка: не удалось определить пользователя');
      return;
    }

    // Обновляем активность пользователя
    await UserService.updateUserActivity(telegramId);

    const message = (ctx.message as any)?.text || '';
    const args = message.split(' ').slice(1);
    
    if (args.length > 0) {
      const action = args[0];
      await handleLinkAction(ctx, action, args.slice(1));
    } else {
      await showLinkMenu(ctx);
    }
    
  } catch (error) {
    logger.error('Error in link command:', error);
    await ctx.reply('❌ Произошла ошибка при работе с подключением.');
  }
}

async function showLinkMenu(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    // Проверяем текущий статус подключения
    const isAuthenticated = await UserService.isUserAuthenticated(telegramId);
    
    if (isAuthenticated) {
      await showLinkedAccount(ctx);
    } else {
      await showLinkInstructions(ctx);
    }
    
  } catch (error) {
    logger.error('Error showing link menu:', error);
    await ctx.reply('❌ Ошибка при загрузке меню подключения');
  }
}

async function showLinkedAccount(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const response = await apiService.getCurrentUser();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить данные аккаунта');
      return;
    }

    const user: User = response.data.user;
    
    const linkedMessage = `
🔗 Подключенный аккаунт:

👤 Информация:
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
• /link disconnect - Отключить аккаунт
• /link change - Сменить аккаунт
• /link refresh - Обновить токен
    `;
    
    await ctx.reply(linkedMessage.trim());
  } catch (error) {
    logger.error('Error showing linked account:', error);
    await ctx.reply('❌ Ошибка при загрузке данных аккаунта');
  }
}

async function showLinkInstructions(ctx: Context): Promise<void> {
  const instructionsMessage = `
🔗 Подключение аккаунта:

📧 Для подключения отправьте ваш email:
/link email [ваш_email]

Пример:
/link email user@example.com

⚠️ Важно:
• Email должен быть зарегистрирован в системе
• После отправки email вы получите код подтверждения
• Введите код для завершения подключения

🔐 Альтернативные способы:
• /link code [код] - Подключение по коду
• /link token [токен] - Подключение по токену

💡 Если у вас нет аккаунта, зарегистрируйтесь на сайте
    `;
  
  await ctx.reply(instructionsMessage.trim());
}

async function handleLinkAction(ctx: Context, action: string, args: string[]): Promise<void> {
  try {
    switch (action.toLowerCase()) {
      case 'email':
        await linkByEmail(ctx, args);
        break;
      case 'code':
        await linkByCode(ctx, args);
        break;
      case 'token':
        await linkByToken(ctx, args);
        break;
      case 'disconnect':
        await disconnectAccount(ctx);
        break;
      case 'change':
        await changeAccount(ctx);
        break;
      case 'refresh':
        await refreshToken(ctx);
        break;
      case 'status':
        await showLinkStatus(ctx);
        break;
      default:
        await ctx.reply('❌ Неизвестное действие. Используйте /link для справки.');
    }
  } catch (error) {
    logger.error('Error handling link action:', error);
    await ctx.reply('❌ Ошибка при выполнении действия');
  }
}

async function linkByEmail(ctx: Context, args: string[]): Promise<void> {
  try {
    if (args.length === 0) {
      await ctx.reply('❌ Укажите email. Пример: /link email user@example.com');
      return;
    }

    const email = args[0];
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    // Проверяем формат email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      await ctx.reply('❌ Неверный формат email');
      return;
    }

    await ctx.reply('📧 Отправляем код подтверждения на ваш email...');

    const response = await apiService.sendLinkCode({
      email: email,
      telegramId: telegramId
    });

    if (response.success) {
      await ctx.reply(`
✅ Код подтверждения отправлен!

📧 Email: ${email}
📱 Telegram ID: ${telegramId}

💡 Для завершения подключения введите код:
/link code [код]

Пример:
/link code 123456
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Не удалось отправить код'}`);
    }
  } catch (error) {
    logger.error('Error linking by email:', error);
    await ctx.reply('❌ Ошибка при отправке кода подтверждения');
  }
}

async function linkByCode(ctx: Context, args: string[]): Promise<void> {
  try {
    if (args.length === 0) {
      await ctx.reply('❌ Укажите код. Пример: /link code 123456');
      return;
    }

    const code = args[0];
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    // Проверяем формат кода
    if (!/^\d{6}$/.test(code)) {
      await ctx.reply('❌ Код должен состоять из 6 цифр');
      return;
    }

    await ctx.reply('🔐 Проверяем код подтверждения...');

    const response = await apiService.verifyLinkCode({
      code: code,
      telegramId: telegramId
    });

    if (response.success && response.data) {
      const user: User = response.data.user;
      
      await ctx.reply(`
✅ Аккаунт успешно подключен!

👤 Добро пожаловать, ${user.firstName}!
📧 Email: ${user.email}
🔗 Telegram: @${ctx.from?.username || 'Не указан'}

💡 Теперь вы можете использовать все команды бота:
• /start - Главное меню
• /profile - Ваш профиль
• /analytics - Аналитика
• /orders - Заказы
• /inventory - Остатки
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Неверный код'}`);
    }
  } catch (error) {
    logger.error('Error linking by code:', error);
    await ctx.reply('❌ Ошибка при проверке кода');
  }
}

async function linkByToken(ctx: Context, args: string[]): Promise<void> {
  try {
    if (args.length === 0) {
      await ctx.reply('❌ Укажите токен. Пример: /link token your_token_here');
      return;
    }

    const token = args[0];
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    await ctx.reply('🔐 Проверяем токен...');

    const response = await apiService.linkByToken({
      token: token,
      telegramId: telegramId
    });

    if (response.success && response.data) {
      const user: User = response.data.user;
      
      await ctx.reply(`
✅ Аккаунт подключен по токену!

👤 Добро пожаловать, ${user.firstName}!
📧 Email: ${user.email}
🔗 Telegram: @${ctx.from?.username || 'Не указан'}

💡 Токен успешно привязан к вашему Telegram аккаунту
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Неверный токен'}`);
    }
  } catch (error) {
    logger.error('Error linking by token:', error);
    await ctx.reply('❌ Ошибка при проверке токена');
  }
}

async function disconnectAccount(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    await ctx.reply('🔓 Отключаем аккаунт...');

    const response = await apiService.disconnectTelegram({
      telegramId: telegramId
    });

    if (response.success) {
      await ctx.reply(`
✅ Аккаунт отключен!

📱 Telegram ID: ${telegramId}
🔓 Статус: Отключен

💡 Для повторного подключения используйте:
/link email [ваш_email]
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Не удалось отключить аккаунт'}`);
    }
  } catch (error) {
    logger.error('Error disconnecting account:', error);
    await ctx.reply('❌ Ошибка при отключении аккаунта');
  }
}

async function changeAccount(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    await ctx.reply('🔄 Смена аккаунта...');

    const response = await apiService.disconnectTelegram({
      telegramId: telegramId
    });
    
    if (response.success) {
      await ctx.reply(`
✅ Текущий аккаунт отключен!

💡 Для подключения нового аккаунта используйте:
/link email [новый_email]

Пример:
/link email newuser@example.com
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Не удалось отключить аккаунт'}`);
    }
  } catch (error) {
    logger.error('Error changing account:', error);
    await ctx.reply('❌ Ошибка при смене аккаунта');
  }
}

async function refreshToken(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    await ctx.reply('🔄 Обновляем токен...');

    const response = await apiService.refreshTelegramToken({
      telegramId: telegramId
    });

    if (response.success && response.data) {
      await ctx.reply(`
✅ Токен обновлен!

🔐 Новый токен: ${response.data.token}
⏰ Действителен до: ${new Date(response.data.expiresAt).toLocaleString('ru-RU')}

💡 Токен автоматически обновится при следующем использовании
      `);
    } else {
      await ctx.reply(`❌ Ошибка: ${response.message || 'Не удалось обновить токен'}`);
    }
  } catch (error) {
    logger.error('Error refreshing token:', error);
    await ctx.reply('❌ Ошибка при обновлении токена');
  }
}

async function showLinkStatus(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const isAuthenticated = await UserService.isUserAuthenticated(telegramId);
    
    if (isAuthenticated) {
      const response = await apiService.getCurrentUser();
      
      if (response.success && response.data) {
        const user: User = response.data.user;
        
        const statusMessage = `
📊 Статус подключения:

✅ Подключен:
• Telegram ID: ${telegramId}
• Email: ${user.email}
• Имя: ${user.firstName} ${user.lastName}
• Роль: ${getRoleLabel(user.role)}
• Статус: ${getStatusLabel(user.status)}

🔐 Аутентификация:
• Тип: ${getAuthTypeLabel(user.authType)}
• Email подтверждён: ${user.isEmailVerified ? '✅' : '❌'}
• Telegram подключен: ${user.isTelegramVerified ? '✅' : '❌'}

⏰ Активность:
• Создан: ${new Date(user.createdAt).toLocaleDateString('ru-RU')}
• Последний вход: ${user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('ru-RU') : 'Неизвестно'}
        `;
        
        await ctx.reply(statusMessage.trim());
      } else {
        await ctx.reply('❌ Не удалось загрузить данные аккаунта');
      }
    } else {
      await ctx.reply(`
❌ Не подключен:
• Telegram ID: ${telegramId}
• Статус: Не авторизован

💡 Для подключения используйте:
/link email [ваш_email]
      `);
    }
  } catch (error) {
    logger.error('Error showing link status:', error);
    await ctx.reply('❌ Ошибка при загрузке статуса подключения');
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