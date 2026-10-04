import { Prisma } from '@prisma/client';
import { prisma } from '../database/connection';
import { config } from '../config';
import { logger } from '../utils/logger';

/** Отправка сообщения в Telegram через Bot API (бэкенд — единственный отправитель уведомлений). */
export async function sendTelegramMessage(chatId: string, text: string): Promise<boolean> {
  if (!config.bot.token) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${config.bot.token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    if (!res.ok) logger.warn('Telegram sendMessage не выполнен', { status: res.status });
    return res.ok;
  } catch (error) {
    logger.warn('Telegram недоступен', { error: (error as Error).message });
    return false;
  }
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Уведомление пользователя: запись в ленту (веб) + Telegram, если привязан и включён.
 */
export async function notify(
  userId: string,
  n: { title: string; message: string; data?: Record<string, unknown> },
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { companyId: true, telegramId: true, telegramConnected: true, telegramNotificationsEnabled: true },
    });
    if (!user) return;
    await prisma.notification.create({
      data: {
        userId,
        companyId: user.companyId,
        type: 'PUSH',
        title: n.title,
        message: n.message,
        ...(n.data ? { data: n.data as Prisma.InputJsonValue } : {}),
      },
    });
    if (user.telegramConnected && user.telegramNotificationsEnabled && user.telegramId) {
      await sendTelegramMessage(user.telegramId, `<b>${escapeHtml(n.title)}</b>\n${escapeHtml(n.message)}`);
    }
  } catch (error) {
    logger.error('Не удалось создать уведомление', { userId, error: (error as Error).message });
  }
}
