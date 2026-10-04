import { MarketplaceIntegration, Prisma } from '@prisma/client';
import { allocateStock, demandStats, fillDailySeries, syncSafetyBuffer } from '@ostatokpro/shared';
import { prisma } from '../database/connection';
import { config } from '../config';
import { logger } from '../utils/logger';
import { createMarketplaceClient, MarketplaceOrder, MarketplaceProduct, StockUpdate } from '../integrations';
import { applyStockChange } from './stockService';
import { notify } from './notificationService';

export interface SyncReport {
  integrationId: string;
  marketplace: string;
  productsLinked: number;
  productsCreated: number;
  ordersImported: number;
  stockMovements: number;
  stocksPushed: number;
  errors: string[];
}

/** Схемы, при которых товар отгружается с собственного склада продавца. */
const OWN_STOCK_SCHEMES = new Set(['FBS', 'DBS']);
const DEFAULT_ORDER_LOOKBACK_DAYS = 14;

async function getIntegration(userId: string, integrationId: string): Promise<MarketplaceIntegration> {
  const integration = await prisma.marketplaceIntegration.findFirst({ where: { id: integrationId, userId } });
  if (!integration) throw Object.assign(new Error('Интеграция не найдена'), { statusCode: 404 });
  return integration;
}

/** Сопоставление карточек маркетплейса с товарами продавца (по ссылке → артикулу → штрихкоду). */
async function linkProducts(integration: MarketplaceIntegration, items: MarketplaceProduct[], report: SyncReport) {
  const userId = integration.userId;
  for (const item of items) {
    if (!item.offerId) continue;
    const existingLink = await prisma.marketplaceProductLink.findUnique({
      where: { integrationId_offerId: { integrationId: integration.id, offerId: item.offerId } },
    });
    const linkData = {
      externalId: item.externalId ?? null,
      chrtId: item.chrtId ?? null,
      barcode: item.barcode ?? null,
      lastSyncedAt: new Date(),
    };
    if (existingLink) {
      await prisma.marketplaceProductLink.update({ where: { id: existingLink.id }, data: linkData });
      report.productsLinked++;
      continue;
    }

    let product = await prisma.product.findUnique({ where: { userId_sku: { userId, sku: item.offerId } } });
    if (!product && item.barcode) {
      product = await prisma.product.findFirst({ where: { userId, barcode: item.barcode } });
    }
    if (!product) {
      product = await prisma.product.create({
        data: {
          userId,
          sku: item.offerId,
          name: item.name,
          ...(item.barcode ? { barcode: item.barcode } : {}),
          ...(item.price !== undefined ? { sellingPrice: item.price } : {}),
          marketplace: integration.type,
          inventory: { create: { userId, quantity: 0, availableQuantity: 0 } },
        },
      });
      report.productsCreated++;
    }
    await prisma.marketplaceProductLink.create({
      data: { productId: product.id, integrationId: integration.id, offerId: item.offerId, ...linkData },
    });
    report.productsLinked++;
  }
}

async function resolveProductId(integrationId: string, item: MarketplaceOrder['items'][number]): Promise<string | null> {
  const or: Prisma.MarketplaceProductLinkWhereInput[] = [];
  if (item.chrtId) or.push({ chrtId: item.chrtId });
  if (item.offerId) or.push({ offerId: item.offerId });
  if (item.externalProductId) or.push({ externalId: item.externalProductId });
  if (item.barcode) or.push({ barcode: item.barcode });
  if (!or.length) return null;
  const link = await prisma.marketplaceProductLink.findFirst({ where: { integrationId, OR: or }, select: { productId: true } });
  return link?.productId ?? null;
}

/**
 * Импорт заказов и идемпотентное списание/возврат остатка.
 * Флаг Order.stockApplied гарантирует, что повторная синхронизация не спишет товар дважды.
 */
async function importOrders(integration: MarketplaceIntegration, orders: MarketplaceOrder[], report: SyncReport) {
  const userId = integration.userId;
  for (const o of orders) {
    const order = await prisma.order.upsert({
      where: { userId_marketplace_externalId: { userId, marketplace: integration.type, externalId: o.externalId } },
      create: {
        userId,
        integrationId: integration.id,
        marketplace: integration.type,
        externalId: o.externalId,
        scheme: o.scheme,
        status: o.cancelled ? 'CANCELLED' : o.status,
        totalAmount: o.totalAmount ?? null,
        currency: o.currency,
        items: o.items as unknown as Prisma.InputJsonValue,
        orderedAt: o.orderedAt,
      },
      update: { status: o.cancelled ? 'CANCELLED' : o.status, items: o.items as unknown as Prisma.InputJsonValue },
    });
    report.ordersImported++;

    if (!OWN_STOCK_SCHEMES.has(o.scheme)) continue;
    const mustApply = !o.cancelled && !order.stockApplied;
    const mustRevert = o.cancelled && order.stockApplied;
    if (!mustApply && !mustRevert) continue;

    await prisma.$transaction(async (tx) => {
      for (const item of o.items) {
        const productId = await resolveProductId(integration.id, item);
        if (!productId) {
          report.errors.push(`Заказ ${o.externalId}: не найден товар ${item.offerId ?? item.chrtId ?? item.externalProductId ?? '?'}`);
          continue;
        }
        await applyStockChange(
          {
            userId,
            productId,
            delta: mustApply ? -item.quantity : item.quantity,
            reason: mustApply ? 'SALE' : 'RETURN',
            source: 'MARKETPLACE',
            refId: order.id,
          },
          tx,
        );
        report.stockMovements++;
      }
      await tx.order.update({ where: { id: order.id }, data: { stockApplied: mustApply } });
    });
  }
}

/**
 * Выгрузка единого остатка на все подключённые площадки.
 * Для каждого товара: доступно = остаток − резерв − страховой буфер;
 * распределение между каналами — по режиму компании (mirror/proportional).
 * На площадку уходят только изменившиеся значения (экономия квоты API).
 */
export async function pushStocks(userId: string, productIds?: string[]): Promise<number> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { company: { select: { stockSyncMode: true } } } });
  const mode = user?.company?.stockSyncMode === 'proportional' ? 'proportional' : 'mirror';

  const integrations = await prisma.marketplaceIntegration.findMany({ where: { userId, status: 'ACTIVE' } });
  if (!integrations.length) return 0;
  const byId = new Map(integrations.map((i) => [i.id, i]));

  const products = await prisma.product.findMany({
    where: { userId, ...(productIds ? { id: { in: productIds } } : {}), marketplaceLinks: { some: {} } },
    include: { inventory: true, marketplaceLinks: true },
  });

  const updates = new Map<string, Array<StockUpdate & { linkId: string }>>();
  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000);
  for (const p of products) {
    const links = p.marketplaceLinks.filter((l) => byId.has(l.integrationId));
    if (!links.length) continue;
    const available = Math.max(0, (p.inventory?.quantity ?? 0) - (p.inventory?.reservedQuantity ?? 0));

    const sales = await prisma.stockMovement.findMany({
      where: { userId, productId: p.id, reason: 'SALE', createdAt: { gte: since } },
      select: { delta: true, createdAt: true },
    });
    const series = fillDailySeries(
      sales.map((s) => ({ date: s.createdAt.toISOString().slice(0, 10), quantity: Math.abs(s.delta) })),
      since,
      new Date(),
    );
    const channelIds = [...new Set(links.map((l) => l.integrationId))];
    const buffer = syncSafetyBuffer(demandStats(series).avgDaily, config.sync.lagMinutes, channelIds.length);
    const allocation = allocateStock(
      available,
      channelIds.map((id) => ({ channelId: id, weight: byId.get(id)!.stockWeight })),
      { mode, safetyBuffer: buffer },
    );

    for (const link of links) {
      const qty = allocation[link.integrationId] ?? 0;
      if (link.lastPushedQty === qty) continue;
      const list = updates.get(link.integrationId) ?? [];
      list.push({
        linkId: link.id,
        offerId: link.offerId,
        quantity: qty,
        ...(link.externalId ? { externalId: link.externalId } : {}),
        ...(link.chrtId ? { chrtId: link.chrtId } : {}),
      });
      updates.set(link.integrationId, list);
    }
  }

  let pushed = 0;
  for (const [integrationId, items] of updates) {
    const integration = byId.get(integrationId)!;
    try {
      const results = await createMarketplaceClient(integration).updateStocks(items);
      const okOffers = new Set(results.filter((r) => r.ok).map((r) => r.offerId));
      for (const item of items.filter((i) => okOffers.has(i.offerId))) {
        await prisma.marketplaceProductLink.update({ where: { id: item.linkId }, data: { lastPushedQty: item.quantity, lastSyncedAt: new Date() } });
        pushed++;
      }
      const failed = results.filter((r) => !r.ok);
      if (failed.length) {
        logger.warn('Часть остатков не выгружена', { integrationId, failed: failed.slice(0, 10) });
      }
    } catch (error) {
      logger.error('Ошибка выгрузки остатков', { integrationId, error: (error as Error).message });
      await prisma.marketplaceIntegration.update({ where: { id: integrationId }, data: { lastError: (error as Error).message } });
    }
  }
  return pushed;
}

/** Полная синхронизация одной интеграции: карточки → заказы/списания → выгрузка остатков. */
export async function syncIntegration(userId: string, integrationId: string): Promise<SyncReport> {
  const integration = await getIntegration(userId, integrationId);
  const report: SyncReport = {
    integrationId,
    marketplace: integration.type,
    productsLinked: 0,
    productsCreated: 0,
    ordersImported: 0,
    stockMovements: 0,
    stocksPushed: 0,
    errors: [],
  };
  const startedAt = new Date();
  try {
    const client = createMarketplaceClient(integration);
    await linkProducts(integration, await client.listProducts(), report);

    const since = integration.lastSyncAt
      ? new Date(integration.lastSyncAt.getTime() - 24 * 3600 * 1000)
      : new Date(Date.now() - DEFAULT_ORDER_LOOKBACK_DAYS * 24 * 3600 * 1000);
    await importOrders(integration, await client.listOrders(since), report);

    report.stocksPushed = await pushStocks(userId);
    await prisma.marketplaceIntegration.update({
      where: { id: integration.id },
      data: { lastSyncAt: startedAt, lastError: report.errors.length ? report.errors.slice(0, 5).join('\n') : null, status: 'ACTIVE' },
    });
  } catch (error) {
    const message = (error as Error).message;
    report.errors.push(message);
    await prisma.marketplaceIntegration.update({ where: { id: integration.id }, data: { lastError: message, status: 'ERROR' } });
    await notify(userId, {
      title: `Ошибка синхронизации ${integration.name}`,
      message,
      data: { integrationId },
    });
  }
  logger.info('Синхронизация завершена', { ...report, errors: report.errors.length });
  return report;
}

export async function syncAllForUser(userId: string): Promise<SyncReport[]> {
  const integrations = await prisma.marketplaceIntegration.findMany({ where: { userId, status: { not: 'INACTIVE' } }, select: { id: true } });
  const reports: SyncReport[] = [];
  for (const i of integrations) reports.push(await syncIntegration(userId, i.id));
  return reports;
}
