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
 * Яндекс Маркет Partner API (актуально на 10.2026).
 * Авторизация: заголовок `Api-Key` (OAuth-токены устарели).
 * Пагинация — только pageToken/limit (page/pageSize отключены с 05.10.2026).
 * Заказы: POST /v1/businesses/{businessId}/orders (GET /v2/campaigns/{id}/orders
 * будет отключён 12.04.2027). Глобально — не более 4 параллельных запросов.
 */
const BASE_URL = 'https://api.partner.market.yandex.ru';

interface YmOrder {
  orderId?: number;
  id?: number;
  status: string;
  programType?: string;
  creationDate?: string;
  items?: Array<{ offerId?: string; offerName?: string; count: number; prices?: { payment?: { value?: number } } }>;
}

export class YandexMarketClient implements MarketplaceClient {
  readonly code = 'YANDEX_MARKET' as const;
  private readonly http: AxiosInstance;

  constructor(private readonly creds: MarketplaceCredentials) {
    this.http = createHttp(this.code, BASE_URL, { 'Api-Key': creds.apiKey });
  }

  private requireCampaign(): string {
    if (!this.creds.campaignId) throw new MarketplaceApiError('Не указан ID кампании (магазина) Яндекс Маркета', this.code);
    return this.creds.campaignId;
  }

  private async requireBusiness(): Promise<string> {
    if (this.creds.businessId) return this.creds.businessId;
    const campaigns = await this.listCampaigns();
    const own = campaigns.find((c) => String(c.id) === this.creds.campaignId) ?? campaigns[0];
    if (!own?.business?.id) throw new MarketplaceApiError('Не удалось определить ID кабинета (businessId)', this.code);
    return String(own.business.id);
  }

  async listCampaigns(): Promise<Array<{ id: number; domain?: string; business?: { id: number; name?: string }; placementType?: string }>> {
    const out: Array<{ id: number; domain?: string; business?: { id: number; name?: string }; placementType?: string }> = [];
    let pageToken: string | undefined;
    for (let page = 0; page < 50; page++) {
      const { data } = await this.http.get('/v2/campaigns', { params: { limit: 100, ...(pageToken ? { pageToken } : {}) } });
      out.push(...(data.campaigns ?? []));
      pageToken = data.paging?.nextPageToken;
      if (!pageToken) break;
    }
    return out;
  }

  async testConnection() {
    const campaigns = await this.listCampaigns();
    const campaign = this.creds.campaignId ? campaigns.find((c) => String(c.id) === this.creds.campaignId) : campaigns[0];
    if (!campaign) throw new MarketplaceApiError('Кампания не найдена или нет доступа по этому ключу', this.code);
    return { ok: true as const, account: campaign.domain ?? campaign.business?.name ?? String(campaign.id) };
  }

  /** В Партнёрском API склады продавца привязаны к кампании; используем кампанию как «склад». */
  async listWarehouses(): Promise<MarketplaceWarehouse[]> {
    const campaigns = await this.listCampaigns();
    return campaigns.map((c) => ({ id: String(c.id), name: `${c.domain ?? c.id} (${c.placementType ?? 'FBS'})` }));
  }

  async listProducts(): Promise<MarketplaceProduct[]> {
    const businessId = await this.requireBusiness();
    const out: MarketplaceProduct[] = [];
    let pageToken: string | undefined;
    for (let page = 0; page < 10_000; page++) {
      const { data } = await this.http.post(
        `/v2/businesses/${businessId}/offer-mappings`,
        { archived: false },
        readOnly({ params: { limit: 100, ...(pageToken ? { page_token: pageToken } : {}) } }),
      );
      for (const m of data.result?.offerMappings ?? []) {
        const offer = m.offer ?? {};
        out.push({
          ...(m.mapping?.marketSku ? { externalId: String(m.mapping.marketSku) } : {}),
          offerId: offer.offerId,
          name: offer.name ?? offer.offerId,
          ...(offer.barcodes?.[0] ? { barcode: offer.barcodes[0] } : {}),
          ...(offer.basicPrice?.value ? { price: Number(offer.basicPrice.value) } : {}),
        });
      }
      pageToken = data.result?.paging?.nextPageToken;
      if (!pageToken) break;
    }
    return out;
  }

  async listOrders(since: Date): Promise<MarketplaceOrder[]> {
    const businessId = await this.requireBusiness();
    const out: MarketplaceOrder[] = [];
    const now = new Date();
    let from = since;
    while (from < now) {
      // окно запроса — не более 30 дней
      const to = new Date(Math.min(from.getTime() + 30 * 24 * 3600 * 1000, now.getTime()));
      let pageToken: string | undefined;
      for (let page = 0; page < 10_000; page++) {
        const { data } = await this.http.post(
          `/v1/businesses/${businessId}/orders`,
          {
            ...(this.creds.campaignId ? { campaignIds: [Number(this.creds.campaignId)] } : {}),
            dates: { updateDateFrom: from.toISOString(), updateDateTo: to.toISOString() },
          },
          readOnly({ params: { limit: 50, ...(pageToken ? { pageToken } : {}) } }),
        );
        out.push(...((data.orders ?? []) as YmOrder[]).map((o) => this.mapOrder(o)));
        pageToken = data.paging?.nextPageToken;
        if (!pageToken) break;
      }
      from = to;
    }
    return out;
  }

  private mapOrder(o: YmOrder): MarketplaceOrder {
    const items = (o.items ?? []).map((i) => ({
      ...(i.offerId ? { offerId: i.offerId } : {}),
      ...(i.offerName ? { name: i.offerName } : {}),
      quantity: i.count,
      price: Number(i.prices?.payment?.value ?? 0),
    }));
    const program = (o.programType ?? 'FBS').toUpperCase();
    return {
      externalId: String(o.orderId ?? o.id),
      status: o.status,
      scheme: program === 'FBY' ? 'FBO' : program === 'DBS' ? 'DBS' : 'FBS',
      orderedAt: new Date(o.creationDate ?? Date.now()),
      totalAmount: items.reduce((s, i) => s + i.price, 0),
      currency: 'RUB',
      cancelled: o.status === 'CANCELLED',
      items,
    };
  }

  /** PUT /v2/campaigns/{campaignId}/offers/stocks — до 2000 SKU за запрос. */
  async updateStocks(items: StockUpdate[]): Promise<StockUpdateResult[]> {
    const campaignId = this.requireCampaign();
    const results: StockUpdateResult[] = [];
    const updatedAt = new Date().toISOString();
    for (const part of chunk(items, 2000)) {
      try {
        await this.http.put(`/v2/campaigns/${campaignId}/offers/stocks`, {
          skus: part.map((i) => ({ sku: i.offerId, items: [{ count: Math.max(0, Math.floor(i.quantity)), updatedAt }] })),
        });
        results.push(...part.map((i) => ({ offerId: i.offerId, ok: true })));
      } catch (error) {
        results.push(...part.map((i) => ({ offerId: i.offerId, ok: false, error: (error as Error).message })));
      }
    }
    return results;
  }
}
