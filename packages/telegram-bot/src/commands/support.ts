import { Context } from 'telegraf';
import { apiService } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';

export async function supportCommand(ctx: Context): Promise<void> {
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
      await ctx.reply('🔐 Для доступа к поддержке необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
      return;
    }

    const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    const args = text.split(' ').slice(1);
    
    if (args.length > 0) {
      const action = args[0];
      await handleSupportAction(ctx, action, args.slice(1));
    } else {
      await showSupportMenu(ctx);
    }
    
  } catch (error) {
    logger.error('Error in support command:', error);
    await ctx.reply('❌ Произошла ошибка при получении поддержки.');
  }
}

async function showSupportMenu(ctx: Context): Promise<void> {
  try {
    const supportMessage = `
🆘 Служба поддержки:

📞 Контакты:
• Email: support@ostatokpro.com
• Телефон: +7 (800) 555-0123
• Часы работы: Пн-Пт 9:00-18:00 МСК

📋 Категории обращений:
• /support technical - Технические проблемы
• /support billing - Вопросы по оплате
• /support feature - Предложения функций
• /support bug - Сообщить об ошибке
• /support account - Проблемы с аккаунтом

📚 Полезные ссылки:
• Документация: docs.ostatokpro.com
• FAQ: help.ostatokpro.com
• Видеоуроки: youtube.com/ostatokpro

💡 Для создания обращения используйте команды выше
    `;
    
    await ctx.reply(supportMessage.trim());
  } catch (error) {
    logger.error('Error showing support menu:', error);
    await ctx.reply('❌ Ошибка при загрузке меню поддержки');
  }
}

async function handleSupportAction(ctx: Context, action: string, args: string[]): Promise<void> {
  try {
    switch (action.toLowerCase()) {
      case 'technical':
        await showTechnicalSupport(ctx);
        break;
      case 'billing':
        await showBillingSupport(ctx);
        break;
      case 'feature':
        await showFeatureRequest(ctx);
        break;
      case 'bug':
        await showBugReport(ctx);
        break;
      case 'account':
        await showAccountSupport(ctx);
        break;
      case 'ticket':
        await showTicketStatus(ctx, args);
        break;
      default:
        await ctx.reply('❌ Неизвестное действие. Используйте /support для справки.');
    }
  } catch (error) {
    logger.error('Error handling support action:', error);
    await ctx.reply('❌ Ошибка при выполнении действия');
  }
}

async function showTechnicalSupport(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getSystemStatus();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить статус системы');
      return;
    }

    const status = response.data;
    
    const technicalMessage = `
🔧 Техническая поддержка:

📊 Статус системы:
• API: ${status.apiStatus === 'healthy' ? '✅' : '❌'}
• База данных: ${status.databaseStatus === 'healthy' ? '✅' : '❌'}
• Redis: ${status.redisStatus === 'healthy' ? '✅' : '❌'}
• Внешние API: ${status.externalApisStatus === 'healthy' ? '✅' : '❌'}

⚠️ Известные проблемы:
${status.knownIssues.length > 0 ? 
  status.knownIssues.map(issue => `• ${issue.title}: ${issue.description}`).join('\n') : 
  '• Нет известных проблем'}

🛠️ Для создания тикета отправьте:
/support technical [описание_проблемы]

Пример:
/support technical Не могу войти в систему
/support technical Ошибка при синхронизации
    `;
    
    await ctx.reply(technicalMessage.trim());
  } catch (error) {
    logger.error('Error showing technical support:', error);
    await ctx.reply('❌ Ошибка при загрузке технической поддержки');
  }
}

async function showBillingSupport(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getBillingInfo();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить информацию о биллинге');
      return;
    }

    const billing = response.data;
    
    const billingMessage = `
💳 Поддержка по биллингу:

📋 Текущий план:
• План: ${billing.currentPlan}
• Статус: ${billing.status}
• Следующий платеж: ${new Date(billing.nextPaymentDate).toLocaleDateString('ru-RU')}
• Сумма: ${billing.amount} ₽

📊 Использование:
• Пользователей: ${billing.usersUsed}/${billing.usersLimit}
• Товаров: ${billing.productsUsed}/${billing.productsLimit}
• Хранилище: ${billing.storageUsed}GB/${billing.storageLimit}GB

💳 Способы оплаты:
• Банковская карта: ${billing.cardEnabled ? '✅' : '❌'}
• СБП: ${billing.sbpEnabled ? '✅' : '❌'}
• Счет: ${billing.invoiceEnabled ? '✅' : '❌'}

💡 Для создания тикета отправьте:
/support billing [описание_вопроса]

Пример:
/support billing Не могу изменить план
/support billing Ошибка при оплате
    `;
    
    await ctx.reply(billingMessage.trim());
  } catch (error) {
    logger.error('Error showing billing support:', error);
    await ctx.reply('❌ Ошибка при загрузке информации о биллинге');
  }
}

async function showFeatureRequest(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getFeatureRequests();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить запросы функций');
      return;
    }

    const features = response.data;
    
    const featureMessage = `
💡 Запросы функций:

📋 Популярные запросы:
${features.slice(0, 5).map((feature, index) => `
${index + 1}. ${feature.title}
   Голосов: ${feature.votes}
   Статус: ${feature.status}
   Описание: ${feature.description}
`).join('\n')}

🆕 Для создания запроса отправьте:
/support feature [название] [описание]

Пример:
/support feature Интеграция с CRM Описание интеграции с популярными CRM системами
/support feature Мобильное приложение Создание нативного мобильного приложения
    `;
    
    await ctx.reply(featureMessage.trim());
  } catch (error) {
    logger.error('Error showing feature requests:', error);
    await ctx.reply('❌ Ошибка при загрузке запросов функций');
  }
}

async function showBugReport(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getBugReports();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить отчеты об ошибках');
      return;
    }

    const bugs = response.data;
    
    const bugMessage = `
🐛 Отчеты об ошибках:

📋 Последние ошибки:
${bugs.slice(0, 5).map((bug, index) => `
${index + 1}. ${bug.title}
   Статус: ${bug.status}
   Приоритет: ${bug.priority}
   Дата: ${new Date(bug.createdAt).toLocaleDateString('ru-RU')}
`).join('\n')}

🚨 Для создания отчета отправьте:
/support bug [название] [описание] [шаги_воспроизведения]

Пример:
/support bug Ошибка входа Описание ошибки Шаги для воспроизведения
/support bug Не работает синхронизация Описание проблемы Шаги для воспроизведения
    `;
    
    await ctx.reply(bugMessage.trim());
  } catch (error) {
    logger.error('Error showing bug reports:', error);
    await ctx.reply('❌ Ошибка при загрузке отчетов об ошибках');
  }
}

async function showAccountSupport(ctx: Context): Promise<void> {
  try {
    const telegramId = ctx.from?.id.toString();
    if (!telegramId) return;

    const response = await apiService.getCurrentUser();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось загрузить данные аккаунта');
      return;
    }

    const user = response.data.user;
    
    const accountMessage = `
👤 Поддержка аккаунта:

📝 Информация об аккаунте:
• ID: ${user.id}
• Email: ${user.email}
• Роль: ${getRoleLabel(user.role)}
• Статус: ${getStatusLabel(user.status)}
• Создан: ${new Date(user.createdAt).toLocaleDateString('ru-RU')}

🔐 Проблемы с доступом:
• Забыли пароль: /support account password
• Заблокирован аккаунт: /support account blocked
• Не работает вход: /support account login
• Изменить данные: /support account update

💡 Для создания тикета отправьте:
/support account [тип_проблемы] [описание]

Пример:
/support account password Не могу восстановить пароль
/support account login Ошибка при входе в систему
    `;
    
    await ctx.reply(accountMessage.trim());
  } catch (error) {
    logger.error('Error showing account support:', error);
    await ctx.reply('❌ Ошибка при загрузке поддержки аккаунта');
  }
}

async function showTicketStatus(ctx: Context, args: string[]): Promise<void> {
  try {
    if (args.length === 0) {
      await ctx.reply('❌ Укажите номер тикета. Пример: /support ticket TICKET-123');
      return;
    }

    const ticketNumber = args[0];
    const response = await apiService.getTicketStatus(ticketNumber);
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось найти тикет');
      return;
    }

    const ticket = response.data;
    
    const ticketMessage = `
🎫 Статус тикета ${ticket.number}:

📋 Основная информация:
• Тема: ${ticket.subject}
• Статус: ${ticket.status}
• Приоритет: ${ticket.priority}
• Категория: ${ticket.category}

⏰ Временные метки:
• Создан: ${new Date(ticket.createdAt).toLocaleDateString('ru-RU')}
• Обновлен: ${new Date(ticket.updatedAt).toLocaleDateString('ru-RU')}
• Последний ответ: ${ticket.lastResponseAt ? new Date(ticket.lastResponseAt).toLocaleDateString('ru-RU') : 'Нет ответов'}

💬 Последние сообщения:
${ticket.messages.slice(-3).map(msg => `
• ${msg.author}: ${msg.content.substring(0, 100)}${msg.content.length > 100 ? '...' : ''}
`).join('\n')}

💡 Для ответа отправьте:
/support ticket ${ticket.number} [сообщение]
    `;
    
    await ctx.reply(ticketMessage.trim());
  } catch (error) {
    logger.error('Error showing ticket status:', error);
    await ctx.reply('❌ Ошибка при загрузке статуса тикета');
  }
}

// Helper functions
function getRoleLabel(role: any): string { // Changed type to any as UserRole is removed
  const roleLabels: Record<any, string> = { // Changed type to any
    [1]: 'Администратор', // Assuming ADMIN is 1
    [2]: 'Менеджер', // Assuming MANAGER is 2
    [3]: 'Оператор', // Assuming OPERATOR is 3
    [4]: 'Наблюдатель' // Assuming VIEWER is 4
  };
  return roleLabels[role] || role;
}

function getStatusLabel(status: any): string { // Changed type to any as UserStatus is removed
  const statusLabels: Record<any, string> = { // Changed type to any
    [1]: 'Активен', // Assuming ACTIVE is 1
    [2]: 'Неактивен', // Assuming INACTIVE is 2
    [3]: 'Приостановлен', // Assuming SUSPENDED is 3
    [4]: 'Удалён' // Assuming DELETED is 4
  };
  return statusLabels[status] || status;
} 