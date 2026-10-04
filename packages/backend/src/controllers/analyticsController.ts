import { Request, Response } from 'express';
import {
  calculateUnitEconomics,
  demandStats,
  fillDailySeries,
  forecastStock,
  TaxRegime,
  VatRate,
} from '@ostatokpro/shared';
import { prisma } from '../database/connection';

const DAY = 24 * 3600 * 1000;
const PERIOD_DAYS: Record<string, number> = { day: 1, daily: 1, week: 7, weekly: 7, month: 30, monthly: 30, quarter: 90, year: 365 };

function periodFrom(req: Request): { from: Date; to: Date; days: number } {
  const key = String(req.query['period'] ?? req.query['timeRange'] ?? 'month');
  const days = PERIOD_DAYS[key] ?? (Number(key) > 0 ? Math.min(Number(key), 365) : 30);
  const to = new Date();
  return { from: new Date(to.getTime() - days * DAY), to, days };
}

async function orderTotals(userId: string, from: Date, to: Date) {
  const where = { userId, orderedAt: { gte: from, lte: to }, NOT: { status: 'CANCELLED' } };
  const [agg, byMp] = await Promise.all([
    prisma.order.aggregate({ where, _count: { _all: true }, _sum: { totalAmount: true } }),
    prisma.order.groupBy({ by: ['marketplace'], where, _count: { _all: true }, _sum: { totalAmount: true } }),
  ]);
  return {
    orders: agg._count._all,
    revenue: Math.round((agg._sum.totalAmount ?? 0) * 100) / 100,
    byMarketplace: byMp.map((r) => ({ marketplace: r.marketplace, orders: r._count._all, revenue: r._sum.totalAmount ?? 0 })),
  };
}

export const analyticsController = {
  /** KPI для дашборда. */
  async overview(req: Request, res: Response) {
    const userId = req.user!.userId;
    const { from, to, days } = periodFrom(req);
    const prevFrom = new Date(from.getTime() - days * DAY);

    const [products, inventory, current, previous, integrations] = await Promise.all([
      prisma.product.count({ where: { userId, status: 'ACTIVE' } }),
      prisma.inventory.findMany({ where: { userId }, select: { quantity: true, availableQuantity: true, minQuantity: true, product: { select: { costPrice: true } } } }),
      orderTotals(userId, from, to),
      orderTotals(userId, prevFrom, from),
      prisma.marketplaceIntegration.count({ where: { userId, status: 'ACTIVE' } }),
    ]);

    const outOfStock = inventory.filter((i) => i.availableQuantity <= 0).length;
    const lowStock = inventory.filter((i) => i.availableQuantity > 0 && i.availableQuantity <= (i.minQuantity ?? 5)).length;
    const stockValue = inventory.reduce((s, i) => s + i.quantity * (i.product.costPrice ?? 0), 0);
    const change = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 1000) / 10 : null);

    return res.json({
      success: true,
      data: {
        period: { from, to, days },
        products,
        integrations,
        stock: { units: inventory.reduce((s, i) => s + i.quantity, 0), value: Math.round(stockValue), outOfStock, lowStock },
        orders: current.orders,
        revenue: current.revenue,
        averageOrder: current.orders ? Math.round((current.revenue / current.orders) * 100) / 100 : 0,
        ordersChangePercent: change(current.orders, previous.orders),
        revenueChangePercent: change(current.revenue, previous.revenue),
        byMarketplace: current.byMarketplace,
      },
    });
  },

  /** Ряд продаж по дням (количество заказов и выручка). */
  async sales(req: Request, res: Response) {
    const userId = req.user!.userId;
    const { from, to } = periodFrom(req);
    const orders = await prisma.order.findMany({
      where: { userId, orderedAt: { gte: from, lte: to }, NOT: { status: 'CANCELLED' } },
      select: { orderedAt: true, totalAmount: true, marketplace: true },
    });
    const days = new Map<string, { date: string; orders: number; revenue: number }>();
    for (const d of fillDailySeries([], from, to)) days.set(d.date, { date: d.date, orders: 0, revenue: 0 });
    for (const o of orders) {
      const key = (o.orderedAt ?? to).toISOString().slice(0, 10);
      const row = days.get(key);
      if (row) {
        row.orders++;
        row.revenue = Math.round((row.revenue + (o.totalAmount ?? 0)) * 100) / 100;
      }
    }
    return res.json({ success: true, data: [...days.values()] });
  },

  /** Короткий отчёт за период (используется Telegram-ботом). */
  async report(req: Request, res: Response) {
    const userId = req.user!.userId;
    const days = PERIOD_DAYS[String(req.params['period'])] ?? 1;
    const to = new Date();
    const totals = await orderTotals(userId, new Date(to.getTime() - days * DAY), to);
    return res.json({ success: true, data: { days, ...totals } });
  },

  /**
   * Прогноз исчерпания остатков по каждому товару: средние продажи за окно,
   * страховой запас, точка заказа и рекомендуемый объём закупки.
   */
  async stockForecast(req: Request, res: Response) {
    const userId = req.user!.userId;
    const windowDays = Math.min(Math.max(Number(req.query['window']) || 28, 7), 180);
    const defaultLead = Math.min(Math.max(Number(req.query['leadTime']) || 14, 1), 120);
    const serviceLevel = Math.min(Math.max(Number(req.query['serviceLevel']) || 0.95, 0.5), 0.99);
    const to = new Date();
    const from = new Date(to.getTime() - windowDays * DAY);

    const [products, sales] = await Promise.all([
      prisma.product.findMany({
        where: { userId, status: 'ACTIVE' },
        select: { id: true, sku: true, name: true, leadTimeDays: true, inventory: { select: { quantity: true, reservedQuantity: true } } },
      }),
      prisma.stockMovement.findMany({
        where: { userId, reason: 'SALE', createdAt: { gte: from } },
        select: { productId: true, delta: true, createdAt: true },
      }),
    ]);

    const byProduct = new Map<string, Array<{ date: string; quantity: number }>>();
    for (const s of sales) {
      const list = byProduct.get(s.productId) ?? [];
      list.push({ date: s.createdAt.toISOString().slice(0, 10), quantity: Math.abs(s.delta) });
      byProduct.set(s.productId, list);
    }

    const rows = products.map((p) => {
      const demand = demandStats(fillDailySeries(byProduct.get(p.id) ?? [], from, to));
      const available = Math.max(0, (p.inventory?.quantity ?? 0) - (p.inventory?.reservedQuantity ?? 0));
      const f = forecastStock({ available, demand, leadTimeDays: p.leadTimeDays ?? defaultLead, serviceLevel });
      return { productId: p.id, sku: p.sku, name: p.name, available, avgDailySales: Math.round(demand.avgDaily * 100) / 100, ...f };
    });
    const order = { OUT_OF_STOCK: 0, CRITICAL: 1, REORDER: 2, OK: 3, NO_SALES: 4 } as const;
    rows.sort((a, b) => order[a.status] - order[b.status] || a.daysOfStock - b.daysOfStock);
    return res.json({ success: true, data: rows, meta: { windowDays, serviceLevel, defaultLeadTimeDays: defaultLead } });
  },

  /** Юнит-экономика по всем товарам с заполненными ценой и себестоимостью. */
  async profitability(req: Request, res: Response) {
    const userId = req.user!.userId;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { company: { select: { taxRegime: true, vatRate: true } } } });
    const taxRegime = (user?.company?.taxRegime ?? 'USN_INCOME') as TaxRegime;
    const vatRate = (user?.company?.vatRate ?? 0) as VatRate;
    const products = await prisma.product.findMany({
      where: { userId, status: 'ACTIVE', sellingPrice: { gt: 0 }, costPrice: { not: null } },
      select: { id: true, sku: true, name: true, sellingPrice: true, costPrice: true, marketplaceCommission: true, packagingCost: true, shippingCost: true },
    });
    const rows = products.map((p) => {
      const r = calculateUnitEconomics({
        price: p.sellingPrice ?? 0,
        costPrice: p.costPrice ?? 0,
        packagingCost: p.packagingCost ?? 0,
        marketplaceLogisticsCost: p.shippingCost ?? 0,
        commissionPercent: p.marketplaceCommission ?? 0,
        taxRegime,
        vatRate,
      });
      return { productId: p.id, sku: p.sku, name: p.name, price: r.price, netProfit: r.netProfit, marginPercent: r.marginPercent, roiPercent: r.roiPercent, breakEvenPrice: r.breakEvenPrice };
    });
    rows.sort((a, b) => a.marginPercent - b.marginPercent);
    return res.json({ success: true, data: rows, meta: { taxRegime, vatRate, unprofitable: rows.filter((r) => r.netProfit < 0).length } });
  },
};

export default analyticsController;
