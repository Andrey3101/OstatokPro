import { Request, Response } from 'express';
import { prisma } from '../database/connection';

const present = (n: { id: string; title: string; message: string; read: boolean; data: unknown; createdAt: Date; type: string }) => ({
  id: n.id,
  type: ((n.data as { level?: string } | null)?.level ?? 'info').toLowerCase(),
  channel: n.type,
  title: n.title,
  message: n.message,
  isRead: n.read,
  data: n.data,
  createdAt: n.createdAt,
});

export const notificationController = {
  async list(req: Request, res: Response) {
    const unreadOnly = req.query['unread'] === 'true' || req.path.endsWith('/unread');
    const limit = Math.min(Number(req.query['limit']) || 50, 200);
    const items = await prisma.notification.findMany({
      where: { userId: req.user!.userId, ...(unreadOnly ? { read: false } : {}) },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    const unread = await prisma.notification.count({ where: { userId: req.user!.userId, read: false } });
    return res.json({ success: true, data: items.map(present), meta: { unread } });
  },

  async markRead(req: Request, res: Response) {
    const r = await prisma.notification.updateMany({ where: { id: String(req.params['id']), userId: req.user!.userId }, data: { read: true } });
    return r.count ? res.json({ success: true }) : res.status(404).json({ success: false, error: { message: 'Не найдено' } });
  },

  async markAllRead(req: Request, res: Response) {
    const r = await prisma.notification.updateMany({ where: { userId: req.user!.userId, read: false }, data: { read: true } });
    return res.json({ success: true, data: { updated: r.count } });
  },

  async remove(req: Request, res: Response) {
    const r = await prisma.notification.deleteMany({ where: { id: String(req.params['id']), userId: req.user!.userId } });
    return r.count ? res.json({ success: true }) : res.status(404).json({ success: false, error: { message: 'Не найдено' } });
  },
};

export default notificationController;
