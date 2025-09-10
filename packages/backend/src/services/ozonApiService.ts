import axios, { AxiosInstance } from 'axios';
import { logger } from '../utils/logger';

export interface OzonCredentials {
  clientId: string;
  apiKey: string;
}

export interface OzonProduct {
  product_id: number;
  offer_id: string;
  name: string;
  price: {
    value: number;
    currency_code: string;
  };
  stocks: Array<{
    present: number;
    reserved: number;
  }>;
  visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface OzonOrder {
  posting_number: string;
  order_id: number;
  order_number: string;
  status: string;
  delivery_method: {
    id: number;
    name: string;
  };
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  products: Array<{
    offer_id: string;
    name: string;
    quantity: number;
    price: number;
  }>;
  total_price: number;
  created_at: string;
  updated_at: string;
}

export interface OzonWarehouse {
  warehouse_id: number;
  name: string;
  is_rfbs: boolean;
}

export class OzonApiService {
  private client: AxiosInstance;

  constructor(credentials: OzonCredentials) {
    this.client = axios.create({
      baseURL: 'https://api-seller.ozon.ru',
      headers: {
        'Client-Id': credentials.clientId,
        'Api-Key': credentials.apiKey,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    // Добавляем интерцептор для логирования
    this.client.interceptors.request.use(
      (config) => {
        logger.info('Ozon API request', {
          method: config.method?.toUpperCase(),
          url: config.url,
          params: config.params
        });
        return config;
      },
      (error) => {
        logger.error('Ozon API request error', error);
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response) => {
        logger.info('Ozon API response', {
          status: response.status,
          url: response.config.url,
          dataLength: response.data?.result?.length || 0
        });
        return response;
      },
      (error) => {
        logger.error('Ozon API response error', {
          status: error.response?.status,
          message: error.response?.data?.message || error.message,
          url: error.config?.url
        });
        return Promise.reject(error);
      }
    );
  }

  // Получение списка товаров
  async getProducts(limit: number = 1000, last_id?: string): Promise<OzonProduct[]> {
    try {
      const response = await this.client.post('/v2/product/list', {
        filter: {},
        limit,
        last_id
      });

      return response.data.result?.items || [];
    } catch (error) {
      logger.error('Error fetching Ozon products:', error);
      throw new Error(`Failed to fetch products: ${error}`);
    }
  }

  // Получение информации о товаре по ID
  async getProductInfo(productId: number): Promise<OzonProduct | null> {
    try {
      const response = await this.client.post('/v2/product/info', {
        product_id: [productId]
      });

      return response.data.result?.[0] || null;
    } catch (error) {
      logger.error('Error fetching Ozon product info:', error);
      throw new Error(`Failed to fetch product info: ${error}`);
    }
  }

  // Загрузка товаров (v3 - обновленный метод)
  async importProducts(products: any[]): Promise<{ task_id: number }> {
    try {
      const response = await this.client.post('/v3/product/import', {
        items: products
      });

      return response.data.result;
    } catch (error) {
      logger.error('Error importing products to Ozon:', error);
      throw new Error(`Failed to import products: ${error}`);
    }
  }

  // Создание товара по SKU
  async importProductsBySku(products: Array<{
    sku: number;
    name: string;
    offer_id: string;
    currency_code: string;
    old_price?: string;
    price: string;
    vat: string;
  }>): Promise<{ task_id: number; unmatched_sku_list: number[] }> {
    try {
      const response = await this.client.post('/v1/product/import-by-sku', {
        items: products
      });

      return response.data.result;
    } catch (error) {
      logger.error('Error importing products by SKU to Ozon:', error);
      throw new Error(`Failed to import products by SKU: ${error}`);
    }
  }

  // Обновление характеристик товара
  async updateProductAttributes(products: Array<{
    offer_id: string;
    attributes: Array<{
      complex_id: number;
      id: number;
      values: Array<{
        dictionary_value_id?: number;
        value: string;
      }>;
    }>;
  }>): Promise<{ task_id: number }> {
    try {
      const response = await this.client.post('/v1/product/attributes/update', {
        items: products
      });

      return response.data;
    } catch (error) {
      logger.error('Error updating product attributes in Ozon:', error);
      throw new Error(`Failed to update product attributes: ${error}`);
    }
  }

  // Привязка штрихкода к товару
  async addBarcode(barcodes: Array<{
    barcode: string;
    sku: number;
  }>): Promise<Array<{
    code: string;
    error: string;
    barcode: string;
    sku: number;
  }>> {
    try {
      const response = await this.client.post('/v1/barcode/add', {
        barcodes
      });

      return response.data.errors || [];
    } catch (error) {
      logger.error('Error adding barcode to Ozon:', error);
      throw new Error(`Failed to add barcode: ${error}`);
    }
  }

  // Создание штрихкода для товара
  async generateBarcode(productIds: string[]): Promise<Array<{
    code: string;
    error: string;
    barcode: string;
    product_id: number;
  }>> {
    try {
      const response = await this.client.post('/v1/barcode/generate', {
        product_ids: productIds
      });

      return response.data.errors || [];
    } catch (error) {
      logger.error('Error generating barcode in Ozon:', error);
      throw new Error(`Failed to generate barcode: ${error}`);
    }
  }

  // Получение лимитов на создание/обновление товаров
  async getProductLimits(): Promise<{
    limit: number;
    used: number;
    remaining: number;
  }> {
    try {
      const response = await this.client.post('/v4/product/info/limit');

      return response.data.result;
    } catch (error) {
      logger.error('Error fetching product limits from Ozon:', error);
      throw new Error(`Failed to fetch product limits: ${error}`);
    }
  }

  // Получение статуса загрузки товаров
  async getImportInfo(taskId: number): Promise<any> {
    try {
      const response = await this.client.post('/v1/product/import/info', {
        task_id: taskId
      });

      return response.data.result;
    } catch (error) {
      logger.error('Error fetching import info:', error);
      throw new Error(`Failed to fetch import info: ${error}`);
    }
  }

  // Обновление остатков товаров
  async updateStocks(stocks: Array<{ offer_id: string; stock: number; warehouse_id?: number }>): Promise<any> {
    try {
      const response = await this.client.post('/v2/products/stocks', {
        stocks
      });

      return response.data.result;
    } catch (error) {
      logger.error('Error updating Ozon stocks:', error);
      throw new Error(`Failed to update stocks: ${error}`);
    }
  }

  // Получение списка складов
  async getWarehouses(): Promise<OzonWarehouse[]> {
    try {
      const response = await this.client.post('/v1/warehouse/list');

      return response.data.result || [];
    } catch (error) {
      logger.error('Error fetching Ozon warehouses:', error);
      throw new Error(`Failed to fetch warehouses: ${error}`);
    }
  }

  // Получение списка отправлений FBS
  async getFbsPostings(filter: {
    since?: string;
    to?: string;
    status?: string;
  } = {}): Promise<OzonOrder[]> {
    try {
      const response = await this.client.post('/v3/posting/fbs/list', {
        filter: {
          since: filter.since || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          to: filter.to || new Date().toISOString(),
          status: filter.status
        },
        limit: 1000
      });

      return response.data.result?.postings || [];
    } catch (error) {
      logger.error('Error fetching Ozon FBS postings:', error);
      throw new Error(`Failed to fetch FBS postings: ${error}`);
    }
  }

  // Получение информации об отправлении
  async getPostingInfo(postingNumber: string): Promise<OzonOrder | null> {
    try {
      const response = await this.client.post('/v3/posting/fbs/get', {
        posting_number: postingNumber
      });

      return response.data.result || null;
    } catch (error) {
      logger.error('Error fetching Ozon posting info:', error);
      throw new Error(`Failed to fetch posting info: ${error}`);
    }
  }

  // Получение невыполненных отправлений
  async getUnfulfilledPostings(): Promise<OzonOrder[]> {
    try {
      const response = await this.client.post('/v3/posting/fbs/unfulfilled/list', {
        limit: 1000
      });

      return response.data.result?.postings || [];
    } catch (error) {
      logger.error('Error fetching unfulfilled postings:', error);
      throw new Error(`Failed to fetch unfulfilled postings: ${error}`);
    }
  }

  // Изменение статуса отправления на "Доставляется"
  async setPostingDelivering(postingNumber: string): Promise<boolean> {
    try {
      await this.client.post('/v2/fbs/posting/delivering', {
        posting_number: postingNumber
      });

      return true;
    } catch (error) {
      logger.error('Error setting posting as delivering:', error);
      throw new Error(`Failed to set posting as delivering: ${error}`);
    }
  }

  // Изменение статуса отправления на "Курьер в пути"
  async setPostingLastMile(postingNumber: string): Promise<boolean> {
    try {
      await this.client.post('/v2/fbs/posting/last-mile', {
        posting_number: postingNumber
      });

      return true;
    } catch (error) {
      logger.error('Error setting posting as last mile:', error);
      throw new Error(`Failed to set posting as last mile: ${error}`);
    }
  }

  // Изменение статуса отправления на "Доставлен"
  async setPostingDelivered(postingNumber: string): Promise<boolean> {
    try {
      await this.client.post('/v2/fbs/posting/delivered', {
        posting_number: postingNumber
      });

      return true;
    } catch (error) {
      logger.error('Error setting posting as delivered:', error);
      throw new Error(`Failed to set posting as delivered: ${error}`);
    }
  }

  // Установка трек-номера для сторонних служб доставки
  async setTrackingNumber(postingNumber: string, trackingNumber: string): Promise<boolean> {
    try {
      await this.client.post('/v2/fbs/posting/tracking-number/set', {
        posting_number: postingNumber,
        tracking_number: trackingNumber
      });

      return true;
    } catch (error) {
      logger.error('Error setting tracking number:', error);
      throw new Error(`Failed to set tracking number: ${error}`);
    }
  }

  // Получение категорий товаров
  async getCategories(): Promise<any[]> {
    try {
      const response = await this.client.post('/v1/category/tree');

      return response.data.result || [];
    } catch (error) {
      logger.error('Error fetching Ozon categories:', error);
      throw new Error(`Failed to fetch categories: ${error}`);
    }
  }

  // Получение атрибутов категории
  async getCategoryAttributes(categoryId: number): Promise<any[]> {
    try {
      const response = await this.client.post('/v1/category/attribute', {
        category_id: categoryId
      });

      return response.data.result || [];
    } catch (error) {
      logger.error('Error fetching category attributes:', error);
      throw new Error(`Failed to fetch category attributes: ${error}`);
    }
  }

  // Тестирование подключения
  async testConnection(): Promise<boolean> {
    try {
      await this.getWarehouses();
      return true;
    } catch (error) {
      logger.error('Ozon connection test failed:', error);
      return false;
    }
  }
}
