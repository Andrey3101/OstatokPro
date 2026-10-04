import { Request, Response } from 'express';
import { MarketplaceIntegration } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../database/connection';
import { encryptSecret, maskSecret } from '../utils/crypto';
import { createMarketplaceClient } from '../integrations';
import { pushStocks, syncAllForUser, syncIntegration } from '../services/marketplaceSyncService';
import { getAccess } from '../billing/access';

/** Срок жизни ключей по правилам площадок (для напоминаний о ротации). */
const KEY_TTL_DAYS: Record<string, number | undefined> = { WILDBERRIES: 180, OZON: 90, YANDEX_MARKET: undefined };

const baseSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum(['WILDBERRIES', 'OZON', 'YANDEX_MARKET']),
  /** WB: токен; Ozon: Api-Key; ЯМ: Api-Key */
  apiKey: z.string().trim().min(10),
  /** Ozon: Client-Id */
  clientId: z.string().trim().optional(),
  campaignId: z.string().trim().optional(),
  businessId: z.string().trim().optional(),
  warehouseId: z.string().trim().optional(),
  stockWeight: z.number().min(0).max(100).optional(),
  apiKeyExpiresAt: z.coerce.date().optional(),
});

const createSchema = baseSchema.superRefine((v, ctx) => {
  if (v.type === 'OZON' && !v.clientId) ctx.addIssue({ code: 'custom', path: ['clientId'], message: 'Для Ozon нужен Client-Id' });
  if (v.type === 'YANDEX_MARKET' && !v.campaignId)
    ctx.addIssue({ code: 'custom', path: ['campaignId'], message: 'Для Яндекс Маркета нужен ID кампании' });
});

const updateSchema = baseSchema.partial().omit({ type: true }).extend({ status: z.enum(['ACTIVE', 'INACTIVE']).optional() });

function present(i: MarketplaceIntegration) {
  return {
    id: i.id,
    name: i.name,
    type: i.type,
    status: i.status,
    apiKey: maskSecret(i.apiKey),
    clientId: i.type === 'OZON' ? maskSecret(i.apiSecret) : null,
    campaignId: i.campaignId,
    businessId: i.businessId,
    warehouseId: i.warehouseId,
    stockWeight: i.stockWeight,
    apiKeyExpiresAt: i.apiKeyExpiresAt,
    lastSyncAt: i.lastSyncAt,
    lastError: i.lastError,
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
  };
}

async function findOwn(req: Request): Promise<MarketplaceIntegration | null> {
  return prisma.marketplaceIntegration.findFirst({ where: { id: String(req.params['id']), userId: req.user!.userId } });
}

const notFound = (res: Response) => res.status(404).json({ success: false, error: { message: 'Интеграция не найдена' } });
const invalid = (res: Response, e: z.ZodError) =>
  res.status(400).json({ success: false, error: { message: e.issues[0]?.message ?? 'Некорректные данные', code: 'VALIDATION_ERROR', details: e.issues } });

export const marketplaceController = {
  async list(req: Request, res: Response) {
    const integrations = await prisma.marketplaceIntegration.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { links: true } } },
    });
    return res.json({
      success: true,
      data: integrations.map((i) => ({ ...present(i), linkedProducts: i._count.links })),
    });
  },

  async get(req: Request, res: Response) {
    const i = await findOwn(req);
    return i ? res.json({ success: true, data: present(i) }) : notFound(res);
  },

  async create(req: Request, res: Response) {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const v = parsed.data;
    const access = await getAccess(req.user!.userId);
    if (access.limits.integrations !== null) {
      const count = await prisma.marketplaceIntegration.count({ where: { userId: req.user!.userId } });
      if (count >= access.limits.integrations) {
        return res.status(402).json({
          success: false,
          error: { message: `Тариф позволяет подключить не более ${access.limits.integrations} кабинетов`, code: 'PLAN_LIMIT' },
        });
      }
    }
    const ttl = KEY_TTL_DAYS[v.type];
    const integration = await prisma.marketplaceIntegration.create({
      data: {
        userId: req.user!.userId,
        name: v.name,
        type: v.type,
        apiKey: encryptSecret(v.apiKey),
        apiSecret: v.clientId ? encryptSecret(v.clientId) : null,
        campaignId: v.campaignId ?? null,
        businessId: v.businessId ?? null,
        warehouseId: v.warehouseId ?? null,
        stockWeight: v.stockWeight ?? 1,
        apiKeyExpiresAt: v.apiKeyExpiresAt ?? (ttl ? new Date(Date.now() + ttl * 24 * 3600 * 1000) : null),
      },
    });
    return res.status(201).json({ success: true, data: present(integration) });
  },

  async update(req: Request, res: Response) {
    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const current = await findOwn(req);
    if (!current) return notFound(res);
    const v = parsed.data;
    const ttl = KEY_TTL_DAYS[current.type];
    const updated = await prisma.marketplaceIntegration.update({
      where: { id: current.id },
      data: {
        ...(v.name ? { name: v.name } : {}),
        ...(v.apiKey
          ? { apiKey: encryptSecret(v.apiKey), apiKeyExpiresAt: v.apiKeyExpiresAt ?? (ttl ? new Date(Date.now() + ttl * 864e5) : null) }
          : {}),
        ...(v.clientId ? { apiSecret: encryptSecret(v.clientId) } : {}),
        ...(v.campaignId !== undefined ? { campaignId: v.campaignId || null } : {}),
        ...(v.businessId !== undefined ? { businessId: v.businessId || null } : {}),
        ...(v.warehouseId !== undefined ? { warehouseId: v.warehouseId || null } : {}),
        ...(v.stockWeight !== undefined ? { stockWeight: v.stockWeight } : {}),
        ...(v.status ? { status: v.status } : {}),
      },
    });
    return res.json({ success: true, data: present(updated) });
  },

  async remove(req: Request, res: Response) {
    const i = await findOwn(req);
    if (!i) return notFound(res);
    await prisma.marketplaceIntegration.delete({ where: { id: i.id } });
    return res.json({ success: true, data: { id: i.id } });
  },

  /** Проверка ключа и список складов продавца (для выбора склада выгрузки остатков). */
  async test(req: Request, res: Response) {
    const i = await findOwn(req);
    if (!i) return notFound(res);
    try {
      const client = createMarketplaceClient(i);
      const result = await client.testConnection();
      const warehouses = await client.listWarehouses().catch(() => []);
      await prisma.marketplaceIntegration.update({ where: { id: i.id }, data: { status: 'ACTIVE', lastError: null } });
      return res.json({ success: true, data: { ...result, warehouses } });
    } catch (error) {
      const message = (error as Error).message;
      await prisma.marketplaceIntegration.update({ where: { id: i.id }, data: { status: 'ERROR', lastError: message } });
      return res.status(502).json({ success: false, error: { message, code: 'MARKETPLACE_CONNECTION_FAILED' } });
    }
  },

  async sync(req: Request, res: Response) {
    const i = await findOwn(req);
    if (!i) return notFound(res);
    const report = await syncIntegration(req.user!.userId, i.id);
    return res.json({ success: report.errors.length === 0, data: report });
  },

  async syncAll(req: Request, res: Response) {
    const reports = await syncAllForUser(req.user!.userId);
    return res.json({ success: reports.every((r) => r.errors.length === 0), data: reports });
  },

  /** Принудительная выгрузка остатков (без импорта карточек и заказов). */
  async pushStocks(req: Request, res: Response) {
    const pushed = await pushStocks(req.user!.userId);
    return res.json({ success: true, data: { pushed } });
  },

  async stats(req: Request, res: Response) {
    const userId = req.user!.userId;
    const [byMarketplace, integrations] = await Promise.all([
      prisma.order.groupBy({ by: ['marketplace'], where: { userId }, _count: { _all: true }, _sum: { totalAmount: true } }),
      prisma.marketplaceIntegration.groupBy({ by: ['type', 'status'], where: { userId }, _count: { _all: true } }),
    ]);
    return res.json({
      success: true,
      data: {
        orders: byMarketplace.map((r) => ({ marketplace: r.marketplace, count: r._count._all, revenue: r._sum.totalAmount ?? 0 })),
        integrations: integrations.map((r) => ({ type: r.type, status: r.status, count: r._count._all })),
      },
    });
  },
};

export default marketplaceController;
