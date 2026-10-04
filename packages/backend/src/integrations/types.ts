/**
 * Унифицированный контракт клиента маркетплейса. Каждый клиент приводит ответы
 * площадки к общим структурам, чтобы синхронизация и распределение остатков
 * не зависели от конкретного API.
 */
export type MarketplaceCode = 'WILDBERRIES' | 'OZON' | 'YANDEX_MARKET';

export interface MarketplaceCredentials {
  /** WB: токен; Ozon: Api-Key; ЯМ: Api-Key */
  apiKey: string;
  /** Ozon: Client-Id */
  clientId?: string;
  /** ЯМ: ID кампании (магазина) */
  campaignId?: string;
  /** ЯМ: ID кабинета */
  businessId?: string;
  /** WB/Ozon: ID склада продавца для выгрузки остатков FBS */
  warehouseId?: string;
}

export interface MarketplaceProduct {
  /** Ozon product_id / WB nmID / ЯМ marketSku */
  externalId?: string;
  /** Ozon offer_id / WB vendorCode / ЯМ offerId */
  offerId: string;
  /** WB chrtID (размер). Для товаров с размерами — отдельная запись на каждый размер. */
  chrtId?: string;
  barcode?: string;
  name: string;
  price?: number;
}

export interface MarketplaceOrderItem {
  offerId?: string;
  externalProductId?: string;
  chrtId?: string;
  barcode?: string;
  name?: string;
  quantity: number;
  price?: number;
}

export interface MarketplaceOrder {
  externalId: string;
  status: string;
  scheme: 'FBS' | 'FBO' | 'DBS' | 'OTHER';
  orderedAt: Date;
  totalAmount?: number;
  currency: string;
  /** Заказ отменён — остаток нужно вернуть. */
  cancelled: boolean;
  items: MarketplaceOrderItem[];
}

export interface StockUpdate {
  offerId: string;
  externalId?: string;
  chrtId?: string;
  quantity: number;
}

export interface StockUpdateResult {
  offerId: string;
  ok: boolean;
  error?: string;
}

export interface MarketplaceWarehouse {
  id: string;
  name: string;
}

export interface MarketplaceClient {
  readonly code: MarketplaceCode;
  /** Проверка ключа; бросает ошибку с понятным текстом при неудаче. */
  testConnection(): Promise<{ ok: true; account?: string }>;
  listWarehouses(): Promise<MarketplaceWarehouse[]>;
  listProducts(): Promise<MarketplaceProduct[]>;
  /** Заказы, созданные/изменённые с указанной даты. */
  listOrders(since: Date): Promise<MarketplaceOrder[]>;
  /** Выгрузка остатков на склад продавца (FBS/DBS). */
  updateStocks(items: StockUpdate[]): Promise<StockUpdateResult[]>;
}

export class MarketplaceApiError extends Error {
  constructor(
    message: string,
    public readonly marketplace: MarketplaceCode,
    public readonly status?: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'MarketplaceApiError';
  }
}
