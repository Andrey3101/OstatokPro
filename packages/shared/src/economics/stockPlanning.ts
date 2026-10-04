/**
 * Планирование остатков: прогноз исчерпания и распределение единого
 * физического остатка между каналами продаж (маркетплейсами).
 *
 * Ключевая идея OstatokPro — «единый остаток»: товар физически лежит на складе
 * продавца (FBS/DBS), а маркетплейсам передаётся рассчитанный доступный остаток.
 * Чтобы не допустить продажу одного и того же товара на двух площадках за время
 * между синхронизациями, из доступного остатка вычитается страховой буфер,
 * зависящий от скорости продаж и задержки синхронизации.
 */

export interface DailySales {
  /** Дата в формате YYYY-MM-DD. */
  date: string;
  quantity: number;
}

export interface DemandStats {
  /** Средние продажи в день. */
  avgDaily: number;
  /** Стандартное отклонение дневных продаж. */
  stdDaily: number;
  /** Число дней в окне наблюдения. */
  days: number;
}

/** Статистика спроса по ряду дневных продаж (дни без продаж нужно передавать с quantity = 0). */
export function demandStats(series: DailySales[]): DemandStats {
  const days = series.length;
  if (days === 0) return { avgDaily: 0, stdDaily: 0, days: 0 };
  const values = series.map((s) => Math.max(0, s.quantity));
  const avg = values.reduce((a, b) => a + b, 0) / days;
  const variance = values.reduce((a, v) => a + (v - avg) ** 2, 0) / days;
  return { avgDaily: avg, stdDaily: Math.sqrt(variance), days };
}

/**
 * Достраивает ряд нулями для дней без продаж в интервале [from, to] (включительно).
 */
export function fillDailySeries(points: DailySales[], from: Date, to: Date): DailySales[] {
  const byDate = new Map<string, number>();
  for (const p of points) byDate.set(p.date, (byDate.get(p.date) ?? 0) + p.quantity);
  const out: DailySales[] = [];
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const end = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate());
  while (d.getTime() <= end) {
    const key = d.toISOString().slice(0, 10);
    out.push({ date: key, quantity: byDate.get(key) ?? 0 });
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** z-оценки для уровня сервиса (вероятность не уйти в ноль за время пополнения). */
const Z_BY_SERVICE_LEVEL: Array<[number, number]> = [
  [0.5, 0],
  [0.8, 0.84],
  [0.9, 1.28],
  [0.95, 1.65],
  [0.98, 2.05],
  [0.99, 2.33],
];

export function zForServiceLevel(level: number): number {
  let z = 0;
  for (const [l, v] of Z_BY_SERVICE_LEVEL) if (level >= l) z = v;
  return z;
}

export interface StockForecastInput {
  /** Доступный остаток (без резерва), шт. */
  available: number;
  demand: DemandStats;
  /** Срок пополнения (заказ поставщику + доставка), дней. */
  leadTimeDays: number;
  /** Целевой уровень сервиса, 0.5..0.99. По умолчанию 0.95. */
  serviceLevel?: number;
  /** На сколько дней вперёд держать запас после пополнения. По умолчанию 30. */
  coverageDays?: number;
}

export interface StockForecast {
  /** Через сколько дней остаток закончится (Infinity — продаж нет). */
  daysOfStock: number;
  /** Страховой запас, шт. */
  safetyStock: number;
  /** Точка заказа: при остатке ниже — пора заказывать, шт. */
  reorderPoint: number;
  /** Рекомендуемый объём заказа, шт. */
  recommendedOrderQty: number;
  status: 'OUT_OF_STOCK' | 'CRITICAL' | 'REORDER' | 'OK' | 'NO_SALES';
}

export function forecastStock(input: StockForecastInput): StockForecast {
  const { available, demand, leadTimeDays } = input;
  const z = zForServiceLevel(input.serviceLevel ?? 0.95);
  const coverage = input.coverageDays ?? 30;
  const avg = demand.avgDaily;

  const safetyStock = Math.ceil(z * demand.stdDaily * Math.sqrt(Math.max(leadTimeDays, 0)));
  const reorderPoint = Math.ceil(avg * leadTimeDays + safetyStock);
  const daysOfStock = avg > 0 ? Math.max(available, 0) / avg : Number.POSITIVE_INFINITY;
  const target = Math.ceil(avg * (leadTimeDays + coverage) + safetyStock);
  const recommendedOrderQty = Math.max(0, target - Math.max(available, 0));

  let status: StockForecast['status'];
  if (available <= 0) status = 'OUT_OF_STOCK';
  else if (avg === 0) status = 'NO_SALES';
  else if (daysOfStock < leadTimeDays) status = 'CRITICAL';
  else if (available <= reorderPoint) status = 'REORDER';
  else status = 'OK';

  return {
    daysOfStock: Number.isFinite(daysOfStock) ? Math.round(daysOfStock * 10) / 10 : daysOfStock,
    safetyStock,
    reorderPoint,
    recommendedOrderQty,
    status,
  };
}

export interface ChannelAllocationInput {
  /** Идентификатор канала (интеграции маркетплейса). */
  channelId: string;
  /** Вес для пропорционального режима (например, доля продаж канала). */
  weight?: number;
  /** Минимум, который нужно показать на канале (если хватает остатка). */
  minQuantity?: number;
  /** Канал временно отключён — передаём 0. */
  paused?: boolean;
}

export interface AllocationOptions {
  /**
   * mirror — каждому каналу показывается весь доступный остаток за вычетом буфера
   *          (быстрые продажи, риск овербукинга покрывается буфером);
   * proportional — остаток делится между каналами по весам (без пересечений).
   */
  mode: 'mirror' | 'proportional';
  /** Страховой буфер, шт. (см. syncSafetyBuffer). */
  safetyBuffer?: number;
}

/**
 * Буфер против двойной продажи: ожидаемые продажи всех каналов за время,
 * пока остатки на площадках ещё не обновлены (задержка синхронизации).
 */
export function syncSafetyBuffer(avgDailySalesAllChannels: number, syncLagMinutes: number, channels: number): number {
  if (channels <= 1) return 0;
  const expected = (avgDailySalesAllChannels * syncLagMinutes) / (24 * 60);
  return Math.ceil(expected * (channels - 1));
}

/**
 * Распределяет физический доступный остаток между каналами.
 * Возвращает количество, которое нужно передать в каждый канал.
 */
export function allocateStock(
  available: number,
  channels: ChannelAllocationInput[],
  options: AllocationOptions,
): Record<string, number> {
  const result: Record<string, number> = {};
  const active = channels.filter((c) => !c.paused);
  for (const c of channels) result[c.channelId] = 0;
  const pool = Math.max(0, Math.floor(available) - Math.max(0, Math.floor(options.safetyBuffer ?? 0)));
  if (pool === 0 || active.length === 0) return result;

  if (options.mode === 'mirror') {
    for (const c of active) result[c.channelId] = pool;
    return result;
  }

  // proportional: сначала минимальные гарантии, затем остаток по весам (метод наибольших остатков)
  let rest = pool;
  for (const c of active) {
    const give = Math.min(rest, Math.max(0, Math.floor(c.minQuantity ?? 0)));
    result[c.channelId] = give;
    rest -= give;
  }
  if (rest <= 0) return result;
  let weights = active.map((c) => Math.max(0, c.weight ?? 1));
  if (weights.every((w) => w === 0)) weights = active.map(() => 1);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const shares = active.map((c, i) => {
    const exact = (rest * weights[i]!) / totalWeight;
    return { id: c.channelId, floor: Math.floor(exact), frac: exact - Math.floor(exact) };
  });
  let distributed = 0;
  for (const s of shares) {
    result[s.id] = (result[s.id] ?? 0) + s.floor;
    distributed += s.floor;
  }
  let left = rest - distributed;
  for (const s of [...shares].sort((a, b) => b.frac - a.frac)) {
    if (left <= 0) break;
    result[s.id] = (result[s.id] ?? 0) + 1;
    left--;
  }
  return result;
}
