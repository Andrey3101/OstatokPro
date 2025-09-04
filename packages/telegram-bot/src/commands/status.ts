import { Context } from 'telegraf';
import { apiService } from '../services/apiClient';
import { UserService } from '../services/userService';
import { logger } from '../utils/logger';
import { 
  SystemStatus,
  ServiceStatus,
  HealthStatus,
  PerformanceMetric 
} from '@ostatokpro/shared';

export async function statusCommand(ctx: Context): Promise<void> {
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
      await ctx.reply('🔐 Для доступа к статусу необходимо авторизоваться.\n\nОтправьте ваш email для подключения аккаунта.');
      return;
    }

    const message = (ctx.message as unknown)?.text || '';
    const args = message.split(' ').slice(1);
    
    if (args.length > 0) {
      const action = args[0];
      await handleStatusAction(ctx, action, args.slice(1));
    } else {
      await showSystemStatus(ctx);
    }

  } catch (error) {
    logger.error('Error in status command:', error);
    await ctx.reply('❌ Произошла ошибка при получении статуса.');
  }
}

async function showSystemStatus(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getSystemHealth();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить статус системы');
      return;
    }

    const systemStatus: SystemStatus = response.data;
    
    const statusMessage = `
📊 Статус системы:

🟢 Общий статус: ${getHealthStatusLabel(systemStatus.overallStatus)}

🔧 Сервисы:
${systemStatus.services.map(service => `
• ${service.name}: ${getServiceStatusLabel(service.status)}
  Время ответа: ${service.responseTime}ms
  Последняя проверка: ${new Date(service.lastCheck).toLocaleString('ru-RU')}
`).join('\n')}

📈 Производительность:
• CPU: ${systemStatus.performance.cpu}%
• Память: ${systemStatus.performance.memory}%
• Диск: ${systemStatus.performance.disk}%
• Сеть: ${systemStatus.performance.network}%

⚠️ Предупреждения:
${systemStatus.warnings.length > 0 ? 
  systemStatus.warnings.map(warning => `• ${warning.message}`).join('\n') : 
  '• Нет предупреждений'}

💡 Команды:
• /status detailed - Подробный статус
• /status performance - Метрики производительности
• /status services - Статус сервисов
• /status alerts - Активные алерты
    `;
    
    await ctx.reply(statusMessage.trim());
  } catch (error) {
    logger.error('Error showing system status:', error);
    await ctx.reply('❌ Ошибка при загрузке статуса системы');
  }
}

async function handleStatusAction(ctx: Context, action: string, _args: string[]): Promise<void> {
  // Добавляем префикс _ к неиспользуемому параметру
  switch (action.toLowerCase()) {
    case 'detailed':
      await showDetailedStatus(ctx);
      break;
    case 'performance':
      await showPerformanceMetrics(ctx);
        break;
    case 'services':
      await showServicesStatus(ctx);
        break;
    case 'alerts':
      await showActiveAlerts(ctx);
        break;
    case 'uptime':
      await showUptimeStats(ctx);
        break;
    case 'errors':
      await showRecentErrors(ctx);
        break;
      default:
      await ctx.reply('❌ Неизвестное действие. Используйте: /status [detailed|performance|services|alerts|uptime|errors]');
  }
}

async function showDetailedStatus(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getDetailedSystemStatus();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить детальный статус');
      return;
    }

    const detailedStatus = response.data;

    const detailedMessage = `
📊 Детальный статус системы:

🔄 Активные процессы:
${detailedStatus.activeProcesses.length > 0 ? 
  detailedStatus.activeProcesses.map(process => `
• ${process.name} (PID: ${process.pid}):
  CPU: ${process.cpu}%
  Память: ${process.memory}MB
  Статус: ${process.status}
`).join('\n') : 
  '• Нет активных процессов'}

🗄️ База данных:
• Статус: ${getServiceStatusLabel(detailedStatus.database.status)}
• Подключения: ${detailedStatus.database.connections}/${detailedStatus.database.maxConnections}
• Размер: ${detailedStatus.database.size}GB
• Время запросов: ${detailedStatus.database.avgQueryTime}ms

🔗 Внешние API:
${detailedStatus.externalApis.map(api => `
• ${api.name}: ${getServiceStatusLabel(api.status)}
  Время ответа: ${api.responseTime}ms
  Ошибок за час: ${api.errorsPerHour}
`).join('\n')}

📊 Логи:
• Размер логов: ${detailedStatus.logs.size}MB
• Новых записей: ${detailedStatus.logs.newEntries}
• Уровень: ${detailedStatus.logs.level}
• Ротация: ${detailedStatus.logs.rotationEnabled ? '✅' : '❌'}

💡 Для просмотра метрик производительности:
/status performance
    `;

    await ctx.reply(detailedMessage.trim());
  } catch (error) {
    logger.error('Error showing detailed status:', error);
    await ctx.reply('❌ Ошибка при загрузке детального статуса');
  }
}

async function showPerformanceMetrics(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getPerformanceMetrics();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить метрики производительности');
      return;
    }

    const metrics: PerformanceMetric[] = response.data;
    
    const metricsMessage = `
📈 Метрики производительности:

⏱️ Время ответа:
• Среднее: ${metrics.find(m => m.name === 'avg_response_time')?.value || 'N/A'}ms
• 95-й перцентиль: ${metrics.find(m => m.name === 'p95_response_time')?.value || 'N/A'}ms
• 99-й перцентиль: ${metrics.find(m => m.name === 'p99_response_time')?.value || 'N/A'}ms

🔄 Пропускная способность:
• Запросов в секунду: ${metrics.find(m => m.name === 'requests_per_second')?.value || 'N/A'}
• Обработано за час: ${metrics.find(m => m.name === 'requests_per_hour')?.value || 'N/A'}
• Ошибок в час: ${metrics.find(m => m.name === 'errors_per_hour')?.value || 'N/A'}

💾 Ресурсы:
• CPU использование: ${metrics.find(m => m.name === 'cpu_usage')?.value || 'N/A'}%
• Память: ${metrics.find(m => m.name === 'memory_usage')?.value || 'N/A'}%
• Дисковое пространство: ${metrics.find(m => m.name === 'disk_usage')?.value || 'N/A'}%

📊 База данных:
• Активные подключения: ${metrics.find(m => m.name === 'db_connections')?.value || 'N/A'}
• Время запросов: ${metrics.find(m => m.name === 'db_query_time')?.value || 'N/A'}ms
• Размер БД: ${metrics.find(m => m.name === 'db_size')?.value || 'N/A'}GB

💡 Для просмотра статуса сервисов:
/status services
    `;
    
    await ctx.reply(metricsMessage.trim());
  } catch (error) {
    logger.error('Error showing performance metrics:', error);
    await ctx.reply('❌ Ошибка при загрузке метрик производительности');
  }
}

async function showServicesStatus(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getServicesStatus();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить статус сервисов');
      return;
    }

    const services = response.data;
    
    const servicesMessage = `
🔧 Статус сервисов:

🌐 Веб-сервисы:
${services.webServices.map(service => `
• ${service.name}: ${getServiceStatusLabel(service.status)}
  URL: ${service.url}
  Время ответа: ${service.responseTime}ms
  Версия: ${service.version}
`).join('\n')}

🗄️ Базы данных:
${services.databases.map(db => `
• ${db.name}: ${getServiceStatusLabel(db.status)}
  Тип: ${db.type}
  Подключения: ${db.connections}/${db.maxConnections}
  Размер: ${db.size}GB
`).join('\n')}

🔗 Внешние API:
${services.externalApis.map(api => `
• ${api.name}: ${getServiceStatusLabel(api.status)}
  Endpoint: ${api.endpoint}
  Статус: ${api.status}
  Последняя проверка: ${new Date(api.lastCheck).toLocaleString('ru-RU')}
`).join('\n')}

📱 Мобильные сервисы:
${services.mobileServices.map(service => `
• ${service.name}: ${getServiceStatusLabel(service.status)}
  Платформа: ${service.platform}
  Версия: ${service.version}
  Пользователей: ${service.activeUsers}
`).join('\n')}

💡 Для просмотра активных алертов:
/status alerts
    `;
    
    await ctx.reply(servicesMessage.trim());
  } catch (error) {
    logger.error('Error showing services status:', error);
    await ctx.reply('❌ Ошибка при загрузке статуса сервисов');
  }
}

async function showActiveAlerts(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getActiveAlerts();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить активные алерты');
      return;
    }

    const alerts = response.data;
    
    if (alerts.length === 0) {
      await ctx.reply('✅ Активных алертов нет');
      return;
    }

    const alertsMessage = `
⚠️ Активные алерты:

${alerts.map((alert, index) => `
${index + 1}. ${alert.title}
   Уровень: ${alert.severity}
   Сервис: ${alert.service}
   Описание: ${alert.description}
   Время: ${new Date(alert.createdAt).toLocaleString('ru-RU')}
   Статус: ${alert.status}
`).join('\n')}

📊 Статистика алертов:
• Всего активных: ${alerts.length}
• Критических: ${alerts.filter(a => a.severity === 'critical').length}
• Предупреждений: ${alerts.filter(a => a.severity === 'warning').length}
• Информационных: ${alerts.filter(a => a.severity === 'info').length}

💡 Для решения проблем обратитесь в поддержку:
/support technical
    `;
    
    await ctx.reply(alertsMessage.trim());
  } catch (error) {
    logger.error('Error showing active alerts:', error);
    await ctx.reply('❌ Ошибка при загрузке активных алертов');
  }
}

async function showUptimeStats(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getUptimeStats();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить статистику времени работы');
      return;
    }

    const uptimeStats = response.data;
    
    const uptimeMessage = `
⏰ Статистика времени работы:

📅 Общая статистика:
• Общее время работы: ${uptimeStats.totalUptime}
• Доступность: ${uptimeStats.availability}%
• Последний перезапуск: ${new Date(uptimeStats.lastRestart).toLocaleString('ru-RU')}
• Время работы: ${uptimeStats.currentUptime}

📊 По сервисам:
${uptimeStats.services.map(service => `
• ${service.name}:
  Доступность: ${service.availability}%
  Время работы: ${service.uptime}
  Последний сбой: ${service.lastFailure ? new Date(service.lastFailure).toLocaleString('ru-RU') : 'Нет'}
`).join('\n')}

📈 Тренды:
• За последние 24 часа: ${uptimeStats.last24Hours}%
• За последние 7 дней: ${uptimeStats.last7Days}%
• За последние 30 дней: ${uptimeStats.last30Days}%

💡 Для просмотра недавних ошибок:
/status errors
    `;
    
    await ctx.reply(uptimeMessage.trim());
  } catch (error) {
    logger.error('Error showing uptime stats:', error);
    await ctx.reply('❌ Ошибка при загрузке статистики времени работы');
  }
}

async function showRecentErrors(ctx: Context): Promise<void> {
  try {
    const response = await apiService.getRecentErrors();
    
    if (!response.success || !response.data) {
      await ctx.reply('❌ Не удалось получить недавние ошибки');
      return;
    }

    const errors = response.data;
    
    if (errors.length === 0) {
      await ctx.reply('✅ Недавних ошибок нет');
      return;
    }

    const errorsMessage = `
❌ Недавние ошибки:

${errors.slice(0, 5).map((error, index) => `
${index + 1}. ${error.type}
   Сервис: ${error.service}
   Сообщение: ${error.message}
   Время: ${new Date(error.timestamp).toLocaleString('ru-RU')}
   Статус: ${error.resolved ? '✅ Решена' : '❌ Не решена'}
`).join('\n')}

📊 Статистика ошибок:
• Всего ошибок: ${errors.length}
• Решено: ${errors.filter(e => e.resolved).length}
• Не решено: ${errors.filter(e => !e.resolved).length}
• Критических: ${errors.filter(e => e.severity === 'critical').length}

💡 Для решения проблем обратитесь в поддержку:
/support technical
    `;
    
    await ctx.reply(errorsMessage.trim());
  } catch (error) {
    logger.error('Error showing recent errors:', error);
    await ctx.reply('❌ Ошибка при загрузке недавних ошибок');
  }
}

// Helper functions
function getHealthStatusLabel(status: HealthStatus): string {
  const statusLabels: Record<HealthStatus, string> = {
    [HealthStatus.HEALTHY]: '🟢 Здоров',
    [HealthStatus.DEGRADED]: '🟡 Деградирован',
    [HealthStatus.UNHEALTHY]: '🔴 Не здоров',
    [HealthStatus.UNKNOWN]: '⚪ Неизвестен'
  };
  return statusLabels[status] || status;
}

function getServiceStatusLabel(status: ServiceStatus): string {
  const statusLabels: Record<ServiceStatus, string> = {
    [ServiceStatus.UP]: '🟢 Работает',
    [ServiceStatus.DOWN]: '🔴 Не работает',
    [ServiceStatus.DEGRADED]: '🟡 Деградирован',
    [ServiceStatus.MAINTENANCE]: '🔧 Обслуживание',
    [ServiceStatus.UNKNOWN]: '⚪ Неизвестен'
  };
  return statusLabels[status] || status;
} 