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

      // Инициализируем Ozon API сервис
      const { OzonApiService } = await import('./ozonApiService');
      const ozonApi = new OzonApiService({
        clientId: credentials.apiKey,
        apiKey: credentials.apiSecret || ''
      });

      // Тестируем подключение
      const isConnected = await ozonApi.testConnection();
      if (!isConnected) {
        result.success = false;
        result.errors.push('Не удалось подключиться к Ozon API');
        return result;
      }

      // Синхронизируем товары
      try {
        const products = await ozonApi.getProducts(1000);
        const marketplaceProducts = products.map(product => ({
          id: product.product_id.toString(),
          sku: product.offer_id,
          name: product.name,
          price: product.price.value,
          stock: product.stocks[0]?.present || 0,
          status: product.visible ? 'ACTIVE' : 'INACTIVE',
          marketplace: 'OZON'
        }));
        result.productsUpdated = await this.updateProductsFromMarketplace('OZON', marketplaceProducts);
      } catch (error) {
        result.errors.push(`Ошибка синхронизации товаров Ozon: ${error}`);
      }

      // Синхронизируем заказы
      try {
        const orders = await ozonApi.getFbsPostings();
        const marketplaceOrders = orders.map(order => ({
          id: order.posting_number,
          orderNumber: order.order_number,
          status: order.status,
          totalAmount: order.total_price,
          items: order.products.map(product => ({
            sku: product.offer_id,
            quantity: product.quantity,
            price: product.price
          })),
          customerInfo: {
            name: order.customer.name,
            email: order.customer.email,
            phone: order.customer.phone
          },
          createdAt: new Date(order.created_at)
        }));
        result.ordersUpdated = await this.updateOrdersFromMarketplace('OZON', marketplaceOrders);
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
  static async syncYandexMarket(credentials: MarketplaceCredentials, campaignId?: string): Promise<SyncResult> {
    try {
      logger.info('Starting Yandex Market sync', { apiKey: credentials.apiKey?.substring(0, 8) + '...' });

      const result: SyncResult = {
        success: true,
        productsUpdated: 0,
        ordersUpdated: 0,
        errors: [],
        lastSync: new Date()
      };

      // Проверяем наличие campaign ID
      if (!campaignId) {
        result.success = false;
        result.errors.push('Campaign ID is required for Yandex Market integration');
        return result;
      }

      // Инициализируем Yandex Market API сервис
      const { YandexMarketApiService } = await import('./yandexMarketApiService');
      const yandexApi = new YandexMarketApiService({
        clientId: credentials.apiKey,
        clientSecret: credentials.apiSecret || ''
      }, campaignId);

      // Тестируем подключение
      const isConnected = await yandexApi.testConnection();
      if (!isConnected) {
        result.success = false;
        result.errors.push('Не удалось подключиться к Yandex Market API');
        return result;
      }

      // Синхронизируем товары
      try {
        const products = await yandexApi.getAllProducts();
        const marketplaceProducts = products.map(item => ({
          id: item.offer?.shopSku,
          sku: item.offer?.shopSku,
          name: item.offer?.name,
          price: item.offer?.price?.value || 0,
          stock: item.offer?.stock?.count || 0,
          status: item.offer?.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
          marketplace: 'YANDEX_MARKET'
        }));
        result.productsUpdated = await this.updateProductsFromMarketplace('YANDEX_MARKET', marketplaceProducts);
      } catch (error) {
        result.errors.push(`Ошибка синхронизации товаров Яндекс.Маркет: ${error}`);
      }

      // Синхронизируем заказы
      try {
        const orders = await yandexApi.getAllOrders();
        const marketplaceOrders = orders.map(order => ({
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          totalAmount: order.totalAmount?.value || 0,
          items: order.items?.map(item => ({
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
        }));
        result.ordersUpdated = await this.updateOrdersFromMarketplace('YANDEX_MARKET', marketplaceOrders);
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

  // Удалены устаревшие методы Ozon API - теперь используется OzonApiService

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
          // Ozon uses API key authentication, no separate token needed
          const { OzonApiService } = await import('./ozonApiService');
          const ozonApi = new OzonApiService({
            clientId: credentials.apiKey,
            apiKey: credentials.apiSecret || ''
          });
          return await ozonApi.testConnection();
        
        case 'WILDBERRIES':
          await this.fetchWildberriesProducts(credentials.apiKey);
          return true;
        
        case 'YANDEX_MARKET':
          const { YandexMarketApiService } = await import('./yandexMarketApiService');
          const yandexApi = new YandexMarketApiService({
            clientId: credentials.apiKey,
            clientSecret: credentials.apiSecret || ''
          }, 'test'); // Campaign ID не важен для тестирования токена
          return await yandexApi.testConnection();
        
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
