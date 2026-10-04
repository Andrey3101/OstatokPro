import { calculateUnitEconomics, recommendPrice, suggestUsnVatRate, allocateStock, forecastStock, demandStats, syncSafetyBuffer } from '@ostatokpro/shared';

const base = {
  price: 1500,
  costPrice: 500,
  packagingCost: 30,
  inboundLogisticsCost: 20,
  commissionPercent: 19,
  marketplaceLogisticsCost: 90,
  storageCost: 10,
  acquiringPercent: 1.5,
  advertisingPercent: 5,
  returnRatePercent: 10,
  returnLogisticsCost: 50,
  taxRegime: 'USN_INCOME' as const,
};

describe('юнит-экономика', () => {
  it('считает прибыль на УСН «Доходы» без НДС', () => {
    const r = calculateUnitEconomics(base);
    expect(r.effectiveRevenue).toBe(1350);
    expect(r.commission).toBe(256.5);
    expect(r.incomeTax).toBe(81); // 6% от 1350
    expect(r.netProfit).toBeCloseTo(312.25, 2);
    expect(r.breakEvenPrice).toBeGreaterThan(0);
    expect(r.breakEvenPrice).toBeLessThan(base.price);
  });

  it('в точке безубыточности прибыль ≈ 0', () => {
    const r = calculateUnitEconomics(base);
    expect(calculateUnitEconomics({ ...base, price: r.breakEvenPrice }).netProfit).toBeCloseTo(0, 1);
  });

  it('рекомендованная цена даёт целевую маржу', () => {
    const { price: _p, ...rest } = base;
    const price = recommendPrice(rest, 20);
    expect(calculateUnitEconomics({ ...base, price }).marginPercent).toBeCloseTo(20, 1);
  });

  it('недостижимая маржа возвращает Infinity', () => {
    const { price: _p, ...rest } = base;
    expect(recommendPrice({ ...rest, commissionPercent: 99 }, 30)).toBe(Number.POSITIVE_INFINITY);
  });

  it('УСН «Д−Р» не меньше минимального налога 1%', () => {
    const r = calculateUnitEconomics({ ...base, taxRegime: 'USN_INCOME_MINUS_EXPENSES', costPrice: 1400 });
    expect(r.incomeTax).toBeCloseTo(13.5, 2); // 1% от 1350
  });

  it('НДС 22% выделяется из выручки на ОСНО, вычет уменьшает налог', () => {
    const r = calculateUnitEconomics({ ...base, taxRegime: 'OSNO' });
    expect(r.vat).toBeCloseTo((1350 * 22) / 122, 2);
    const withDeduction = calculateUnitEconomics({ ...base, taxRegime: 'OSNO', vatDeductible: 50 });
    expect(withDeduction.vat).toBeCloseTo(r.vat - 50, 2);
  });

  it('НПД игнорирует НДС и предупреждает об ограничениях', () => {
    const r = calculateUnitEconomics({ ...base, taxRegime: 'NPD', vatRate: 22 });
    expect(r.vat).toBe(0);
    expect(r.warnings.join(' ')).toMatch(/перепродажа/);
  });

  it('подбирает ставку НДС на УСН по порогам 2026', () => {
    expect(suggestUsnVatRate(19_000_000, 2026)).toBe(0);
    expect(suggestUsnVatRate(30_000_000, 2026)).toBe(5);
    expect(suggestUsnVatRate(30_000_000, 2025)).toBe(0); // порог 2025 — 60 млн
    expect(suggestUsnVatRate(400_000_000, 2026)).toBe(7);
    expect(suggestUsnVatRate(600_000_000, 2026)).toBe(22);
  });
});

describe('планирование остатков', () => {
  it('mirror: всем каналам весь остаток за вычетом буфера', () => {
    expect(allocateStock(10, [{ channelId: 'wb' }, { channelId: 'oz' }], { mode: 'mirror', safetyBuffer: 2 })).toEqual({ wb: 8, oz: 8 });
  });

  it('proportional: сумма распределения равна пулу, приостановленный канал получает 0', () => {
    const r = allocateStock(10, [{ channelId: 'a', weight: 3 }, { channelId: 'b', weight: 1 }, { channelId: 'c', paused: true }], { mode: 'proportional' });
    expect(r['a']! + r['b']!).toBe(10);
    expect(r['c']).toBe(0);
    expect(r['a']).toBeGreaterThan(r['b']!);
  });

  it('буфер синхронизации растёт со скоростью продаж и числом каналов', () => {
    expect(syncSafetyBuffer(30, 15, 1)).toBe(0);
    expect(syncSafetyBuffer(96, 15, 3)).toBe(2); // 1 продажа за 15 мин × 2 других канала
  });

  it('прогноз: статус CRITICAL, если остатка не хватит на срок поставки', () => {
    const demand = demandStats([3, 5, 2, 4, 6, 0, 4].map((q, i) => ({ date: String(i), quantity: q })));
    const f = forecastStock({ available: 20, demand, leadTimeDays: 7 });
    expect(f.status).toBe('CRITICAL');
    expect(f.recommendedOrderQty).toBeGreaterThan(0);
  });
});
