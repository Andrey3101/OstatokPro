import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';
import { MarketplaceSyncService, MarketplaceCredentials } from '../services/marketplaceSyncService';

const prisma = new PrismaClient();

export const marketplaceController = {
  // Получение списка интеграций с маркетплейсами
  getMarketplaceIntegrations: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      logger.info('Marketplace integrations requested', { userId });

      // Получаем интеграции из базы данных
      const integrations = await (prisma.marketplaceIntegration as any).findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' }
      });

      // Получаем статистику для каждой интеграции
      const integrationsWithStats = await Promise.all(
        integrations.map(async (integration: any) => {
          // Подсчитываем количество товаров
          const productsCount = await (prisma.product as any).count({
            where: {
              userId,
              marketplace: integration.type
            }
          });

          // Подсчитываем количество заказов
          const ordersCount = await (prisma.order as any).count({
            where: {
              userId,
              marketplace: integration.type
            }
          });

          return {
            id: integration.id,
            name: integration.name,
            type: integration.type.toLowerCase(),
            status: integration.status.toLowerCase(),
            apiKey: integration.apiKey ? '***hidden***' : null,
            apiSecret: integration.apiSecret ? '***hidden***' : null,
            lastSync: integration.updatedAt?.toISOString(),
            syncStatus: integration.status === 'ACTIVE' ? 'success' : 'error',
            productsCount,
            ordersCount,
            createdAt: integration.createdAt?.toISOString(),
            updatedAt: integration.updatedAt?.toISOString()
          };
        })
      );

      return res.status(200).json({
        success: true,
        data: {
          integrations: integrationsWithStats
        }
      });

    } catch (error) {
      logger.error('Get marketplace integrations error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении интеграций с маркетплейсами',
          code: 'MARKETPLACE_INTEGRATIONS_ERROR'
        }
      });
    }
  },

  // Получение интеграции по ID
  getMarketplaceIntegrationById: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const integration = await (prisma.marketplaceIntegration as any).findFirst({
        where: {
          id,
          userId
        }
      });

      if (!integration) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Интеграция не найдена',
            code: 'INTEGRATION_NOT_FOUND'
          }
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          integration: {
            id: integration.id,
            name: integration.name,
            type: integration.type.toLowerCase(),
            status: integration.status.toLowerCase(),
            apiKey: integration.apiKey ? '***hidden***' : null,
            apiSecret: integration.apiSecret ? '***hidden***' : null,
            createdAt: integration.createdAt?.toISOString(),
            updatedAt: integration.updatedAt?.toISOString()
          }
        }
      });

    } catch (error) {
      logger.error('Get marketplace integration error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении интеграции с маркетплейсом',
          code: 'MARKETPLACE_INTEGRATION_ERROR'
        }
      });
    }
  },

  // Создание новой интеграции с маркетплейсом
  createMarketplaceIntegration: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const { name, type, apiKey, apiSecret, campaignId } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      if (!name || !type || !apiKey) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Необходимо указать название, тип и API ключ',
            code: 'MISSING_REQUIRED_FIELDS'
          }
        });
      }

      // Для Яндекс.Маркет требуется campaign ID
      if (type.toUpperCase() === 'YANDEX_MARKET' && !campaignId) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Для Яндекс.Маркет необходимо указать Campaign ID',
            code: 'MISSING_CAMPAIGN_ID'
          }
        });
      }

      logger.info('Marketplace integration creation attempt', { 
        userId,
        name,
        type
      });

      // Проверяем подключение к API
      const credentials: MarketplaceCredentials = {
        apiKey,
        apiSecret: apiSecret || '',
        accessToken: '',
        refreshToken: ''
      };

      const isConnectionValid = await MarketplaceSyncService.testConnection(type.toUpperCase(), credentials);
      
      if (!isConnectionValid) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Не удалось подключиться к API маркетплейса. Проверьте правильность ключей.',
            code: 'INVALID_API_CREDENTIALS'
          }
        });
      }

      // Создаем интеграцию
      const integration = await (prisma.marketplaceIntegration as any).create({
        data: {
          userId,
          name,
          type: type.toUpperCase(),
          apiKey,
          apiSecret: apiSecret || null,
          campaignId: campaignId || null,
          status: 'ACTIVE',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      });

      logger.info('Marketplace integration created', { 
        userId,
        integrationId: integration.id,
        type
      });

      return res.status(201).json({
        success: true,
        data: {
          integration: {
            id: integration.id,
            name: integration.name,
            type: integration.type.toLowerCase(),
            status: integration.status.toLowerCase(),
            createdAt: integration.createdAt?.toISOString(),
            updatedAt: integration.updatedAt?.toISOString()
          }
        }
      });

    } catch (error) {
      logger.error('Create marketplace integration error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при создании интеграции с маркетплейсом',
          code: 'MARKETPLACE_INTEGRATION_CREATION_ERROR'
        }
      });
    }
  },

  // Обновление интеграции с маркетплейсом
  updateMarketplaceIntegration: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;
      const { name, apiKey, apiSecret, status } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const integration = await (prisma.marketplaceIntegration as any).findFirst({
        where: {
          id,
          userId
        }
      });

      if (!integration) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Интеграция не найдена',
            code: 'INTEGRATION_NOT_FOUND'
          }
        });
      }

      // Если обновляются API ключи, проверяем подключение
      if (apiKey && apiKey !== integration.apiKey) {
        const credentials: MarketplaceCredentials = {
          apiKey,
          apiSecret: apiSecret || integration.apiSecret || '',
          accessToken: '',
          refreshToken: ''
        };

        const isConnectionValid = await MarketplaceSyncService.testConnection(integration.type, credentials);
        
        if (!isConnectionValid) {
          return res.status(400).json({
            success: false,
            error: {
              message: 'Не удалось подключиться к API маркетплейса. Проверьте правильность ключей.',
              code: 'INVALID_API_CREDENTIALS'
            }
          });
        }
      }

      // Обновляем интеграцию
      const updatedIntegration = await (prisma.marketplaceIntegration as any).update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(apiKey && { apiKey }),
          ...(apiSecret !== undefined && { apiSecret }),
          ...(status && { status: status.toUpperCase() }),
          updatedAt: new Date()
        }
      });

      logger.info('Marketplace integration updated', { 
        userId,
        integrationId: id
      });

      return res.status(200).json({
        success: true,
        data: {
          integration: {
            id: updatedIntegration.id,
            name: updatedIntegration.name,
            type: updatedIntegration.type.toLowerCase(),
            status: updatedIntegration.status.toLowerCase(),
            apiKey: updatedIntegration.apiKey ? '***hidden***' : null,
            apiSecret: updatedIntegration.apiSecret ? '***hidden***' : null,
            createdAt: updatedIntegration.createdAt?.toISOString(),
            updatedAt: updatedIntegration.updatedAt?.toISOString()
          }
        }
      });

    } catch (error) {
      logger.error('Update marketplace integration error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении интеграции с маркетплейсом',
          code: 'MARKETPLACE_INTEGRATION_UPDATE_ERROR'
        }
      });
    }
  },

  // Удаление интеграции с маркетплейсом
  deleteMarketplaceIntegration: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const integration = await (prisma.marketplaceIntegration as any).findFirst({
        where: {
          id,
          userId
        }
      });

      if (!integration) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Интеграция не найдена',
            code: 'INTEGRATION_NOT_FOUND'
          }
        });
      }

      await (prisma.marketplaceIntegration as any).delete({
        where: { id }
      });

      logger.info('Marketplace integration deleted', { 
        userId,
        integrationId: id
      });

      return res.status(200).json({
        success: true,
        data: {
          message: 'Интеграция успешно удалена'
        }
      });

    } catch (error) {
      logger.error('Delete marketplace integration error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при удалении интеграции с маркетплейсом',
          code: 'MARKETPLACE_INTEGRATION_DELETE_ERROR'
        }
      });
    }
  },

  // Тестирование подключения к маркетплейсу
  testMarketplaceConnection: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const integration = await (prisma.marketplaceIntegration as any).findFirst({
        where: {
          id,
          userId
        }
      });

      if (!integration) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Интеграция не найдена',
            code: 'INTEGRATION_NOT_FOUND'
          }
        });
      }

      const credentials: MarketplaceCredentials = {
        apiKey: integration.apiKey || '',
        apiSecret: integration.apiSecret || '',
        accessToken: '',
        refreshToken: ''
      };

      const isConnectionValid = await MarketplaceSyncService.testConnection(integration.type, credentials);

      logger.info('Marketplace connection test', { 
        userId,
        integrationId: id,
        success: isConnectionValid
      });

      return res.status(200).json({
        success: true,
        data: {
          connected: isConnectionValid,
          message: isConnectionValid 
            ? 'Подключение успешно' 
            : 'Не удалось подключиться к API маркетплейса'
        }
      });

    } catch (error) {
      logger.error('Test marketplace connection error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при тестировании подключения к маркетплейсу',
          code: 'MARKETPLACE_CONNECTION_TEST_ERROR'
        }
      });
    }
  },

  // Синхронизация данных с маркетплейсом
  syncMarketplaceData: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const integration = await (prisma.marketplaceIntegration as any).findFirst({
        where: {
          id,
          userId,
          status: 'ACTIVE'
        }
      });

      if (!integration) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Активная интеграция не найдена',
            code: 'INTEGRATION_NOT_FOUND'
          }
        });
      }

      logger.info('Starting marketplace sync', { 
        userId,
        integrationId: id,
        type: integration.type
      });

      // Запускаем синхронизацию
      let results;
      if (integration.type === 'YANDEX_MARKET' && integration.campaignId) {
        // Для Яндекс.Маркет передаем campaign ID
        const credentials = {
          apiKey: integration.apiKey || '',
          apiSecret: integration.apiSecret || '',
          accessToken: '',
          refreshToken: ''
        };
        const syncResult = await MarketplaceSyncService.syncYandexMarket(credentials, integration.campaignId);
        results = [syncResult];
      } else {
        results = await MarketplaceSyncService.syncUserMarketplaces(userId);
      }
      const result = results.find(r => r.success !== undefined) || results[0];

      if (!result) {
        return res.status(500).json({
          success: false,
          error: {
            message: 'Ошибка при получении результатов синхронизации',
            code: 'SYNC_RESULT_ERROR'
          }
        });
      }

      logger.info('Marketplace sync completed', { 
        userId,
        integrationId: id,
        result
      });

      return res.status(200).json({
        success: true,
        data: {
          syncResult: {
            success: result.success,
            productsUpdated: result.productsUpdated,
            ordersUpdated: result.ordersUpdated,
            errors: result.errors,
            lastSync: result.lastSync.toISOString()
          }
        }
      });

    } catch (error) {
      logger.error('Sync marketplace data error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при синхронизации данных с маркетплейсом',
          code: 'MARKETPLACE_SYNC_ERROR'
        }
      });
    }
  },

  // Полная синхронизация всех маркетплейсов пользователя
  syncAllMarketplaces: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      logger.info('Starting full marketplace sync', { userId });

      // Запускаем синхронизацию всех маркетплейсов
      const results = await MarketplaceSyncService.syncUserMarketplaces(userId);

      const totalProductsUpdated = results.reduce((sum, result) => sum + result.productsUpdated, 0);
      const totalOrdersUpdated = results.reduce((sum, result) => sum + result.ordersUpdated, 0);
      const allErrors = results.flatMap(result => result.errors);
      const allSuccessful = results.every(result => result.success);

      logger.info('Full marketplace sync completed', { 
        userId,
        totalProductsUpdated,
        totalOrdersUpdated,
        errorsCount: allErrors.length
      });

      return res.status(200).json({
        success: true,
        data: {
          syncResults: results.map(result => ({
            success: result.success,
            productsUpdated: result.productsUpdated,
            ordersUpdated: result.ordersUpdated,
            errors: result.errors,
            lastSync: result.lastSync.toISOString()
          })),
          summary: {
            totalProductsUpdated,
            totalOrdersUpdated,
            totalErrors: allErrors.length,
            allSuccessful
          }
        }
      });

    } catch (error) {
      logger.error('Sync all marketplaces error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при синхронизации всех маркетплейсов',
          code: 'ALL_MARKETPLACES_SYNC_ERROR'
        }
      });
    }
  },

  // Получение статистики по маркетплейсам
  getMarketplaceStats: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      // Получаем статистику по товарам
      const productsStats = await (prisma.product as any).groupBy({
        by: ['marketplace'],
        where: { userId },
        _count: {
          id: true
        }
      });

      // Получаем статистику по заказам
      const ordersStats = await (prisma.order as any).groupBy({
        by: ['marketplace'],
        where: { userId },
        _count: {
          id: true
        },
        _sum: {
          totalAmount: true
        }
      });

      // Получаем статистику по интеграциям
      const integrationsStats = await (prisma.marketplaceIntegration as any).groupBy({
        by: ['status'],
        where: { userId },
        _count: {
          id: true
        }
      });

      return res.status(200).json({
        success: true,
        data: {
          stats: {
            products: productsStats,
            orders: ordersStats,
            integrations: integrationsStats,
            totalProducts: productsStats.reduce((sum: number, stat: any) => sum + stat._count.id, 0),
            totalOrders: ordersStats.reduce((sum: number, stat: any) => sum + stat._count.id, 0),
            totalRevenue: ordersStats.reduce((sum: number, stat: any) => sum + (stat._sum.totalAmount || 0), 0),
            activeIntegrations: integrationsStats.find((stat: any) => stat.status === 'ACTIVE')?._count.id || 0
          }
        }
      });

    } catch (error) {
      logger.error('Get marketplace stats error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении статистики маркетплейсов',
          code: 'MARKETPLACE_STATS_ERROR'
        }
      });
    }
  }
};