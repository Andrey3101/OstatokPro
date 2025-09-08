import { Context } from 'telegraf';
import { apiService } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';
// import { Marketplace } from '@ostatokpro/shared'; // Удаляем неиспользуемый импорт

// Local lightweight types to avoid external dependency
type SyncType = 'full' | 'incremental' | 'products' | 'orders' | 'inventory';
type SyncStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
type MarketplaceStatus = 'ACTIVE' | 'INACTIVE' | 'ERROR' | 'SYNCING';

export async function syncCommand(ctx: Context): Promise<void> {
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
      await ctx.reply('🔐 Для доступа к синхронизации необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
      return;
    }

    const message = (ctx.message && 'text' in ctx.message) ? ctx.message.text as string : '';
    const args = message.split(' ').slice(1);
    
    if (args.length > 0) {
      const action = args[0];
      await handleSyncAction(ctx, action, args.slice(1));
    } else {
      await showSyncStatus(ctx);
    }
    
  } catch (error) {
    logger.error('Error in sync command:', error);
    await ctx.reply('❌ Произошла ошибка при синхронизации.');
  }
}

async function showSyncStatus(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getSyncStatus();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить статус синхронизации');
      return;
    }

    const syncStatus = response.data;
    
    const statusMessage = `
🔄 Статус синхронизации:

📊 Общий статус:
• Последняя синхронизация: ${new Date(syncStatus.lastSyncAt).toLocaleString('ru-RU')}
• Статус: ${getSyncStatusLabel(syncStatus.status)}
• Прогресс: ${syncStatus.progress}%
• Ошибок: ${syncStatus.errorCount}

🏪 Маркетплейсы:
${syncStatus.marketplaces.map(marketplace => `
• ${marketplace.name}:
  Статус: ${getMarketplaceStatusLabel(marketplace.status)}
  Последняя синхронизация: ${new Date(marketplace.lastSyncAt).toLocaleString('ru-RU')}
  Товаров: ${marketplace.productsCount}
  Заказов: ${marketplace.ordersCount}
`).join('\n')}

📈 Статистика:
• Всего товаров: ${syncStatus.totalProducts}
• Всего заказов: ${syncStatus.totalOrders}
• Обновлено сегодня: ${syncStatus.updatedToday}
• Ошибок сегодня: ${syncStatus.errorsToday}

💡 Команды:
• /sync start - Запустить синхронизацию
• /sync stop - Остановить синхронизацию
• /sync status - Подробный статус
• /sync errors - Посмотреть ошибки
    `;

    await ctx.reply(statusMessage.trim());
  } catch (error) {
    logger.error('Error showing sync status:', error);
    await ctx.reply('❌ Ошибка при загрузке статуса синхронизации');
  }
}

async function handleSyncAction(ctx: Context, action: string, args: string[]): Promise<void> {
  try {
    switch (action.toLowerCase()) {
      case 'start':
        await startSync(ctx, args);
        break;
      case 'stop':
        await stopSync(ctx);
        break;
      case 'status':
        await showDetailedStatus(ctx);
        break;
      case 'errors':
        await showSyncErrors(ctx);
        break;
      case 'force':
        await forceSync(ctx, args);
        break;
      case 'schedule':
        await showSyncSchedule(ctx);
        break;
      default:
        await ctx.reply('❌ Неизвестное действие. Используйте /sync для справки.');
    }
  } catch (error) {
    logger.error('Error handling sync action:', error);
    await ctx.reply('❌ Ошибка при выполнении действия');
  }
}

async function startSync(ctx: Context, args: string[]): Promise<void> {
  try {
    const syncType = args[0] || 'full';
    const marketplace = args[1];
    
    const response = await apiService.startSync({
      type: syncType as SyncType,
      marketplace: marketplace
    });
    
    if (!response.success) {
      await ctx.reply('❌ Не удалось запустить синхронизацию');
      return;
    }

    const syncResult: any = response.data;
    
    const startMessage = `
🚀 Синхронизация запущена:

📋 Параметры:
• Тип: ${getSyncTypeLabel(syncResult.type)}
• Маркетплейс: ${syncResult.marketplace || 'Все'}
• ID задачи: ${syncResult.taskId}

⏱️ Прогресс:
• Статус: ${getSyncStatusLabel(syncResult.status)}
• Прогресс: ${syncResult.progress}%
• Обработано: ${syncResult.processedItems}
• Всего: ${syncResult.totalItems}

💡 Для отслеживания используйте:
/sync status
    `;
    
    await ctx.reply(startMessage.trim());
  } catch (error) {
    logger.error('Error starting sync:', error);
    await ctx.reply('❌ Ошибка при запуске синхронизации');
  }
}

async function stopSync(ctx: Context): Promise<void> {
  try {
    const response = await apiService.stopSync();
    
    if (!response.success) {
      await ctx.reply('❌ Не удалось остановить синхронизацию');
      return;
    }

    await ctx.reply('⏹️ Синхронизация остановлена');
  } catch (error) {
    logger.error('Error stopping sync:', error);
    await ctx.reply('❌ Ошибка при остановке синхронизации');
  }
}

async function showDetailedStatus(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getSyncStatus();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить детальный статус');
      return;
    }

    const detailedStatus: any = response.data;
    
    const detailedMessage = `
📊 Детальный статус синхронизации:

🔄 Активные задачи:
${detailedStatus.activeTasks.length > 0 ? 
  detailedStatus.activeTasks.map(task => `
• ${task.type} - ${task.marketplace}:
  Прогресс: ${task.progress}%
  Обработано: ${task.processed}/${task.total}
  Время: ${task.duration} сек.
  Статус: ${getSyncStatusLabel(task.status)}
`).join('\n') : 
  '• Нет активных задач'}

📈 Статистика за день:
• Запусков: ${detailedStatus.dailyStats.runs}
• Успешных: ${detailedStatus.dailyStats.successful}
• Ошибок: ${detailedStatus.dailyStats.errors}
• Среднее время: ${detailedStatus.dailyStats.averageDuration} сек.

⚠️ Последние ошибки:
${detailedStatus.recentErrors.slice(0, 3).map(error => `
• ${error.marketplace}: ${error.message}
  Время: ${new Date(error.timestamp).toLocaleString('ru-RU')}
`).join('\n')}

💡 Для принудительной синхронизации:
/sync force [тип] [маркетплейс]
    `;
    
    await ctx.reply(detailedMessage.trim());
  } catch (error) {
    logger.error('Error showing detailed status:', error);
    await ctx.reply('❌ Ошибка при загрузке детального статуса');
  }
}

async function showSyncErrors(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getSyncErrors();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить ошибки синхронизации');
      return;
    }

    const errors = response.data;
    
    if (errors.length === 0) {
      await ctx.reply('✅ Ошибок синхронизации не найдено');
      return;
    }

    const errorsMessage = `
⚠️ Ошибки синхронизации:

${errors.slice(0, 5).map((error, index) => `
${index + 1}. ${error.marketplace} - ${error.type}:
   Ошибка: ${error.message}
   Время: ${new Date(error.timestamp).toLocaleString('ru-RU')}
   Статус: ${error.resolved ? '✅ Решена' : '❌ Не решена'}
`).join('\n')}

📊 Статистика ошибок:
• Всего ошибок: ${errors.length}
• Не решено: ${errors.filter(e => !e.resolved).length}
• Решено: ${errors.filter(e => e.resolved).length}

💡 Для решения ошибок обратитесь в поддержку:
/support technical
    `;
    
    await ctx.reply(errorsMessage.trim());
  } catch (error) {
    logger.error('Error showing sync errors:', error);
    await ctx.reply('❌ Ошибка при загрузке ошибок синхронизации');
  }
}

async function forceSync(ctx: Context, args: string[]): Promise<void> {
  try {
    const syncType = args[0] || 'full';
    const marketplace = args[1];
    
    const response = await apiService.forceSync({
      type: syncType as SyncType,
      marketplace: marketplace
    });
    
    if (!response.success) {
      await ctx.reply('❌ Не удалось запустить принудительную синхронизацию');
      return;
    }

    await ctx.reply(`🚀 Принудительная синхронизация запущена: ${syncType}${marketplace ? ` для ${marketplace}` : ''}`);
  } catch (error) {
    logger.error('Error forcing sync:', error);
    await ctx.reply('❌ Ошибка при запуске принудительной синхронизации');
  }
}

async function showSyncSchedule(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getSyncSchedule();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить расписание синхронизации');
      return;
    }

    const schedule = response.data;
    
    const scheduleMessage = `
📅 Расписание синхронизации:

⏰ Автоматическая синхронизация:
• Статус: ${schedule.enabled ? '✅ Включена' : '❌ Отключена'}
• Частота: ${schedule.frequency}
• Следующий запуск: ${new Date(schedule.nextRun).toLocaleString('ru-RU')}

🏪 По маркетплейсам:
${schedule.marketplaces.map(mp => `
• ${mp.name}:
  Частота: ${mp.frequency}
  Последний запуск: ${new Date(mp.lastRun).toLocaleString('ru-RU')}
  Следующий запуск: ${new Date(mp.nextRun).toLocaleString('ru-RU')}
  Статус: ${getMarketplaceStatusLabel(mp.status)}
`).join('\n')}

⚙️ Настройки:
• Параллельные задачи: ${schedule.maxConcurrentTasks}
• Таймаут задачи: ${schedule.taskTimeout} сек.
• Retry попытки: ${schedule.retryAttempts}

💡 Для изменения расписания используйте веб-интерфейс
    `;
    
    await ctx.reply(scheduleMessage.trim());
  } catch (error) {
    logger.error('Error showing sync schedule:', error);
    await ctx.reply('❌ Ошибка при загрузке расписания синхронизации');
  }
}

// Helper functions
function getSyncStatusLabel(status: SyncStatus): string {
  const statusLabels: Record<SyncStatus, string> = {
    PENDING: '⏳ Ожидает',
    RUNNING: '🔄 Выполняется',
    COMPLETED: '✅ Завершена',
    FAILED: '❌ Ошибка',
    CANCELLED: '⏹️ Отменена'
  };
  return statusLabels[status] ?? status;
}

function getSyncTypeLabel(type: SyncType): string {
  const typeLabels: Record<SyncType, string> = {
    full: 'Полная',
    incremental: 'Инкрементальная',
    products: 'Товары',
    orders: 'Заказы',
    inventory: 'Остатки'
  };
  return typeLabels[type] ?? type;
}

function getMarketplaceStatusLabel(status: MarketplaceStatus): string {
  const statusLabels: Record<MarketplaceStatus, string> = {
    ACTIVE: '✅ Активен',
    INACTIVE: '❌ Неактивен',
    ERROR: '⚠️ Ошибка',
    SYNCING: '🔄 Синхронизация'
  };
  return statusLabels[status] ?? status;
}