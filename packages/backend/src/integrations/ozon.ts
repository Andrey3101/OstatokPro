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
 * Ozon Seller API (актуально на 10.2026). Заголовки Client-Id и Api-Key.
 * Новые API-ключи с 03.09.2026 действуют 3 месяца — храните дату окончания.
 *
 * Версии методов:
 *  - товары: /v3/product/list, /v3/product/info/list (v2 отключены в 2025);
 *  - склады: /v2/warehouse/list (v1 отключён в 2026);
 *  - остатки: /v2/products/stocks (обязателен warehouse_id, ≤100 позиций);
 *  - отправления FBS: /v4/posting/fbs/list (v3 отключён 31.08.2026);
 *  - отправления FBO: /v3/posting/fbo/list (v2 отключён 31.08.2026).
 */
const BASE_URL = 'https://api-seller.ozon.ru';

interface OzonPostingProduct {
  offer_id?: string;
  sku?: number;
  name?: string;
  quantity: number;
  /** v3 — строка, v4 — объект { amount, currency } */
  price?: string | { amount?: string | number; currency?: string };
}

interface OzonPosting {
  posting_number: string;
  status: string;
  in_process_at?: string;
  created_at?: string;
  products?: OzonPostingProduct[];
}

const CANCELLED = new Set(['cancelled', 'cancelled_from_split_pending']);

function priceOf(p: OzonPostingProduct): number {
  const raw = typeof p.price === 'object' && p.price !== null ? p.price.amount : p.price;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

export class OzonClient implements MarketplaceClient {
  readonly code = 'OZON' as const;
  private readonly http: AxiosInstance;

  constructor(private readonly creds: MarketplaceCredentials) {
    if (!creds.clientId) throw new MarketplaceApiError('Для Ozon нужен Client-Id', this.code);
    this.http = createHttp(this.code, BASE_URL, { 'Client-Id': creds.clientId, 'Api-Key': creds.apiKey });
  }

  async testConnection() {
    await this.http.post('/v3/product/list', { filter: { visibility: 'ALL' }, last_id: '', limit: 1 }, readOnly());
    return { ok: true as const, account: `Client-Id ${this.creds.clientId}` };
  }

  async listWarehouses(): Promise<MarketplaceWarehouse[]> {
    const out: MarketplaceWarehouse[] = [];
    let cursor = '';
    for (let page = 0; page < 100; page++) {
      const { data } = await this.http.post<{ warehouses: Array<{ warehouse_id: number; name: string }>; cursor?: string; has_next?: boolean }>(
        '/v2/warehouse/list',
        { limit: 100, cursor },
        readOnly(),
      );
      out.push(...(data.warehouses ?? []).map((w) => ({ id: String(w.warehouse_id), name: w.name })));
      if (!data.has_next || !data.cursor) break;
      cursor = data.cursor;
    }
    return out;
  }

  async listProducts(): Promise<MarketplaceProduct[]> {
    const ids: number[] = [];
    let lastId = '';
    for (let page = 0; page < 1000; page++) {
      const { data } = await this.http.post<{ result: { items: Array<{ product_id: number; archived?: boolean }>; last_id: string } }>(
        '/v3/product/list',
        { filter: { visibility: 'ALL' }, last_id: lastId, limit: 1000 },
        readOnly(),
      );
      const items = data.result?.items ?? [];
      ids.push(...items.filter((i) => !i.archived).map((i) => i.product_id));
      if (!items.length || !data.result.last_id) break;
      lastId = data.result.last_id;
    }

    const products: MarketplaceProduct[] = [];
    for (const part of chunk(ids, 1000)) {
      const { data } = await this.http.post<{
        items: Array<{ id: number; offer_id: string; name: string; barcodes?: string[]; price?: string }>;
      }>('/v3/product/info/list', { product_id: part }, readOnly());
      for (const p of data.items ?? []) {
        const price = Number(p.price);
        products.push({
          externalId: String(p.id),
          offerId: p.offer_id,
          name: p.name,
          ...(p.barcodes?.[0] ? { barcode: p.barcodes[0] } : {}),
          ...(Number.isFinite(price) ? { price } : {}),
        });
      }
    }
    return products;
  }

  async listOrders(since: Date): Promise<MarketplaceOrder[]> {
    const to = new Date();
    const filter = { since: since.toISOString(), to: to.toISOString() };
    const result: MarketplaceOrder[] = [];

    // FBS — курсорная пагинация, limit ≤ 100
    let cursor = '';
    for (let page = 0; page < 1000; page++) {
      const { data } = await this.http.post<{ postings: OzonPosting[]; has_next?: boolean; cursor?: string }>(
        '/v4/posting/fbs/list',
        { cursor, filter, limit: 100, sort_dir: 'ASC' },
        readOnly(),
      );
      result.push(...(data.postings ?? []).map((p) => this.mapPosting(p, 'FBS')));
      if (!data.has_next || !data.cursor) break;
      cursor = data.cursor;
    }

    // FBO — для аналитики продаж (остатки FBO лежат на складах Ozon и не списываются с нашего склада)
    cursor = '';
    for (let page = 0; page < 1000; page++) {
      const { data } = await this.http.post<{ postings: OzonPosting[]; has_next?: boolean; cursor?: string }>(
        '/v3/posting/fbo/list',
        { cursor, filter, limit: 100, sort_dir: 'ASC' },
        readOnly(),
      );
      result.push(...(data.postings ?? []).map((p) => this.mapPosting(p, 'FBO')));
      if (!data.has_next || !data.cursor) break;
      cursor = data.cursor;
    }
    return result;
  }

  private mapPosting(p: OzonPosting, scheme: 'FBS' | 'FBO'): MarketplaceOrder {
    const items = (p.products ?? []).map((x) => ({
      ...(x.offer_id ? { offerId: x.offer_id } : {}),
      ...(x.sku ? { externalProductId: String(x.sku) } : {}),
      ...(x.name ? { name: x.name } : {}),
      quantity: x.quantity,
      price: priceOf(x),
    }));
    return {
      externalId: p.posting_number,
      status: p.status,
      scheme,
      orderedAt: new Date(p.in_process_at ?? p.created_at ?? Date.now()),
      totalAmount: items.reduce((s, i) => s + (i.price ?? 0) * i.quantity, 0),
      currency: 'RUB',
      cancelled: CANCELLED.has(p.status),
      items,
    };
  }

  async updateStocks(items: StockUpdate[]): Promise<StockUpdateResult[]> {
    const warehouseId = this.creds.warehouseId;
    if (!warehouseId) throw new MarketplaceApiError('Не выбран склад Ozon (FBS) для выгрузки остатков', this.code);
    const results: StockUpdateResult[] = [];
    for (const part of chunk(items, 100)) {
      const { data } = await this.http.post<{
        result: Array<{ offer_id: string; updated: boolean; errors?: Array<{ code: string; message: string }> }>;
      }>('/v2/products/stocks', {
        stocks: part.map((i) => ({
          offer_id: i.offerId,
          ...(i.externalId ? { product_id: Number(i.externalId) } : {}),
          stock: Math.max(0, Math.floor(i.quantity)),
          warehouse_id: Number(warehouseId),
        })),
      });
      for (const r of data.result ?? []) {
        results.push({
          offerId: r.offer_id,
          ok: r.updated,
          ...(r.updated ? {} : { error: r.errors?.map((e) => e.message || e.code).join('; ') || 'не обновлено' }),
        });
      }
    }
    return results;
  }
}
