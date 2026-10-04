import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../database/connection';

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  marketplace: z.enum(['WILDBERRIES', 'OZON', 'YANDEX_MARKET']).optional(),
  status: z.string().optional(),
  search: z.string().trim().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

/**
 * Заказы импортируются из маркетплейсов синхронизацией. Ручное создание/правка
 * заказов не поддерживается, чтобы не расходиться с данными площадок.
 */
export const orderController = {
  async list(req: Request, res: Response) {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return res.status(400).json({ success: false, error: { message: 'Некорректные параметры', details: q.error.issues } });
    const { page, limit, marketplace, status, search, from, to } = q.data;
    const where: Prisma.OrderWhereInput = {
      userId: req.user!.userId,
      ...(marketplace ? { marketplace } : {}),
      ...(status ? { status } : {}),
      ...(search ? { externalId: { contains: search, mode: 'insensitive' } } : {}),
      ...(from || to ? { orderedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.order.findMany({ where, orderBy: { orderedAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      prisma.order.count({ where }),
    ]);
    return res.json({ success: true, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  },

  async get(req: Request, res: Response) {
    const order = await prisma.order.findFirst({ where: { id: String(req.params['id']), userId: req.user!.userId } });
    return order ? res.json({ success: true, data: order }) : res.status(404).json({ success: false, error: { message: 'Заказ не найден' } });
  },
};

export default orderController;
