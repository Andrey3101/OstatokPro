import axios, { AxiosInstance, AxiosError } from 'axios';
import { logger } from '../utils/logger';

// Интерфейсы для Яндекс.Маркет API
export interface YandexCredentials {
  clientId: string;
  clientSecret: string;
}

export interface YandexTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope?: string;
}

export interface YandexOffer {
  shopSku: string;
  name: string;
  price?: {
    value: number;
    currencyId: string;
  };
  stock?: {
    count: number;
    warehouseId?: number;
  };
  status?: 'ACTIVE' | 'INACTIVE' | 'PROCESSING' | 'REJECTED';
  description?: string;
  category?: {
    id: number;
    name: string;
  };
  vendor?: string;
  barcode?: string;
}

export interface YandexOfferMappingEntry {
  offer: YandexOffer;
  mapping?: {
    marketSku?: number;
    marketModelId?: number;
  };
}

export interface YandexProductsResponse {
  result: {
    offerMappingEntries: YandexOfferMappingEntry[];
    paging?: {
      nextPageToken?: string;
      prevPageToken?: string;
    };
  };
}

export interface YandexOrder {
  id: string;
  orderNumber: string;
  status: 'NEW' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED';
  totalAmount?: {
    value: number;
    currencyId: string;
  };
  items?: Array<{
    offer: YandexOffer;
    count: number;
    price: {
      value: number;
      currencyId: string;
    };
  }>;
  buyer?: {
    name?: string;
    email?: string;
    phone?: string;
  };
  delivery?: {
    address?: string;
    city?: string;
    region?: string;
    postalCode?: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface YandexOrdersResponse {
  result: {
    orders: YandexOrder[];
    paging?: {
      nextPageToken?: string;
      prevPageToken?: string;
    };
  };
}

export interface YandexStockUpdate {
  sku: string;
  warehouseId: number;
  items: Array<{
    type: 'FIT' | 'DEFECT' | 'EXPIRED' | 'FROZEN' | 'QUARANTINE' | 'SURRENDERED';
    count: number;
  }>;
}

export interface YandexStockUpdateRequest {
  skus: YandexStockUpdate[];
}

export interface YandexStockUpdateResponse {
  result: {
    updated: number;
    errors?: Array<{
      sku: string;
      error: {
        message: string;
        code: string;
      };
    }>;
  };
}

// Кастомные ошибки
export class YandexTokenExpiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'YandexTokenExpiredError';
  }
}

export class YandexRateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'YandexRateLimitError';
  }
}

export class YandexValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'YandexValidationError';
  }
}

export class YandexApiError extends Error {
  public statusCode: number;
  public code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'YandexApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class YandexMarketApiService {
  private client: AxiosInstance;
  private credentials: YandexCredentials;
  private campaignId: string;
  private accessToken?: string;
  private tokenExpiresAt?: Date;

  constructor(credentials: YandexCredentials, campaignId: string) {
    this.credentials = credentials;
    this.campaignId = campaignId;
    
    this.client = axios.create({
      baseURL: 'https://api.partner.market.yandex.ru/v2',
      timeout: 30000
    });

    // Добавляем интерцепторы для логирования
    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.client.interceptors.request.use(
      (config) => {
        logger.info('Yandex Market API request', {
          method: config.method?.toUpperCase(),
          url: config.url,
          params: config.params
        });
        return config;
      },
      (error) => {
        logger.error('Yandex Market API request error', error);
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response) => {
        logger.info('Yandex Market API response', {
          status: response.status,
          url: response.config.url,
          dataLength: response.data?.result?.offerMappingEntries?.length || 
                     response.data?.result?.orders?.length || 0
        });
        return response;
      },
      (error) => {
        logger.error('Yandex Market API response error', {
          status: error.response?.status,
          message: error.response?.data?.message || error.message,
          url: error.config?.url
        });
        return Promise.reject(this.handleApiError(error));
      }
    );
  }

  private handleApiError(error: AxiosError): Error {
    const status = error.response?.status;
    const data = error.response?.data as any;

    switch (status) {
      case 401:
        return new YandexTokenExpiredError('Access token expired or invalid');
      case 429:
        return new YandexRateLimitError('Rate limit exceeded');
      case 400:
        return new YandexValidationError(data?.message || 'Bad request');
      case 403:
        return new YandexApiError('Access forbidden', 403, 'FORBIDDEN');
      case 404:
        return new YandexApiError('Resource not found', 404, 'NOT_FOUND');
      case 500:
        return new YandexApiError('Internal server error', 500, 'SERVER_ERROR');
      default:
        return new YandexApiError(
          data?.message || error.message || 'Unknown error',
          status || 0,
          data?.code || 'UNKNOWN_ERROR'
        );
    }
  }

  // Получение токена доступа
  async getAccessToken(): Promise<string> {
    try {
      const response = await axios.post('https://oauth.yandex.ru/token', {
        grant_type: 'client_credentials',
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      const tokenData: YandexTokenResponse = response.data;
      this.accessToken = tokenData.access_token;
      this.tokenExpiresAt = new Date(Date.now() + (tokenData.expires_in - 60) * 1000); // -60 секунд для безопасности

      logger.info('Yandex Market access token obtained', {
        expiresIn: tokenData.expires_in,
        expiresAt: this.tokenExpiresAt.toISOString()
      });

      return this.accessToken;
    } catch (error) {
      logger.error('Failed to get Yandex Market access token', error);
      throw new YandexApiError('Failed to obtain access token', 0, 'TOKEN_ERROR');
    }
  }

  // Проверка и обновление токена
  async ensureValidToken(): Promise<string> {
    if (!this.accessToken || this.isTokenExpired()) {
      await this.getAccessToken();
    }
    return this.accessToken!;
  }

  private isTokenExpired(): boolean {
    if (!this.tokenExpiresAt) return true;
    return new Date() >= this.tokenExpiresAt;
  }

  // Тестирование подключения
  async testConnection(): Promise<boolean> {
    try {
      await this.ensureValidToken();
      return true;
    } catch (error) {
      logger.error('Yandex Market connection test failed', error);
      return false;
    }
  }

  // Получение списка товаров
  async getProducts(limit: number = 1000, pageToken?: string): Promise<YandexProductsResponse> {
    const token = await this.ensureValidToken();
    
    const params: any = { limit };
    if (pageToken) {
      params.page_token = pageToken;
    }

    const response = await this.client.get(`/campaigns/${this.campaignId}/offer-mapping-entries`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      params
    });

    return response.data;
  }

  // Получение всех товаров с пагинацией
  async getAllProducts(): Promise<YandexOfferMappingEntry[]> {
    const allProducts: YandexOfferMappingEntry[] = [];
    let pageToken: string | undefined;
    let hasMore = true;

    while (hasMore) {
      const response = await this.getProducts(1000, pageToken);
      allProducts.push(...response.result.offerMappingEntries);
      
      pageToken = response.result.paging?.nextPageToken;
      hasMore = !!pageToken;
    }

    return allProducts;
  }

  // Получение списка заказов
  async getOrders(limit: number = 1000, pageToken?: string, fromDate?: string, toDate?: string): Promise<YandexOrdersResponse> {
    const token = await this.ensureValidToken();
    
    const params: any = { limit };
    if (pageToken) params.page_token = pageToken;
    if (fromDate) params.fromDate = fromDate;
    if (toDate) params.toDate = toDate;

    const response = await this.client.get(`/campaigns/${this.campaignId}/orders`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      params
    });

    return response.data;
  }

  // Получение всех заказов с пагинацией
  async getAllOrders(fromDate?: string, toDate?: string): Promise<YandexOrder[]> {
    const allOrders: YandexOrder[] = [];
    let pageToken: string | undefined;
    let hasMore = true;

    while (hasMore) {
      const response = await this.getOrders(1000, pageToken, fromDate, toDate);
      allOrders.push(...response.result.orders);
      
      pageToken = response.result.paging?.nextPageToken;
      hasMore = !!pageToken;
    }

    return allOrders;
  }

  // Обновление остатков товаров
  async updateStocks(stockUpdates: YandexStockUpdate[]): Promise<YandexStockUpdateResponse> {
    const token = await this.ensureValidToken();

    // Валидация данных
    this.validateStockUpdates(stockUpdates);

    const requestData: YandexStockUpdateRequest = { skus: stockUpdates };

    const response = await this.client.put('/stocks.json', requestData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  }

  // Валидация данных для обновления остатков
  private validateStockUpdates(stockUpdates: YandexStockUpdate[]): void {
    if (!Array.isArray(stockUpdates) || stockUpdates.length === 0) {
      throw new YandexValidationError('Stock updates array cannot be empty');
    }

    for (const update of stockUpdates) {
      if (!update.sku || typeof update.sku !== 'string') {
        throw new YandexValidationError('SKU is required and must be a string');
      }
      if (!update.warehouseId || typeof update.warehouseId !== 'number') {
        throw new YandexValidationError('warehouseId is required and must be a number');
      }
      if (!Array.isArray(update.items) || update.items.length === 0) {
        throw new YandexValidationError('Items array cannot be empty');
      }

      for (const item of update.items) {
        if (!item.type || !['FIT', 'DEFECT', 'EXPIRED', 'FROZEN', 'QUARANTINE', 'SURRENDERED'].includes(item.type)) {
          throw new YandexValidationError('Invalid item type');
        }
        if (typeof item.count !== 'number' || item.count < 0) {
          throw new YandexValidationError('Item count must be a non-negative number');
        }
      }
    }
  }

  // Получение информации о конкретном товаре
  async getOffer(campaignId: string, offerId: string): Promise<YandexOfferMappingEntry> {
    const token = await this.ensureValidToken();

    const response = await this.client.get(`/campaigns/${campaignId}/offers/${offerId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data.result;
  }

  // Получение информации о кампании
  async getCampaigns(): Promise<any> {
    const token = await this.ensureValidToken();

    const response = await this.client.get('/campaigns', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    return response.data;
  }
}
