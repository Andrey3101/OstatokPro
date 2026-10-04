import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { calculateUnitEconomics, recommendPrice, TaxRegime, VatRate } from '@ostatokpro/shared';
import { prisma } from '../database/connection';
import { getPaginationParams, createPaginatedResult } from '../utils/pagination';

const SORTABLE = new Set(['name', 'sku', 'createdAt', 'updatedAt', 'sellingPrice', 'costPrice']);

const money = z.number().min(0).max(1e9);
const productInput = z.object({
  sku: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(300),
  barcode: z.string().trim().max(64).optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  costPrice: money.optional().nullable(),
  sellingPrice: money.optional().nullable(),
  marketplaceCommission: z.number().min(0).max(100).optional().nullable(),
  packagingCost: money.optional().nullable(),
  shippingCost: money.optional().nullable(),
  leadTimeDays: z.number().int().min(0).max(365).optional().nullable(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
  initialQuantity: z.number().int().min(0).optional(),
});

const productInclude = { inventory: true, marketplaceLinks: { select: { integrationId: true, offerId: true, lastPushedQty: true } } } as const;
type ProductFull = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function present(p: ProductFull) {
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    barcode: p.barcode,
    description: p.description,
    status: p.status,
    costPrice: p.costPrice,
    sellingPrice: p.sellingPrice,
    price: p.sellingPrice,
    marketplaceCommission: p.marketplaceCommission,
    packagingCost: p.packagingCost,
    shippingCost: p.shippingCost,
    totalCost: p.totalCost,
    recommendedPrice: p.recommendedPrice,
    profitMargin: p.profitMargin,
    netProfit: p.netProfit,
    leadTimeDays: p.leadTimeDays,
    inventory: p.inventory
      ? {
          quantity: p.inventory.quantity,
          availableQuantity: Math.max(0, p.inventory.quantity - p.inventory.reservedQuantity),
          reservedQuantity: p.inventory.reservedQuantity,
          lastUpdated: p.inventory.lastUpdated,
        }
      : null,
    marketplaces: p.marketplaceLinks,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

const invalid = (res: Response, e: z.ZodError) =>
  res.status(400).json({ success: false, error: { message: e.issues[0]?.message ?? 'Некорректные данные', code: 'VALIDATION_ERROR', details: e.issues } });
const notFound = (res: Response) => res.status(404).json({ success: false, error: { message: 'Товар не найден' } });

async function findOwn(req: Request) {
  return prisma.product.findFirst({ where: { id: String(req.params['id']), userId: req.user!.userId }, include: productInclude });
}

export const productController = {
  async list(req: Request, res: Response) {
    const { page, limit, offset, sortBy, sortOrder } = getPaginationParams(req);
    const search = typeof req.query['search'] === 'string' ? req.query['search'].trim() : '';
    const where: Prisma.ProductWhereInput = {
      userId: req.user!.userId,
      ...(req.query['status'] ? { status: String(req.query['status']) } : {}),
      ...(search
        ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { sku: { contains: search, mode: 'insensitive' } }, { barcode: search }] }
        : {}),
    };
    const orderBy = sortBy && SORTABLE.has(sortBy) ? { [sortBy]: sortOrder } : { createdAt: 'desc' as const };
    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({ where, include: productInclude, orderBy, skip: offset, take: limit }),
    ]);
    return res.json({ success: true, data: createPaginatedResult(products.map(present), total, page, limit) });
  },

  async stats(req: Request, res: Response) {
    const userId = req.user!.userId;
    const [total, active, withoutCost, linked] = await Promise.all([
      prisma.product.count({ where: { userId } }),
      prisma.product.count({ where: { userId, status: 'ACTIVE' } }),
      prisma.product.count({ where: { userId, costPrice: null } }),
      prisma.product.count({ where: { userId, marketplaceLinks: { some: {} } } }),
    ]);
    return res.json({ success: true, data: { total, active, withoutCost, linkedToMarketplaces: linked } });
  },

  async findByBarcode(req: Request, res: Response) {
    const barcode = String(req.query['barcode'] ?? '').trim();
    if (!barcode) return res.status(400).json({ success: false, error: { message: 'barcode обязателен' } });
    const product = await prisma.product.findFirst({ where: { userId: req.user!.userId, barcode }, include: productInclude });
    return product ? res.json({ success: true, data: present(product) }) : notFound(res);
  },

  async get(req: Request, res: Response) {
    const p = await findOwn(req);
    return p ? res.json({ success: true, data: { product: present(p) } }) : notFound(res);
  },

  async create(req: Request, res: Response) {
    const parsed = productInput.safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const { initialQuantity, ...data } = parsed.data;
    const userId = req.user!.userId;
    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: { ...data, userId, inventory: { create: { userId, quantity: initialQuantity ?? 0, availableQuantity: initialQuantity ?? 0 } } },
      });
      if (initialQuantity) {
        await tx.stockMovement.create({
          data: { userId, productId: p.id, delta: initialQuantity, reason: 'INVENTORY', source: 'MANUAL', quantityAfter: initialQuantity },
        });
      }
      return tx.product.findUniqueOrThrow({ where: { id: p.id }, include: productInclude });
    });
    return res.status(201).json({ success: true, data: { product: present(product) } });
  },

  async update(req: Request, res: Response) {
    const parsed = productInput.omit({ initialQuantity: true }).partial().safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const existing = await findOwn(req);
    if (!existing) return notFound(res);
    const product = await prisma.product.update({ where: { id: existing.id }, data: parsed.data, include: productInclude });
    return res.json({ success: true, data: { product: present(product) } });
  },

  async remove(req: Request, res: Response) {
    const r = await prisma.product.deleteMany({ where: { id: String(req.params['id']), userId: req.user!.userId } });
    return r.count ? res.json({ success: true, data: { id: req.params['id'] } }) : notFound(res);
  },

  async bulkRemove(req: Request, res: Response) {
    const parsed = z.object({ ids: z.array(z.string()).min(1).max(500) }).safeParse(req.body);
    if (!parsed.success) return invalid(res, parsed.error);
    const r = await prisma.product.deleteMany({ where: { id: { in: parsed.data.ids }, userId: req.user!.userId } });
    return res.json({ success: true, data: { deleted: r.count } });
  },

  /**
   * Пересчёт экономики товара по налоговым настройкам компании и сохранение
   * себестоимости, прибыли, маржи и рекомендованной цены (целевая маржа — targetMarginPercent, по умолчанию 20%).
   */
  async recalculate(req: Request, res: Response) {
    const p = await findOwn(req);
    if (!p) return notFound(res);
    const target = Number(req.body?.targetMarginPercent ?? 20);
    const company = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { company: { select: { taxRegime: true, vatRate: true } } } });
    const base = {
      costPrice: p.costPrice ?? 0,
      packagingCost: p.packagingCost ?? 0,
      marketplaceLogisticsCost: p.shippingCost ?? 0,
      commissionPercent: p.marketplaceCommission ?? 0,
      taxRegime: (company?.company?.taxRegime ?? 'USN_INCOME') as TaxRegime,
      vatRate: (company?.company?.vatRate ?? 0) as VatRate,
    };
    const result = calculateUnitEconomics({ ...base, price: p.sellingPrice ?? 0 });
    const recommended = recommendPrice(base, Number.isFinite(target) ? target : 20);
    const updated = await prisma.product.update({
      where: { id: p.id },
      data: {
        totalCost: result.productCost,
        netProfit: result.netProfit,
        profitMargin: result.marginPercent,
        recommendedPrice: Number.isFinite(recommended) ? recommended : null,
      },
      include: productInclude,
    });
    return res.json({ success: true, data: { product: present(updated), economics: result, recommendedPrice: recommended } });
  },
};

export default productController;
