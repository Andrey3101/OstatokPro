import { Router } from 'express';
import { z } from 'zod';
import { calculateUnitEconomics, priceSensitivity, recommendPrice, suggestUsnVatRate } from '@ostatokpro/shared';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();
router.use(authMiddleware.authenticate);

const money = z.number().min(0).max(1e9);
const percent = z.number().min(0).max(100);
const inputSchema = z.object({
  price: money,
  costPrice: money,
  packagingCost: money.optional(),
  inboundLogisticsCost: money.optional(),
  commissionPercent: percent,
  marketplaceLogisticsCost: money.optional(),
  storageCost: money.optional(),
  acquiringPercent: percent.optional(),
  advertisingPercent: percent.optional(),
  returnRatePercent: percent.optional(),
  returnLogisticsCost: money.optional(),
  otherCosts: money.optional(),
  taxRegime: z.enum(['USN_INCOME', 'USN_INCOME_MINUS_EXPENSES', 'NPD', 'OSNO']),
  taxRatePercent: percent.optional(),
  vatRate: z.union([z.literal(0), z.literal(5), z.literal(7), z.literal(10), z.literal(22)]).optional(),
  vatDeductible: money.optional(),
  targetMarginPercent: z.number().min(-100).max(95).optional(),
});

/** Калькулятор юнит-экономики: прибыль, маржа, ROI, точка безубыточности, рекомендуемая цена. */
router.post('/unit', (req, res) => {
  const parsed = inputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { message: parsed.error.issues[0]?.message, details: parsed.error.issues } });
  }
  const { targetMarginPercent, ...input } = parsed.data;
  const result = calculateUnitEconomics(input);
  return res.json({
    success: true,
    data: {
      ...result,
      sensitivity: priceSensitivity(input),
      ...(targetMarginPercent !== undefined ? { recommendedPrice: recommendPrice(input, targetMarginPercent) } : {}),
    },
  });
});

/** Подсказка ставки НДС на УСН по доходу за прошлый год. */
router.get('/usn-vat-rate', (req, res) => {
  const revenue = Number(req.query['revenue']);
  const year = Number(req.query['year']) || new Date().getFullYear();
  if (!Number.isFinite(revenue) || revenue < 0) return res.status(400).json({ success: false, error: { message: 'revenue обязателен' } });
  return res.json({ success: true, data: { year, previousYearRevenue: revenue, vatRate: suggestUsnVatRate(revenue, year) } });
});

export default router;
