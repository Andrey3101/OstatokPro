import { Prisma } from '@prisma/client';
import { prisma } from '../database/connection';
import { logger } from '../utils/logger';

export type StockReason = 'RECEIVING' | 'SALE' | 'RETURN' | 'ADJUSTMENT' | 'INVENTORY' | 'WRITE_OFF';
export type StockSource = 'SCAN' | 'MARKETPLACE' | 'MANUAL' | 'API';

export interface StockChange {
  userId: string;
  productId: string;
  delta: number;
  reason: StockReason;
  source: StockSource;
  refId?: string;
}

type Tx = Prisma.TransactionClient;

/**
 * Единая точка изменения остатка: обновляет Inventory и пишет StockMovement
 * в одной транзакции. Остаток не может стать отрицательным — расхождение
 * фиксируется в журнале и логе (повод для инвентаризации).
 */
export async function applyStockChange(change: StockChange, tx?: Tx): Promise<number> {
  const run = async (db: Tx) => {
    const product = await db.product.findFirst({ where: { id: change.productId, userId: change.userId }, select: { id: true } });
    if (!product) throw Object.assign(new Error('Товар не найден'), { statusCode: 404, code: 'PRODUCT_NOT_FOUND' });

    const current = await db.inventory.findUnique({ where: { productId: change.productId } });
    const before = current?.quantity ?? 0;
    let after = before + Math.trunc(change.delta);
    if (after < 0) {
      logger.warn('Остаток ушёл бы в минус — обнуляем', { ...change, before });
      after = 0;
    }
    const reserved = current?.reservedQuantity ?? 0;
    await db.inventory.upsert({
      where: { productId: change.productId },
      create: {
        productId: change.productId,
        userId: change.userId,
        quantity: after,
        availableQuantity: Math.max(0, after - reserved),
        reservedQuantity: reserved,
        lastUpdated: new Date(),
      },
      update: { quantity: after, availableQuantity: Math.max(0, after - reserved), lastUpdated: new Date() },
    });
    await db.stockMovement.create({
      data: {
        userId: change.userId,
        productId: change.productId,
        delta: after - before,
        reason: change.reason,
        source: change.source,
        quantityAfter: after,
        ...(change.refId ? { refId: change.refId } : {}),
      },
    });
    return after;
  };
  return tx ? run(tx) : prisma.$transaction(run);
}

/** Установка фактического остатка (инвентаризация). */
export async function setStock(userId: string, productId: string, quantity: number, source: StockSource = 'MANUAL'): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const current = await tx.inventory.findUnique({ where: { productId }, select: { quantity: true } });
    return applyStockChange({ userId, productId, delta: Math.max(0, Math.trunc(quantity)) - (current?.quantity ?? 0), reason: 'INVENTORY', source }, tx);
  });
}

/** Дневные продажи товара (по журналу движений) за последние N дней. */
export async function dailySales(userId: string, productId: string, days: number): Promise<Array<{ date: string; quantity: number }>> {
  const since = new Date(Date.now() - days * 24 * 3600 * 1000);
  const rows = await prisma.stockMovement.findMany({
    where: { userId, productId, reason: 'SALE', createdAt: { gte: since } },
    select: { delta: true, createdAt: true },
  });
  const map = new Map<string, number>();
  for (const r of rows) {
    const key = r.createdAt.toISOString().slice(0, 10);
    map.set(key, (map.get(key) ?? 0) + Math.abs(r.delta));
  }
  return [...map.entries()].map(([date, quantity]) => ({ date, quantity }));
}
