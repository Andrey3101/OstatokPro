/**
 * Юнит-экономика товара на маркетплейсе (расчёт на один заказ одной единицы
 * с учётом ожидаемой доли возвратов).
 *
 * Модуль не имеет зависимостей и используется и бэкендом (API /api/economics),
 * и фронтендом (калькулятор в карточке товара), поэтому результаты совпадают.
 *
 * Налоговые правила актуальны на 2026 год:
 *  - НДС: общая ставка 22% (425-ФЗ от 28.11.2025, с 01.01.2026);
 *  - УСН: освобождение от НДС при доходе за прошлый год ≤ 20 млн ₽ в 2026,
 *    15 млн ₽ в 2027, 10 млн ₽ с 2028; иначе пониженные ставки 5% / 7%
 *    (или общая 22% с правом на вычеты);
 *  - НПД (422-ФЗ): 4% с физлиц / 6% с юрлиц, лимит 2,4 млн ₽ в год,
 *    перепродажа и маркированные товары запрещены;
 *  - ОСНО: НДС 22% + налог на прибыль 25%.
 * Пороговые значения вынесены в константы — их нужно проверять ежегодно.
 */

export type TaxRegime =
  | 'USN_INCOME' // УСН «Доходы»
  | 'USN_INCOME_MINUS_EXPENSES' // УСН «Доходы минус расходы»
  | 'NPD' // самозанятый
  | 'OSNO'; // общая система

/** Ставка НДС в процентах: 0 — освобождение (или НПД). */
export type VatRate = 0 | 5 | 7 | 10 | 22;

export interface UnitEconomicsInput {
  /** Цена продажи (до скидок за счёт маркетплейса), ₽ — база для комиссии. */
  price: number;
  /** Себестоимость единицы (закупка), ₽. */
  costPrice: number;
  /** Упаковка и маркировка, ₽/ед. */
  packagingCost?: number;
  /** Доставка до склада / маркетплейса (inbound), ₽/ед. */
  inboundLogisticsCost?: number;
  /** Комиссия маркетплейса, % от цены. */
  commissionPercent: number;
  /** Логистика маркетплейса до покупателя, ₽/ед. */
  marketplaceLogisticsCost?: number;
  /** Хранение на складе маркетплейса, ₽/ед. (в среднем за оборот). */
  storageCost?: number;
  /** Эквайринг / приём платежей, % от цены. */
  acquiringPercent?: number;
  /** Реклама (ДРР), % от цены. */
  advertisingPercent?: number;
  /** Доля возвратов/невыкупов, % (0..100). */
  returnRatePercent?: number;
  /** Стоимость обратной логистики одного возврата, ₽. */
  returnLogisticsCost?: number;
  /** Прочие расходы на единицу, ₽. */
  otherCosts?: number;
  /** Налоговый режим. */
  taxRegime: TaxRegime;
  /** Ставка налога режима, % (по умолчанию: УСН-Д 6, УСН-ДР 15, НПД 4, ОСНО 25). */
  taxRatePercent?: number;
  /** Ставка НДС, % (для НПД всегда 0). По умолчанию 0 для УСН/НПД и 22 для ОСНО. */
  vatRate?: VatRate;
  /**
   * Входящий НДС к вычету на единицу, ₽ (только для ставок 10/22% — при 5/7% вычетов нет).
   */
  vatDeductible?: number;
}

export interface UnitEconomicsResult {
  price: number;
  /** Выручка за вычетом ожидаемых возвратов, ₽. */
  effectiveRevenue: number;
  commission: number;
  acquiring: number;
  advertising: number;
  logistics: number;
  storage: number;
  returnsCost: number;
  /** Сумма, которую маркетплейс перечислит продавцу, ₽. */
  payout: number;
  /** Себестоимость + упаковка + inbound + прочее, ₽. */
  productCost: number;
  vat: number;
  incomeTax: number;
  /** Чистая прибыль на единицу, ₽. */
  netProfit: number;
  /** Маржинальность: прибыль / цена, %. */
  marginPercent: number;
  /** ROI: прибыль / себестоимость, %. */
  roiPercent: number;
  /** Цена безубыточности (прибыль = 0), ₽. */
  breakEvenPrice: number;
  warnings: string[];
}

export const DEFAULT_TAX_RATES: Record<TaxRegime, number> = {
  USN_INCOME: 6,
  USN_INCOME_MINUS_EXPENSES: 15,
  NPD: 4,
  OSNO: 25,
};

/** Минимальный налог на УСН «Доходы минус расходы», % от доходов. */
export const USN_MIN_TAX_PERCENT = 1;

/** Лимит дохода самозанятого за календарный год, ₽ (422-ФЗ). */
export const NPD_ANNUAL_LIMIT = 2_400_000;

/** Порог освобождения от НДС на УСН по году применения (доход за прошлый год), ₽. */
export const USN_VAT_EXEMPTION_THRESHOLD: Record<number, number> = {
  2025: 60_000_000,
  2026: 20_000_000,
  2027: 15_000_000,
  2028: 10_000_000,
};

/**
 * Пороги пониженных ставок НДС на УСН, ₽ (значения 2025 года, ежегодно индексируются —
 * перед использованием сверить с актуальным приказом/письмом ФНС).
 */
export const USN_REDUCED_VAT_LIMITS = { rate5UpTo: 272_500_000, rate7UpTo: 490_500_000 };

const round2 = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100;
const nz = (v: number | undefined): number => (Number.isFinite(v) ? (v as number) : 0);

/** НДС, включённый в сумму (выделение «сверху вниз»). */
export function vatIncluded(amount: number, rate: number): number {
  return rate > 0 ? (amount * rate) / (100 + rate) : 0;
}

/**
 * Подсказка ставки НДС для УСН по доходу за прошлый год.
 * Возвращает 0 при освобождении, иначе 5 / 7 / 22.
 */
export function suggestUsnVatRate(previousYearRevenue: number, year: number): VatRate {
  const knownYears = Object.keys(USN_VAT_EXEMPTION_THRESHOLD).map(Number).sort((a, b) => a - b);
  const applicableYear = knownYears.filter((y) => y <= year).pop() ?? knownYears[0]!;
  const exemption = USN_VAT_EXEMPTION_THRESHOLD[applicableYear]!;
  if (previousYearRevenue <= exemption) return 0;
  if (previousYearRevenue <= USN_REDUCED_VAT_LIMITS.rate5UpTo) return 5;
  if (previousYearRevenue <= USN_REDUCED_VAT_LIMITS.rate7UpTo) return 7;
  return 22;
}

function resolveVatRate(input: UnitEconomicsInput): number {
  if (input.taxRegime === 'NPD') return 0;
  if (input.vatRate !== undefined) return input.vatRate;
  return input.taxRegime === 'OSNO' ? 22 : 0;
}

/** Расчёт прибыли без поиска точки безубыточности (используется в бисекции). */
function computeCore(input: UnitEconomicsInput) {
  const price = Math.max(0, nz(input.price));
  const returnShare = Math.min(Math.max(nz(input.returnRatePercent), 0), 100) / 100;
  const soldShare = 1 - returnShare;

  // Проценты маркетплейса начисляются только на выкупленные единицы.
  const effectiveRevenue = price * soldShare;
  const commission = (effectiveRevenue * nz(input.commissionPercent)) / 100;
  const acquiring = (effectiveRevenue * nz(input.acquiringPercent)) / 100;
  const advertising = (price * nz(input.advertisingPercent)) / 100; // реклама тратится на все показы/заказы
  const logistics = nz(input.marketplaceLogisticsCost);
  const storage = nz(input.storageCost);
  const returnsCost = returnShare * nz(input.returnLogisticsCost);

  const payout = effectiveRevenue - commission - acquiring - logistics - storage - returnsCost;
  // Возвращённые единицы возвращаются на склад, поэтому закупочная себестоимость
  // списывается только по выкупленной доле; упаковка и inbound-логистика тратятся всегда.
  const productCost =
    nz(input.costPrice) * soldShare + nz(input.packagingCost) + nz(input.inboundLogisticsCost) + nz(input.otherCosts);

  const vatRate = resolveVatRate(input);
  const outputVat = vatIncluded(effectiveRevenue, vatRate);
  const vat = vatRate >= 10 ? Math.max(0, outputVat - nz(input.vatDeductible)) : outputVat;

  const taxRate = input.taxRatePercent ?? DEFAULT_TAX_RATES[input.taxRegime];
  // Расходы, уменьшающие базу (для УСН-ДР и ОСНО), — без НДС.
  const deductibleExpenses =
    commission + acquiring + advertising + logistics + storage + returnsCost + productCost;
  // Доход для налога — без НДС (НДС, уплаченный в бюджет, в доход не включается).
  const taxableIncome = effectiveRevenue - outputVat;

  let incomeTax: number;
  switch (input.taxRegime) {
    case 'USN_INCOME':
    case 'NPD':
      // Позиция ФНС: при агентской схеме доход продавца — вся сумма, оплаченная покупателем.
      incomeTax = (taxableIncome * taxRate) / 100;
      break;
    case 'USN_INCOME_MINUS_EXPENSES': {
      const base = taxableIncome - deductibleExpenses;
      incomeTax = Math.max((base * taxRate) / 100, (taxableIncome * USN_MIN_TAX_PERCENT) / 100);
      break;
    }
    case 'OSNO': {
      const base = taxableIncome - deductibleExpenses;
      incomeTax = base > 0 ? (base * taxRate) / 100 : 0;
      break;
    }
  }

  const netProfit = payout - advertising - productCost - vat - incomeTax;
  return {
    price,
    effectiveRevenue,
    commission,
    acquiring,
    advertising,
    logistics,
    storage,
    returnsCost,
    payout,
    productCost,
    vat,
    incomeTax,
    netProfit,
  };
}

/**
 * Находит цену, при которой выполняется целевое условие f(price) >= 0.
 * Прибыль монотонно не убывает с ростом цены, поэтому достаточно бисекции.
 */
function solvePrice(input: UnitEconomicsInput, f: (r: ReturnType<typeof computeCore>) => number): number {
  let lo = 0;
  let hi = Math.max(1, nz(input.price), nz(input.costPrice)) * 2;
  // расширяем верхнюю границу, пока условие не выполнится (с ограничением)
  for (let i = 0; i < 40 && f(computeCore({ ...input, price: hi })) < 0; i++) hi *= 2;
  if (f(computeCore({ ...input, price: hi })) < 0) return Number.POSITIVE_INFINITY;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (f(computeCore({ ...input, price: mid })) >= 0) hi = mid;
    else lo = mid;
  }
  return hi;
}

export function calculateUnitEconomics(input: UnitEconomicsInput): UnitEconomicsResult {
  const core = computeCore(input);
  const warnings: string[] = [];

  const percentSum = nz(input.commissionPercent) + nz(input.acquiringPercent) + nz(input.advertisingPercent);
  if (percentSum >= 100) warnings.push('Сумма процентных удержаний ≥ 100% — продажа всегда убыточна.');
  if (input.taxRegime === 'NPD') {
    warnings.push(
      'НПД: можно продавать только товары собственного производства; перепродажа и маркированные товары запрещены. Лимит дохода — 2,4 млн ₽ в год.',
    );
    if (input.vatRate) warnings.push('НПД: плательщики не являются плательщиками НДС — ставка НДС проигнорирована.');
  }
  if (input.taxRegime !== 'NPD' && input.taxRegime !== 'OSNO' && input.vatRate === undefined) {
    warnings.push('УСН: ставка НДС не указана, считаем освобождение (0%). Проверьте порог дохода (20 млн ₽ в 2026 г.).');
  }

  const breakEvenPrice = solvePrice(input, (r) => r.netProfit);
  const marginPercent = core.price > 0 ? (core.netProfit / core.price) * 100 : 0;
  const roiPercent = core.productCost > 0 ? (core.netProfit / core.productCost) * 100 : 0;

  return {
    price: round2(core.price),
    effectiveRevenue: round2(core.effectiveRevenue),
    commission: round2(core.commission),
    acquiring: round2(core.acquiring),
    advertising: round2(core.advertising),
    logistics: round2(core.logistics),
    storage: round2(core.storage),
    returnsCost: round2(core.returnsCost),
    payout: round2(core.payout),
    productCost: round2(core.productCost),
    vat: round2(core.vat),
    incomeTax: round2(core.incomeTax),
    netProfit: round2(core.netProfit),
    marginPercent: round2(marginPercent),
    roiPercent: round2(roiPercent),
    breakEvenPrice: Number.isFinite(breakEvenPrice) ? round2(breakEvenPrice) : breakEvenPrice,
    warnings,
  };
}

/**
 * Рекомендованная цена для целевой маржинальности (прибыль / цена, %).
 * Возвращает Infinity, если цель недостижима (например, сумма процентов ≥ 100%).
 */
export function recommendPrice(input: Omit<UnitEconomicsInput, 'price'>, targetMarginPercent: number): number {
  const full: UnitEconomicsInput = { ...input, price: 0 };
  const p = solvePrice(full, (r) => r.netProfit - (r.price * targetMarginPercent) / 100);
  return Number.isFinite(p) ? round2(p) : p;
}

/**
 * Чувствительность прибыли к изменению цены: шаги в процентах от текущей цены.
 */
export function priceSensitivity(
  input: UnitEconomicsInput,
  stepsPercent: number[] = [-20, -10, -5, 0, 5, 10, 20],
): Array<{ changePercent: number; price: number; netProfit: number; marginPercent: number }> {
  return stepsPercent.map((s) => {
    const r = calculateUnitEconomics({ ...input, price: input.price * (1 + s / 100) });
    return { changePercent: s, price: r.price, netProfit: r.netProfit, marginPercent: r.marginPercent };
  });
}
