import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../database/connection';
import { logger } from '../utils/logger';
import { applyStockChange, setStock } from '../services/stockService';
import { pushStocks } from '../services/marketplaceSyncService';

type InventoryWithProduct = Prisma.InventoryGetPayload<{ include: { product: { select: { id: true; name: true; sku: true; barcode: true } } } }>;

function present(item: InventoryWithProduct) {
  const available = Math.max(0, item.quantity - item.reservedQuantity);
  const min = item.minQuantity ?? 0;
  return {
    id: item.id,
    productId: item.productId,
    productName: item.product.name,
    sku: item.product.sku,
    barcode: item.product.barcode,
    currentStock: item.quantity,
    reservedStock: item.reservedQuantity,
    availableStock: available,
    minStock: min,
    maxStock: item.maxQuantity ?? 0,
    unit: item.unit ?? 'шт',
    location: item.location,
    lastUpdated: item.lastUpdated,
    status: available <= 0 ? 'out_of_stock' : available <= min ? 'low_stock' : 'in_stock',
  };
}

const include = { product: { select: { id: true, name: true, sku: true, barcode: true } } } as const;

/** Выгрузка остатков на площадки после ручного изменения — в фоне, не задерживая ответ. */
function schedulePush(userId: string, productId: string) {
  pushStocks(userId, [productId]).catch((e) => logger.warn('Фоновая выгрузка остатков не удалась', { error: (e as Error).message }));
}

async function findOwn(req: Request) {
  return prisma.inventory.findFirst({ where: { id: String(req.params['id']), userId: req.user!.userId }, include });
}

const notFound = (res: Response) => res.status(404).json({ success: false, error: { message: 'Позиция не найдена' } });

export const inventoryController = {
  async list(req: Request, res: Response) {
    const search = typeof req.query['search'] === 'string' ? req.query['search'].trim() : '';
    const items = await prisma.inventory.findMany({
      where: {
        userId: req.user!.userId,
        ...(search
          ? { product: { OR: [{ name: { contains: search, mode: 'insensitive' } }, { sku: { contains: search, mode: 'insensitive' } }, { barcode: search }] } }
          : {}),
      },
      include,
      orderBy: { lastUpdated: 'desc' },
      take: 1000,
    });
    const inventory = items.map(present);
    return res.json({ success: true, data: { inventory, total: inventory.length } });
  },

  async get(req: Request, res: Response) {
    const item = await findOwn(req);
    return item ? res.json({ success: true, data: { item: present(item) } }) : notFound(res);
  },

  /** Обновление параметров позиции; изменение количества фиксируется как инвентаризация. */
  async update(req: Request, res: Response) {
    const parsed = z
      .object({
        currentStock: z.number().int().min(0).optional(),
        minStock: z.number().int().min(0).optional(),
        maxStock: z.number().int().min(0).optional(),
        location: z.string().max(100).optional(),
        unit: z.string().max(20).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message } });
    const item = await findOwn(req);
    if (!item) return notFound(res);
    const v = parsed.data;
    await prisma.inventory.update({
      where: { id: item.id },
      data: {
        ...(v.minStock !== undefined ? { minQuantity: v.minStock } : {}),
        ...(v.maxStock !== undefined ? { maxQuantity: v.maxStock } : {}),
        ...(v.location !== undefined ? { location: v.location } : {}),
        ...(v.unit !== undefined ? { unit: v.unit } : {}),
      },
    });
    if (v.currentStock !== undefined && v.currentStock !== item.quantity) {
      await setStock(req.user!.userId, item.productId, v.currentStock, 'MANUAL');
      schedulePush(req.user!.userId, item.productId);
    }
    const updated = await findOwn(req);
    return res.json({ success: true, data: { item: present(updated!) } });
  },

  /** Приход/расход с причиной (журнал движений). */
  async adjust(req: Request, res: Response) {
    const parsed = z
      .object({ delta: z.number().int().refine((d) => d !== 0, 'delta не может быть 0'), reason: z.enum(['RECEIVING', 'ADJUSTMENT', 'WRITE_OFF', 'RETURN']) })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message } });
    const item = await findOwn(req);
    if (!item) return notFound(res);
    const quantity = await applyStockChange({ userId: req.user!.userId, productId: item.productId, ...parsed.data, source: 'MANUAL' });
    schedulePush(req.user!.userId, item.productId);
    return res.json({ success: true, data: { quantity } });
  },

  async reserve(req: Request, res: Response) {
    return changeReserve(req, res, +1);
  },

  async unreserve(req: Request, res: Response) {
    return changeReserve(req, res, -1);
  },

  /** История движений по позиции. */
  async movements(req: Request, res: Response) {
    const item = await findOwn(req);
    if (!item) return notFound(res);
    const rows = await prisma.stockMovement.findMany({
      where: { userId: req.user!.userId, productId: item.productId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return res.json({ success: true, data: rows });
  },

  async stats(req: Request, res: Response) {
    const items = await prisma.inventory.findMany({ where: { userId: req.user!.userId }, select: { quantity: true, reservedQuantity: true, minQuantity: true } });
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    for (const i of items) {
      const a = i.quantity - i.reservedQuantity;
      if (a <= 0) outOfStock++;
      else if (a <= (i.minQuantity ?? 0)) lowStock++;
      else inStock++;
    }
    return res.json({ success: true, data: { stats: { totalItems: items.length, inStock, lowStock, outOfStock } } });
  },

  async alerts(req: Request, res: Response) {
    const kind = req.params['kind'];
    const items = await prisma.inventory.findMany({ where: { userId: req.user!.userId }, include });
    const rows = items.map(present).filter((i) => (kind === 'out-of-stock' ? i.status === 'out_of_stock' : i.status === 'low_stock'));
    return res.json({ success: true, data: { items: rows, total: rows.length } });
  },
};

async function changeReserve(req: Request, res: Response, sign: 1 | -1) {
  const parsed = z.object({ amount: z.number().int().positive() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { message: 'amount — положительное целое' } });
  const item = await findOwn(req);
  if (!item) return notFound(res);
  const reserved = item.reservedQuantity + sign * parsed.data.amount;
  if (reserved < 0 || reserved > item.quantity) {
    return res.status(409).json({ success: false, error: { message: 'Резерв не может быть меньше 0 или больше остатка' } });
  }
  await prisma.inventory.update({
    where: { id: item.id },
    data: { reservedQuantity: reserved, availableQuantity: Math.max(0, item.quantity - reserved) },
  });
  schedulePush(req.user!.userId, item.productId);
  const updated = await findOwn(req);
  return res.json({ success: true, data: { item: present(updated!) } });
}

export default inventoryController;
