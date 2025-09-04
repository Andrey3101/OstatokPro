import { Context } from 'telegraf';
import { config } from '../config';

export async function startCommand(ctx: Context): Promise<void> {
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
    console.error('Error in start command:', error);
    await ctx.reply('Произошла ошибка при запуске бота.');
  }
} 