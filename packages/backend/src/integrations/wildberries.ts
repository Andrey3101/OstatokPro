import { AxiosInstance } from 'axios';
import { chunk, createHttp, readOnly } from './http';
import {
  MarketplaceApiError,
  MarketplaceClient,
  MarketplaceCredentials,
  MarketplaceOrder,
  MarketplaceProduct,
  MarketplaceWarehouse,
  StockUpdate,
  StockUpdateResult,
} from './types';

/**
 * Wildberries Seller API (актуально на 10.2026).
 * Авторизация: заголовок `Authorization: <token>` (без Bearer). Для облачного сервиса
 * WB требует «сервисный» токен из каталога решений; персональный токен передавать
 * сторонним сервисам запрещено. Срок жизни токена — 180 дней.
 *
 * Изменения, учтённые в клиенте:
 *  - домен suppliers-api.wildberries.ru заменён на сервисные домены (*-api.wildberries.ru);
 *  - остатки FBS управляются по chrtId (sku не используется с 09.02.2026);
 *  - карточки: POST /content/v2/get/cards/list (v1 cursor/list отключён).
 */
const HOSTS = {
  common: 'https://common-api.wildberries.ru',
  content: 'https://content-api.wildberries.ru',
  marketplace: 'https://marketplace-api.wildberries.ru',
} as const;

interface WbCard {
  nmID: number;
  vendorCode: string;
  title?: string;
  brand?: string;
  sizes?: Array<{ chrtID: number; techSize?: string; skus?: string[] }>;
}

interface WbOrder {
  id: number;
  rid?: string;
  createdAt: string;
  nmId?: number;
  chrtId?: number;
  article?: string;
  skus?: string[];
  price?: number;
  convertedPrice?: number;
  currencyCode?: number;
}

export class WildberriesClient implements MarketplaceClient {
  readonly code = 'WILDBERRIES' as const;
  private readonly common: AxiosInstance;
  private readonly content: AxiosInstance;
  private readonly marketplace: AxiosInstance;

  constructor(private readonly creds: MarketplaceCredentials) {
    const headers = { Authorization: creds.apiKey };
    this.common = createHttp(this.code, HOSTS.common, headers);
    this.content = createHttp(this.code, HOSTS.content, headers);
    this.marketplace = createHttp(this.code, HOSTS.marketplace, headers);
  }

  async testConnection() {
    // /ping проверяет, что категория токена подходит сервису; seller-info — имя продавца
    await this.content.get('/ping');
    await this.marketplace.get('/ping');
    const { data } = await this.common.get<{ name?: string; tradeMark?: string }>('/api/v1/seller-info');
    return { ok: true as const, account: data?.tradeMark || data?.name };
  }

  async listWarehouses(): Promise<MarketplaceWarehouse[]> {
    const { data } = await this.marketplace.get<Array<{ id: number; name: string; isDeleting?: boolean }>>('/api/v3/warehouses');
    return (data ?? []).filter((w) => !w.isDeleting).map((w) => ({ id: String(w.id), name: w.name }));
  }

  /** Карточки товаров; каждый размер (chrtID) — отдельная позиция учёта. */
  async listProducts(): Promise<MarketplaceProduct[]> {
    const result: MarketplaceProduct[] = [];
    let cursor: { limit: number; updatedAt?: string; nmID?: number } = { limit: 100 };
    for (let page = 0; page < 1000; page++) {
      const { data } = await this.content.post<{ cards: WbCard[]; cursor: { updatedAt: string; nmID: number; total: number } }>(
        '/content/v2/get/cards/list?locale=ru',
        { settings: { sort: { ascending: true }, filter: { withPhoto: -1 }, cursor } },
        readOnly(),
      );
      for (const card of data.cards ?? []) {
        const sizes = card.sizes?.length ? card.sizes : [{ chrtID: 0, skus: [] as string[] }];
        for (const size of sizes) {
          const multi = sizes.length > 1;
          result.push({
            externalId: String(card.nmID),
            offerId: multi ? `${card.vendorCode}/${size.techSize ?? size.chrtID}` : card.vendorCode,
            ...(size.chrtID ? { chrtId: String(size.chrtID) } : {}),
            ...(size.skus?.[0] ? { barcode: size.skus[0] } : {}),
            name: [card.title, size.techSize && multi ? `(${size.techSize})` : ''].filter(Boolean).join(' ') || card.vendorCode,
          });
        }
      }
      if (!data.cursor || data.cursor.total < cursor.limit) break;
      cursor = { limit: 100, updatedAt: data.cursor.updatedAt, nmID: data.cursor.nmID };
    }
    return result;
  }

  /** Сборочные задания FBS за период (максимум 30 дней за запрос). */
  async listOrders(since: Date): Promise<MarketplaceOrder[]> {
    const orders: MarketplaceOrder[] = [];
    const now = Math.floor(Date.now() / 1000);
    let from = Math.floor(since.getTime() / 1000);
    while (from < now) {
      const to = Math.min(from + 30 * 24 * 3600, now);
      let next = 0;
      for (let page = 0; page < 1000; page++) {
        const { data } = await this.marketplace.get<{ next: number; orders: WbOrder[] }>('/api/v3/orders', {
          params: { limit: 1000, next, dateFrom: from, dateTo: to },
        });
        for (const o of data.orders ?? []) orders.push(this.mapOrder(o));
        if (!data.orders?.length || !data.next) break;
        next = data.next;
      }
      from = to;
    }
    return orders;
  }

  private mapOrder(o: WbOrder): MarketplaceOrder {
    // суммы в API WB передаются в копейках
    const price = (o.convertedPrice ?? o.price ?? 0) / 100;
    return {
      externalId: String(o.id),
      status: 'NEW',
      scheme: 'FBS',
      orderedAt: new Date(o.createdAt),
      totalAmount: price,
      currency: 'RUB',
      cancelled: false,
      items: [
        {
          ...(o.article ? { offerId: o.article } : {}),
          ...(o.nmId ? { externalProductId: String(o.nmId) } : {}),
          ...(o.chrtId ? { chrtId: String(o.chrtId) } : {}),
          ...(o.skus?.[0] ? { barcode: o.skus[0] } : {}),
          quantity: 1, // одно сборочное задание WB = одна единица товара
          price,
        },
      ],
    };
  }

  /** Обновление остатков FBS: PUT /api/v3/stocks/{warehouseId}, до 1000 позиций, по chrtId. */
  async updateStocks(items: StockUpdate[]): Promise<StockUpdateResult[]> {
    const warehouseId = this.creds.warehouseId;
    if (!warehouseId) throw new MarketplaceApiError('Не выбран склад продавца WB для выгрузки остатков', this.code);
    const results: StockUpdateResult[] = [];
    const valid = items.filter((i) => i.chrtId);
    for (const i of items.filter((x) => !x.chrtId)) {
      results.push({ offerId: i.offerId, ok: false, error: 'Нет chrtId — выполните синхронизацию карточек' });
    }
    for (const part of chunk(valid, 1000)) {
      try {
        await this.marketplace.put(`/api/v3/stocks/${warehouseId}`, {
          stocks: part.map((i) => ({ chrtId: Number(i.chrtId), amount: Math.max(0, Math.floor(i.quantity)) })),
        });
        results.push(...part.map((i) => ({ offerId: i.offerId, ok: true })));
      } catch (error) {
        results.push(...part.map((i) => ({ offerId: i.offerId, ok: false, error: (error as Error).message })));
      }
    }
    return results;
  }
}
