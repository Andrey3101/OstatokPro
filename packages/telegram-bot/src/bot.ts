import { Telegraf, Context } from 'telegraf';
import { config } from './config';
import { logger } from './logger';
import { apiErrorMessage, linkAccount, NotLinkedError, unlinkAccount, userName, userRequest } from './api';

const rub = (v: number) => `${Math.round(v).toLocaleString('ru-RU')} ₽`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const HELP = [
  '<b>OstatokPro — команды</b>',
  '/status — сводка: заказы и выручка за 30 дней, остатки',
  '/today — заказы за сегодня',
  '/stock — что скоро закончится (прогноз)',
  '/sync — синхронизировать маркетплейсы',
  '/unlink — отвязать Telegram',
  '',
  `Привязка: в веб-интерфейсе ${config.appUrl} → Профиль → «Подключить Telegram».`,
].join('\n');

const STATUS_LABEL: Record<string, string> = {
  OUT_OF_STOCK: '⛔ нет в наличии',
  CRITICAL: '🔴 закончится до поставки',
  REORDER: '🟠 пора заказывать',
};

/** Обработчик с единым поведением для непривязанных аккаунтов и ошибок API. */
const guarded =
  (fn: (ctx: Context, telegramId: number) => Promise<void>) =>
  async (ctx: Context): Promise<void> => {
    const telegramId = ctx.from?.id;
    if (!telegramId) return;
    try {
      await fn(ctx, telegramId);
    } catch (error) {
      if (error instanceof NotLinkedError) {
        await ctx.reply(`Аккаунт не привязан.\n\n${HELP}`, { parse_mode: 'HTML' });
        return;
      }
      logger.error('Ошибка команды', { error: apiErrorMessage(error) });
      await ctx.reply(`⚠️ ${apiErrorMessage(error)}`);
    }
  };

export function createBot(): Telegraf {
  const bot = new Telegraf(config.token);

  bot.start(async (ctx) => {
    const payload = ctx.payload?.trim();
    if (payload) {
      try {
        const { name } = await linkAccount(payload, ctx.from.id, ctx.from.username);
        await ctx.reply(`✅ Telegram привязан${name ? ` к аккаунту ${esc(name)}` : ''}. Уведомления включены.\n\n${HELP}`, { parse_mode: 'HTML' });
      } catch (error) {
        await ctx.reply(`❌ ${apiErrorMessage(error)}. Получите новую ссылку в веб-интерфейсе.`);
      }
      return;
    }
    await ctx.reply(`👋 Это бот сервиса OstatokPro: остатки, заказы и уведомления с Wildberries, Ozon и Яндекс Маркета.\n\n${HELP}`, {
      parse_mode: 'HTML',
    });
  });

  bot.help((ctx) => ctx.reply(HELP, { parse_mode: 'HTML' }));

  bot.command(
    'status',
    guarded(async (ctx, id) => {
      const o = await userRequest<{
        orders: number;
        revenue: number;
        revenueChangePercent: number | null;
        stock: { outOfStock: number; lowStock: number; units: number };
        integrations: number;
      }>(id, 'get', '/analytics/overview?period=month');
      const name = await userName(id);
      const change = o.revenueChangePercent === null ? '' : ` (${o.revenueChangePercent > 0 ? '+' : ''}${o.revenueChangePercent}%)`;
      await ctx.reply(
        [
          `<b>${esc(name ?? 'Ваш кабинет')}</b> — за 30 дней`,
          `Заказы: ${o.orders}, выручка: ${rub(o.revenue)}${change}`,
          `Остаток: ${o.stock.units} шт.; нет в наличии: ${o.stock.outOfStock}; заканчивается: ${o.stock.lowStock}`,
          `Подключено кабинетов: ${o.integrations}`,
        ].join('\n'),
        { parse_mode: 'HTML' },
      );
    }),
  );

  bot.command(
    'today',
    guarded(async (ctx, id) => {
      const r = await userRequest<{ orders: number; revenue: number; byMarketplace: Array<{ marketplace: string; orders: number }> }>(
        id,
        'get',
        '/analytics/report/daily',
      );
      const lines = r.byMarketplace.map((m) => `• ${m.marketplace}: ${m.orders}`);
      await ctx.reply([`Сегодня: ${r.orders} заказов на ${rub(r.revenue)}`, ...lines].join('\n'));
    }),
  );

  bot.command(
    'stock',
    guarded(async (ctx, id) => {
      const rows = await userRequest<Array<{ sku: string; name: string; available: number; daysOfStock: number; status: string; recommendedOrderQty: number }>>(
        id,
        'get',
        '/analytics/stock-forecast',
      );
      const risky = rows.filter((r) => STATUS_LABEL[r.status]).slice(0, 15);
      if (!risky.length) {
        await ctx.reply('✅ Риска out-of-stock нет.');
        return;
      }
      const text = risky.map(
        (r) =>
          `${STATUS_LABEL[r.status]} <b>${esc(r.sku)}</b> ${esc(r.name.slice(0, 40))}\n   остаток ${r.available} шт., ~${Number.isFinite(r.daysOfStock) ? r.daysOfStock : '∞'} дн., заказать ${r.recommendedOrderQty} шт.`,
      );
      await ctx.reply(['<b>Требуют внимания</b>', ...text].join('\n'), { parse_mode: 'HTML' });
    }),
  );

  bot.command(
    'sync',
    guarded(async (ctx, id) => {
      await ctx.reply('⏳ Синхронизация запущена…');
      const reports = await userRequest<Array<{ marketplace: string; ordersImported: number; stocksPushed: number; errors: string[] }>>(
        id,
        'post',
        '/marketplace/sync-all',
      );
      const lines = reports.map(
        (r) => `${r.errors.length ? '⚠️' : '✅'} ${r.marketplace}: заказов ${r.ordersImported}, выгружено остатков ${r.stocksPushed}${r.errors.length ? `, ошибок ${r.errors.length}` : ''}`,
      );
      await ctx.reply(lines.length ? lines.join('\n') : 'Нет подключённых кабинетов.');
    }),
  );

  bot.command('unlink', async (ctx) => {
    try {
      const n = await unlinkAccount(ctx.from.id);
      await ctx.reply(n ? 'Telegram отвязан. Уведомления больше не придут.' : 'Этот Telegram не был привязан.');
    } catch (error) {
      await ctx.reply(`⚠️ ${apiErrorMessage(error)}`);
    }
  });

  bot.on('message', (ctx) => ctx.reply('Не понимаю. Список команд — /help'));

  bot.catch((error, ctx) => {
    logger.error('Необработанная ошибка бота', { error: (error as Error).message, update: ctx.updateType });
  });
  return bot;
}
