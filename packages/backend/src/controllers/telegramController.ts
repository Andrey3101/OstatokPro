import { Request, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../database/connection';
import { config } from '../config';
import { signAccessToken } from '../utils/tokens';
import { sendTelegramMessage } from '../services/notificationService';

const LINK_TOKEN_TTL_MS = 15 * 60 * 1000;
const sha256 = (v: string) => crypto.createHash('sha256').update(v).digest('hex');

/**
 * Привязка Telegram:
 *  1) веб (авторизованный пользователь) получает одноразовую ссылку t.me/<bot>?start=<token>;
 *  2) бот вызывает /bot/link с токеном и telegramId (заголовок X-Bot-Secret);
 *  3) для команд бот получает короткоживущий access-токен через /bot/session.
 * Вход «по email» без пароля, как было раньше, удалён: он позволял захватить чужой аккаунт.
 */
export const telegramController = {
  async createLinkToken(req: Request, res: Response) {
    const token = crypto.randomBytes(24).toString('base64url');
    await prisma.user.update({
      where: { id: req.user!.userId },
      data: { telegramLinkToken: sha256(token), telegramLinkTokenExpiresAt: new Date(Date.now() + LINK_TOKEN_TTL_MS) },
    });
    const deepLink = config.bot.username ? `https://t.me/${config.bot.username}?start=${token}` : null;
    return res.json({ success: true, data: { token, deepLink, expiresInSeconds: LINK_TOKEN_TTL_MS / 1000 } });
  },

  async status(req: Request, res: Response) {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { telegramConnected: true, telegramUsername: true, telegramNotificationsEnabled: true, telegramLinkedAt: true },
    });
    return res.json({ success: true, data: user });
  },

  async toggleNotifications(req: Request, res: Response) {
    const parsed = z.object({ enabled: z.boolean() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: 'enabled: boolean обязателен' } });
    await prisma.user.update({ where: { id: req.user!.userId }, data: { telegramNotificationsEnabled: parsed.data.enabled } });
    return res.json({ success: true, data: { enabled: parsed.data.enabled } });
  },

  async unlink(req: Request, res: Response) {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { telegramId: true } });
    await prisma.user.update({
      where: { id: req.user!.userId },
      data: { telegramId: null, telegramUsername: null, telegramConnected: false, telegramNotificationsEnabled: false },
    });
    if (user?.telegramId) {
      await prisma.telegramLinkHistory.create({ data: { userId: req.user!.userId, telegramId: user.telegramId, action: 'UNLINK' } });
    }
    return res.json({ success: true, data: { message: 'Telegram отвязан' } });
  },

  async sendTest(req: Request, res: Response) {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { telegramId: true } });
    if (!user?.telegramId) return res.status(400).json({ success: false, error: { message: 'Telegram не привязан' } });
    const ok = await sendTelegramMessage(user.telegramId, '✅ Тестовое уведомление OstatokPro');
    return res.json({ success: ok, data: { delivered: ok } });
  },

  /** [бот] Завершение привязки по одноразовому токену. */
  async botLink(req: Request, res: Response) {
    const parsed = z
      .object({ token: z.string().min(10), telegramId: z.union([z.string(), z.number()]).transform(String), username: z.string().optional() })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: 'Некорректные данные' } });
    const { token, telegramId, username } = parsed.data;

    const user = await prisma.user.findFirst({
      where: { telegramLinkToken: sha256(token), telegramLinkTokenExpiresAt: { gt: new Date() } },
      select: { id: true, name: true },
    });
    if (!user) return res.status(400).json({ success: false, error: { message: 'Ссылка недействительна или устарела', code: 'INVALID_LINK_TOKEN' } });

    // Один Telegram — один аккаунт: отвязываем от предыдущего владельца
    await prisma.user.updateMany({
      where: { telegramId, NOT: { id: user.id } },
      data: { telegramId: null, telegramConnected: false, telegramNotificationsEnabled: false },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: {
        telegramId,
        telegramUsername: username ?? null,
        telegramConnected: true,
        telegramNotificationsEnabled: true,
        telegramLinkedAt: new Date(),
        telegramLinkToken: null,
        telegramLinkTokenExpiresAt: null,
      },
    });
    await prisma.telegramLinkHistory.create({ data: { userId: user.id, telegramId, telegramUsername: username ?? null, action: 'LINK' } });
    return res.json({ success: true, data: { name: user.name } });
  },

  /** [бот] Короткоживущий access-токен для привязанного Telegram-пользователя. */
  async botSession(req: Request, res: Response) {
    const telegramId = String(req.body?.telegramId ?? '');
    if (!telegramId) return res.status(400).json({ success: false, error: { message: 'telegramId обязателен' } });
    const user = await prisma.user.findFirst({
      where: { telegramId, telegramConnected: true, status: 'ACTIVE' },
      select: { id: true, email: true, companyId: true, role: true, name: true },
    });
    if (!user) return res.status(404).json({ success: false, error: { message: 'Аккаунт не привязан', code: 'NOT_LINKED' } });
    const accessToken = signAccessToken({ userId: user.id, email: user.email, companyId: user.companyId, role: user.role });
    return res.json({ success: true, data: { accessToken, user: { id: user.id, name: user.name } } });
  },

  /** [бот] Отвязка из бота (/unlink). */
  async botUnlink(req: Request, res: Response) {
    const telegramId = String(req.body?.telegramId ?? '');
    const result = await prisma.user.updateMany({
      where: { telegramId },
      data: { telegramId: null, telegramConnected: false, telegramNotificationsEnabled: false },
    });
    return res.json({ success: true, data: { unlinked: result.count } });
  },
};

export default telegramController;
