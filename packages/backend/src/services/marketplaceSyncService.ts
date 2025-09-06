import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';
import axios from 'axios';

const prisma = new PrismaClient();

export interface MarketplaceCredentials {
  apiKey: string;
  apiSecret?: string;
  accessToken?: string;
  refreshToken?: string;
}

export interface SyncResult {
  success: boolean;
  productsUpdated: number;
  ordersUpdated: number;
  errors: string[];
  lastSync: Date;
}

export interface MarketplaceProduct {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  status: string;
  marketplace: string;
}

export interface MarketplaceOrder {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  items: Array<{
    sku: string;
    quantity: number;
    price: number;
  }>;
  customerInfo: any;
  createdAt: Date;
}

export class MarketplaceSyncService {
  // Ozon API интеграция
  static async syncOzon(credentials: MarketplaceCredentials): Promise<SyncResult> {
    try {
      logger.info('Starting Ozon sync', { apiKey: credentials.apiKey?.substring(0, 8) + '...' });

      const result: SyncResult = {
        success: true,
        productsUpdated: 0,
        ordersUpdated: 0,
        errors: [],
        lastSync: new Date()
      };

      // Получаем токен доступа
      const accessToken = await this.getOzonAccessToken(credentials);
      if (!accessToken) {
        result.success = false;
        result.errors.push('Не удалось получить токен доступа Ozon');
        return result;
      }

      // Синхронизируем товары
      try {
        const products = await this.fetchOzonProducts(accessToken);
        result.productsUpdated = await this.updateProductsFromMarketplace('OZON', products);
      } catch (error) {
        result.errors.push(`Ошибка синхронизации товаров Ozon: ${error}`);
      }

      // Синхронизируем заказы
      try {
        const orders = await this.fetchOzonOrders(accessToken);
        result.ordersUpdated = await this.updateOrdersFromMarketplace('OZON', orders);
      } catch (error) {
        result.errors.push(`Ошибка синхронизации заказов Ozon: ${error}`);
      }

      logger.info('Ozon sync completed', result);
      return result;

    } catch (error) {
      logger.error('Ozon sync error:', error);
      return {
        success: false,
        productsUpdated: 0,
        ordersUpdated: 0,
        errors: [`Общая ошибка синхронизации Ozon: ${error}`],
        lastSync: new Date()
      };
    }
  }

  // Wildberries API интеграция
  static async syncWildberries(credentials: MarketplaceCredentials): Promise<SyncResult> {
    try {
      logger.info('Starting Wildberries sync', { apiKey: credentials.apiKey?.substring(0, 8) + '...' });

      const result: SyncResult = {
        success: true,
        productsUpdated: 0,
        ordersUpdated: 0,
        errors: [],
        lastSync: new Date()
      };

      // Синхронизируем товары
      try {
        const products = await this.fetchWildberriesProducts(credentials.apiKey);
        result.productsUpdated = await this.updateProductsFromMarketplace('WILDBERRIES', products);
      } catch (error) {
        result.errors.push(`Ошибка синхронизации товаров Wildberries: ${error}`);
      }

      // Синхронизируем заказы
      try {
        const orders = await this.fetchWildberriesOrders(credentials.apiKey);
        result.ordersUpdated = await this.updateOrdersFromMarketplace('WILDBERRIES', orders);
      } catch (error) {
        result.errors.push(`Ошибка синхронизации заказов Wildberries: ${error}`);
      }

      logger.info('Wildberries sync completed', result);
      return result;

    } catch (error) {
      logger.error('Wildberries sync error:', error);
      return {
        success: false,
        productsUpdated: 0,
        ordersUpdated: 0,
        errors: [`Общая ошибка синхронизации Wildberries: ${error}`],
        lastSync: new Date()
      };
    }
  }

  // Яндекс.Маркет API интеграция
  static async syncYandexMarket(credentials: MarketplaceCredentials): Promise<SyncResult> {
    try {
      logger.info('Starting Yandex Market sync', { apiKey: credentials.apiKey?.substring(0, 8) + '...' });

      const result: SyncResult = {
        success: true,
        productsUpdated: 0,
        ordersUpdated: 0,
        errors: [],
        lastSync: new Date()
      };

      // Получаем токен доступа
      const accessToken = await this.getYandexAccessToken(credentials);
      if (!accessToken) {
        result.success = false;
        result.errors.push('Не удалось получить токен доступа Яндекс.Маркет');
        return result;
      }

      // Синхронизируем товары
      try {
        const products = await this.fetchYandexProducts(accessToken);
        result.productsUpdated = await this.updateProductsFromMarketplace('YANDEX_MARKET', products);
      } catch (error) {
        result.errors.push(`Ошибка синхронизации товаров Яндекс.Маркет: ${error}`);
      }

      // Синхронизируем заказы
      try {
        const orders = await this.fetchYandexOrders(accessToken);
        result.ordersUpdated = await this.updateOrdersFromMarketplace('YANDEX_MARKET', orders);
      } catch (error) {
        result.errors.push(`Ошибка синхронизации заказов Яндекс.Маркет: ${error}`);
      }

      logger.info('Yandex Market sync completed', result);
      return result;

    } catch (error) {
      logger.error('Yandex Market sync error:', error);
      return {
        success: false,
        productsUpdated: 0,
        ordersUpdated: 0,
        errors: [`Общая ошибка синхронизации Яндекс.Маркет: ${error}`],
        lastSync: new Date()
      };
    }
  }

  // Получение токена доступа Ozon
  private static async getOzonAccessToken(credentials: MarketplaceCredentials): Promise<string | null> {
    try {
      const response = await axios.post('https://api-seller.ozon.ru/v1/auth/token', {
        client_id: credentials.apiKey,
        client_secret: credentials.apiSecret,
        grant_type: 'client_credentials'
      });

      return response.data.access_token;
    } catch (error) {
      logger.error('Ozon token error:', error);
      return null;
    }
  }

  // Получение товаров Ozon
  private static async fetchOzonProducts(accessToken: string): Promise<MarketplaceProduct[]> {
    try {
      const response = await axios.get('https://api-seller.ozon.ru/v2/product/list', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          limit: 1000
        }
      });

      return response.data.result?.items?.map((item: any) => ({
        id: item.product_id?.toString(),
        sku: item.offer_id,
        name: item.name,
        price: item.price?.value || 0,
        stock: item.stocks?.[0]?.present || 0,
        status: item.visible ? 'ACTIVE' : 'INACTIVE',
        marketplace: 'OZON'
      })) || [];
    } catch (error) {
      logger.error('Fetch Ozon products error:', error);
      throw error;
    }
  }

  // Получение заказов Ozon
  private static async fetchOzonOrders(accessToken: string): Promise<MarketplaceOrder[]> {
    try {
      const response = await axios.post('https://api-seller.ozon.ru/v2/posting/fbs/list', {
        filter: {
          since: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          to: new Date().toISOString()
        },
        limit: 1000
      }, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      return response.data.result?.map((order: any) => ({
        id: order.posting_number,
        orderNumber: order.order_number,
        status: order.status,
        totalAmount: order.total_price?.value || 0,
        items: order.products?.map((product: any) => ({
          sku: product.offer_id,
          quantity: product.quantity,
          price: product.price?.value || 0
        })) || [],
        customerInfo: {
          name: order.customer?.name,
          email: order.customer?.email,
          phone: order.customer?.phone
        },
        createdAt: new Date(order.created_at)
      })) || [];
    } catch (error) {
      logger.error('Fetch Ozon orders error:', error);
      throw error;
    }
  }

  // Получение товаров Wildberries
  private static async fetchWildberriesProducts(apiKey: string): Promise<MarketplaceProduct[]> {
    try {
      const response = await axios.get('https://suppliers-api.wildberries.ru/content/v1/cards/cursor/list', {
        headers: {
          'Authorization': apiKey,
          'Content-Type': 'application/json'
        },
        params: {
          limit: 1000
        }
      });

      return response.data.data?.map((item: any) => ({
        id: item.nmID?.toString(),
        sku: item.vendorCode,
        name: item.name,
        price: item.price || 0,
        stock: item.stocks?.[0]?.quantity || 0,
        status: item.active ? 'ACTIVE' : 'INACTIVE',
        marketplace: 'WILDBERRIES'
      })) || [];
    } catch (error) {
      logger.error('Fetch Wildberries products error:', error);
      throw error;
    }
  }

  // Получение заказов Wildberries
  private static async fetchWildberriesOrders(apiKey: string): Promise<MarketplaceOrder[]> {
    try {
      const response = await axios.get('https://suppliers-api.wildberries.ru/api/v3/orders', {
        headers: {
          'Authorization': apiKey,
          'Content-Type': 'application/json'
        },
        params: {
          limit: 1000,
          dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
        }
      });

      return response.data.data?.map((order: any) => ({
        id: order.orderId?.toString(),
        orderNumber: order.orderNumber,
        status: order.status,
        totalAmount: order.totalPrice || 0,
        items: order.products?.map((product: any) => ({
          sku: product.vendorCode,
          quantity: product.quantity,
          price: product.price
        })) || [],
        customerInfo: {
          name: order.customer?.name,
          email: order.customer?.email,
          phone: order.customer?.phone
        },
        createdAt: new Date(order.createdAt)
      })) || [];
    } catch (error) {
      logger.error('Fetch Wildberries orders error:', error);
      throw error;
    }
  }

  // Получение токена доступа Яндекс.Маркет
  private static async getYandexAccessToken(credentials: MarketplaceCredentials): Promise<string | null> {
    try {
      const response = await axios.post('https://oauth.yandex.ru/token', {
        grant_type: 'client_credentials',
        client_id: credentials.apiKey,
        client_secret: credentials.apiSecret
      });

      return response.data.access_token;
    } catch (error) {
      logger.error('Yandex token error:', error);
      return null;
    }
  }

  // Получение товаров Яндекс.Маркет
  private static async fetchYandexProducts(accessToken: string): Promise<MarketplaceProduct[]> {
    try {
      const response = await axios.get('https://api.partner.market.yandex.ru/v2/campaigns/offer-mapping-entries', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          limit: 1000
        }
      });

      return response.data.result?.offerMappingEntries?.map((item: any) => ({
        id: item.offer?.shopSku,
        sku: item.offer?.shopSku,
        name: item.offer?.name,
        price: item.offer?.price?.value || 0,
        stock: item.offer?.stock?.count || 0,
        status: item.offer?.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
        marketplace: 'YANDEX_MARKET'
      })) || [];
    } catch (error) {
      logger.error('Fetch Yandex products error:', error);
      throw error;
    }
  }

  // Получение заказов Яндекс.Маркет
  private static async fetchYandexOrders(accessToken: string): Promise<MarketplaceOrder[]> {
    try {
      const response = await axios.get('https://api.partner.market.yandex.ru/v2/campaigns/orders', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        params: {
          limit: 1000,
          fromDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
        }
      });

      return response.data.result?.orders?.map((order: any) => ({
        id: order.id?.toString(),
        orderNumber: order.orderNumber,
        status: order.status,
        totalAmount: order.totalAmount || 0,
        items: order.items?.map((item: any) => ({
          sku: item.offer?.shopSku,
          quantity: item.count,
          price: item.price?.value || 0
        })) || [],
        customerInfo: {
          name: order.buyer?.name,
          email: order.buyer?.email,
          phone: order.buyer?.phone
        },
        createdAt: new Date(order.createdAt)
      })) || [];
    } catch (error) {
      logger.error('Fetch Yandex orders error:', error);
      throw error;
    }
  }

  // Обновление товаров из маркетплейса
  private static async updateProductsFromMarketplace(_marketplace: string, products: MarketplaceProduct[]): Promise<number> {
    let updatedCount = 0;

    for (const marketplaceProduct of products) {
      try {
        // Ищем товар по SKU
        const existingProduct = await (prisma.product as any).findFirst({
          where: {
            sku: marketplaceProduct.sku
          }
        });

        if (existingProduct) {
          // Обновляем информацию о товаре
          await (prisma.product as any).update({
            where: { id: existingProduct.id },
            data: {
              name: marketplaceProduct.name,
              sellingPrice: marketplaceProduct.price,
              status: marketplaceProduct.status
            }
          });

          // Обновляем остатки в инвентаре
          await (prisma.inventory as any).upsert({
            where: {
              productId: existingProduct.id
            },
            update: {
              quantity: marketplaceProduct.stock,
              lastUpdated: new Date()
            },
            create: {
              productId: existingProduct.id,
              userId: existingProduct.userId,
              quantity: marketplaceProduct.stock,
              availableQuantity: marketplaceProduct.stock,
              reservedQuantity: 0,
              minQuantity: 0,
              lastUpdated: new Date()
            }
          });

          updatedCount++;
        }
      } catch (error) {
        logger.error(`Error updating product ${marketplaceProduct.sku}:`, error);
      }
    }

    return updatedCount;
  }

  // Обновление заказов из маркетплейса
  private static async updateOrdersFromMarketplace(_marketplace: string, orders: MarketplaceOrder[]): Promise<number> {
    let updatedCount = 0;

    for (const marketplaceOrder of orders) {
      try {
        // Проверяем, существует ли заказ
        const existingOrder = await (prisma.order as any).findFirst({
          where: {
            externalId: marketplaceOrder.id,
            marketplace: _marketplace
          }
        });

        if (!existingOrder) {
          // Создаем новый заказ
          await (prisma.order as any).create({
            data: {
              externalId: marketplaceOrder.id,
              marketplace: _marketplace,
              status: marketplaceOrder.status,
              totalAmount: marketplaceOrder.totalAmount,
              currency: 'RUB',
              customerInfo: marketplaceOrder.customerInfo,
              items: marketplaceOrder.items,
              createdAt: marketplaceOrder.createdAt
            }
          });

          updatedCount++;
        } else {
          // Обновляем существующий заказ
          await (prisma.order as any).update({
            where: { id: existingOrder.id },
            data: {
              status: marketplaceOrder.status,
              totalAmount: marketplaceOrder.totalAmount,
              customerInfo: marketplaceOrder.customerInfo,
              items: marketplaceOrder.items,
              updatedAt: new Date()
            }
          });

          updatedCount++;
        }
      } catch (error) {
        logger.error(`Error updating order ${marketplaceOrder.id}:`, error);
      }
    }

    return updatedCount;
  }

  // Тестирование подключения к маркетплейсу
  static async testConnection(marketplace: string, credentials: MarketplaceCredentials): Promise<boolean> {
    try {
      switch (marketplace) {
        case 'OZON':
          const ozonToken = await this.getOzonAccessToken(credentials);
          return !!ozonToken;
        
        case 'WILDBERRIES':
          await this.fetchWildberriesProducts(credentials.apiKey);
          return true;
        
        case 'YANDEX_MARKET':
          const yandexToken = await this.getYandexAccessToken(credentials);
          return !!yandexToken;
        
        default:
          return false;
      }
    } catch (error) {
      logger.error(`Test connection error for ${marketplace}:`, error);
      return false;
    }
  }

  // Полная синхронизация для пользователя
  static async syncUserMarketplaces(userId: string): Promise<SyncResult[]> {
    try {
      // Получаем все активные интеграции пользователя
      const integrations = await (prisma.marketplaceIntegration as any).findMany({
        where: {
          userId,
          status: 'ACTIVE'
        }
      });

      const results: SyncResult[] = [];

      for (const integration of integrations) {
        const credentials: MarketplaceCredentials = {
          apiKey: integration.apiKey || '',
          apiSecret: integration.apiSecret || '',
          accessToken: integration.accessToken || '',
          refreshToken: integration.refreshToken || ''
        };

        let result: SyncResult;

        switch (integration.type) {
          case 'OZON':
            result = await this.syncOzon(credentials);
            break;
          case 'WILDBERRIES':
            result = await this.syncWildberries(credentials);
            break;
          case 'YANDEX_MARKET':
            result = await this.syncYandexMarket(credentials);
            break;
          default:
            result = {
              success: false,
              productsUpdated: 0,
              ordersUpdated: 0,
              errors: [`Неподдерживаемый тип маркетплейса: ${integration.type}`],
              lastSync: new Date()
            };
        }

        // Обновляем время последней синхронизации
        await (prisma.marketplaceIntegration as any).update({
          where: { id: integration.id },
          data: { 
            updatedAt: new Date(),
            // Можно добавить поле lastSync в схему
          }
        });

        results.push(result);
      }

      return results;
    } catch (error) {
      logger.error('Sync user marketplaces error:', error);
      return [{
        success: false,
        productsUpdated: 0,
        ordersUpdated: 0,
        errors: [`Общая ошибка синхронизации: ${error}`],
        lastSync: new Date()
      }];
    }
  }
}
