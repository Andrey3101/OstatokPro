import { Prisma } from '@prisma/client';
import { prisma } from '../database/connection';
import { logger } from '../utils/logger';
import { applyStockChange, setStock, StockReason } from './stockService';
import { pushStocks } from './marketplaceSyncService';

/**
 * Сканирование штрихкодов и кодов маркировки → изменение единого остатка →
 * автоматическая выгрузка остатка на все подключённые маркетплейсы.
 */

export type ScanSessionType = 'RECEIVING' | 'SHIPPING' | 'RETURN' | 'WRITE_OFF' | 'INVENTORY';

/** Влияние одного скана на остаток для каждого типа сессии. */
const SESSION_EFFECT: Record<string, { sign: 1 | -1; reason: StockReason } | undefined> = {
  RECEIVING: { sign: 1, reason: 'RECEIVING' },
  SHIPPING: { sign: -1, reason: 'SALE' },
  RETURN: { sign: 1, reason: 'RETURN' },
  WRITE_OFF: { sign: -1, reason: 'WRITE_OFF' },
  // INVENTORY: количество накапливается в сессии и применяется при завершении (см. completeInventorySession)
};

export interface ParsedCode {
  raw: string;
  /** Штрихкод для поиска товара (EAN-13/EAN-8/UPC или исходная строка) */
  barcode: string;
  gtin?: string;
  serial?: string;
  /** Код маркировки «Честный знак» (DataMatrix: 01<GTIN>21<serial>…) */
  isMarkingCode: boolean;
  checksumValid: boolean | null;
}

/** Контрольная цифра GTIN (EAN-8, UPC-A, EAN-13, GTIN-14): веса 3/1 справа налево. */
export function isValidGtin(code: string): boolean {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  const digits = code.split('').map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

/** Разбор отсканированной строки: обычный штрихкод или код маркировки. */
export function parseScannedCode(raw: string): ParsedCode {
  const code = raw.trim();
  const dm = /^(?:\]d2)?01(\d{14})21([\x21-\x7e]{1,20}?)(?:\x1d|$)/.exec(code);
  if (dm) {
    const gtin = dm[1]!;
    // В карточках товаров обычно хранится EAN-13 — GTIN-14 без ведущего нуля
    const barcode = gtin.startsWith('0') ? gtin.slice(1) : gtin;
    return { raw: code, barcode, gtin, serial: dm[2]!, isMarkingCode: true, checksumValid: isValidGtin(gtin) };
  }
  const numeric = /^\d+$/.test(code);
  return { raw: code, barcode: code, isMarkingCode: false, checksumValid: numeric ? isValidGtin(code) : null };
}

function schedulePush(userId: string, productIds: string[]) {
  pushStocks(userId, productIds).catch((e) => logger.warn('Фоновая выгрузка остатков не удалась', { error: (e as Error).message }));
}

export class BarcodeScanService {
  static async processScannedBarcode(rawCode: string, sessionId: string, userId: string, location?: string, quantity = 1) {
    const parsed = parseScannedCode(rawCode);
    if (parsed.checksumValid === false) {
      return { success: false as const, barcode: parsed.raw, message: 'Неверная контрольная цифра штрихкода', errorCode: 'INVALID_CHECKSUM' };
    }

    const session = await prisma.scanSession.findFirst({ where: { id: sessionId, userId } });
    if (!session) return { success: false as const, barcode: parsed.raw, message: 'Сессия не найдена', errorCode: 'SESSION_NOT_FOUND' };
    if (session.status !== 'ACTIVE') return { success: false as const, barcode: parsed.raw, message: 'Сессия завершена', errorCode: 'SESSION_CLOSED' };

    const candidates = [parsed.barcode, ...(parsed.gtin ? [parsed.gtin] : [])];
    const product = await prisma.product.findFirst({ where: { userId, barcode: { in: candidates } } });
    if (!product) {
      return {
        success: false as const,
        barcode: parsed.barcode,
        message: 'Товар не найден. Создайте товар или синхронизируйте карточки маркетплейсов.',
        errorCode: 'PRODUCT_NOT_FOUND',
      };
    }

    // Один код маркировки нельзя провести дважды в одной сессии
    const items = (session.scannedItems as Array<Record<string, unknown>>) ?? [];
    if (parsed.isMarkingCode && items.some((i) => i['markingCode'] === parsed.raw)) {
      return { success: false as const, barcode: parsed.barcode, message: 'Этот код маркировки уже отсканирован', errorCode: 'DUPLICATE_MARKING_CODE' };
    }
    const qty = parsed.isMarkingCode ? 1 : quantity; // код маркировки — всегда одна единица

    const effect = SESSION_EFFECT[session.type];
    let quantityAfter: number | undefined;
    await prisma.$transaction(async (tx) => {
      if (effect) {
        quantityAfter = await applyStockChange(
          { userId, productId: product.id, delta: effect.sign * qty, reason: effect.reason, source: 'SCAN', refId: session.id },
          tx,
        );
      }
      items.push({
        barcode: parsed.barcode,
        ...(parsed.isMarkingCode ? { markingCode: parsed.raw, gtin: parsed.gtin, serial: parsed.serial } : {}),
        productId: product.id,
        productName: product.name,
        quantity: qty,
        location: location ?? null,
        scannedAt: new Date().toISOString(),
      });
      await tx.scanSession.update({ where: { id: session.id }, data: { scannedItems: items as unknown as Prisma.InputJsonValue } });
    });

    if (effect) schedulePush(userId, [product.id]);
    return {
      success: true as const,
      barcode: parsed.barcode,
      product,
      quantity: qty,
      quantityAfter,
      location,
      isMarkingCode: parsed.isMarkingCode,
      message: 'Штрихкод обработан',
    };
  }

  /**
   * Завершение инвентаризации: фактические количества из сессии становятся остатком
   * (только для отсканированных товаров), расхождения пишутся в журнал движений.
   */
  static async completeInventorySession(sessionId: string, userId: string): Promise<{ products: number }> {
    const session = await prisma.scanSession.findFirst({ where: { id: sessionId, userId, type: 'INVENTORY' } });
    if (!session) return { products: 0 };
    const counted = new Map<string, number>();
    for (const item of (session.scannedItems as Array<{ productId?: string; quantity?: number }>) ?? []) {
      if (item.productId) counted.set(item.productId, (counted.get(item.productId) ?? 0) + (item.quantity ?? 1));
    }
    for (const [productId, qty] of counted) await setStock(userId, productId, qty, 'SCAN');
    if (counted.size) schedulePush(userId, [...counted.keys()]);
    return { products: counted.size };
  }

  static async getScanStatistics(userId: string, period: string = 'today') {
    const now = new Date();
    const startDate =
      period === 'week'
        ? new Date(now.getTime() - 7 * 864e5)
        : period === 'month'
          ? new Date(now.getFullYear(), now.getMonth(), 1)
          : new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sessions = await prisma.scanSession.findMany({ where: { userId, startedAt: { gte: startDate } } });
    const productsCount: Record<string, number> = {};
    let totalScanned = 0;
    for (const s of sessions) {
      const items = (s.scannedItems as Array<{ productId?: string; quantity?: number }>) ?? [];
      totalScanned += items.length;
      for (const i of items) if (i.productId) productsCount[i.productId] = (productsCount[i.productId] ?? 0) + (i.quantity ?? 1);
    }
    return { totalSessions: sessions.length, totalScanned, totalProducts: Object.keys(productsCount).length, productsCount, period };
  }

  static async printLabelForScannedProduct(productId: string, userId: string, companyId: string, templateId?: string) {
    try {
      const { LabelPrintService } = await import('./labelPrintService');
      const service = new LabelPrintService();
      const job = await service.createProductLabel({ productId, userId, companyId, ...(templateId ? { templateId } : {}) });
      const completed = await service.executePrintJob(job.id);
      return { success: true, message: 'Этикетка сформирована', printJob: completed };
    } catch (error) {
      logger.error('Ошибка печати этикетки', { error: (error as Error).message });
      return { success: false, message: 'Ошибка печати этикетки', error: (error as Error).message };
    }
  }
}
