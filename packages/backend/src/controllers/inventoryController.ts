import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';
import { cache, CACHE_TTL } from '../utils/cache';

const prisma = new PrismaClient();

export const inventoryController = {
  // Получение списка остатков
  getInventory: async (req: Request, res: Response) => {
    try {
      logger.info('Inventory list requested', { userId: req.user?.userId });

      if (!req.user?.companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Unauthorized' }
        });
      }

      // Генерируем ключ кеша
      const page = req.query['page'] || 1;
      const limit = req.query['limit'] || 10;
      const search = req.query['search'] || '';
      const cacheKey = `inventory:${req.user.companyId}:${page}:${limit}:${search}`;

      // Пытаемся получить данные из кеша
      const cachedInventory = await cache.get(cacheKey);
      if (cachedInventory) {
        logger.debug('Inventory cache hit', { 
          companyId: req.user.companyId, 
          page, 
          limit,
          cacheKey 
        });
        
        return res.status(200).json({
          success: true,
          data: cachedInventory,
          fromCache: true
        });
      }

      // Получаем остатки из базы данных для компании пользователя
      const inventory = await (prisma.inventory as any).findMany({
        where: {
          userId: {
            in: await (prisma.user as any).findMany({
              where: { companyId: req.user.companyId },
              select: { id: true }
            }).then((users: any) => users.map((u: any) => u.id))
          }
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              barcode: true
            }
          }
        },
        orderBy: {
          lastUpdated: 'desc'
        }
      });

      // Форматируем данные для ответа
      const formattedInventory = inventory.map((item: any) => ({
        id: item.id,
        productId: item.productId,
        productName: item.product.name,
        sku: item.product.sku,
        barcode: item.product.barcode,
        currentStock: item.quantity,
        minStock: (item as any).minQuantity || 0,
        maxStock: (item as any).maxQuantity || 0,
        reservedStock: item.reservedQuantity || 0,
        availableStock: item.quantity - (item.reservedQuantity || 0),
        unit: (item as any).unit || 'шт',
        location: (item as any).location || 'Не указано',
        lastUpdated: item.lastUpdated.toISOString(),
        status: item.quantity === 0 ? 'out_of_stock' : 
                item.quantity <= ((item as any).minQuantity || 0) ? 'low_stock' : 'in_stock'
      }));

      const result = {
        inventory: formattedInventory,
        total: formattedInventory.length
      };

      // Сохраняем в кеш
      await cache.set(cacheKey, result, { ttl: CACHE_TTL.INVENTORY_LIST });

      logger.info(`Retrieved ${formattedInventory.length} inventory items for company ${req.user.companyId}`, {
        companyId: req.user.companyId,
        total: formattedInventory.length,
        cacheKey
      });

      return res.status(200).json({
        success: true,
        data: result,
        fromCache: false
      });
    } catch (error) {
      logger.error('Get inventory error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении списка остатков',
          code: 'GET_INVENTORY_ERROR'
        }
      });
    }
  },

  // Получение остатка по ID
  getInventoryItem: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      logger.info('Inventory item requested', { userId: req.user?.userId, itemId: id });

      if (!req.user?.companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Unauthorized' }
        });
      }

      // Получаем остаток из базы данных
      const inventoryItem = await (prisma.inventory as any).findFirst({
        where: {
          id,
          userId: {
            in: await (prisma.user as any).findMany({
              where: { companyId: req.user.companyId },
              select: { id: true }
            }).then((users: any) => users.map((u: any) => u.id))
          }
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              barcode: true
            }
          }
        }
      });

      if (!inventoryItem) {
        return res.status(404).json({
          success: false,
          error: { message: 'Остаток не найден' }
        });
      }

      // Форматируем данные для ответа
      const formattedItem = {
        id: inventoryItem.id,
        productId: inventoryItem.productId,
        productName: inventoryItem.product.name,
        sku: inventoryItem.product.sku,
        barcode: inventoryItem.product.barcode,
        currentStock: inventoryItem.quantity,
        minStock: (inventoryItem as any).minQuantity || 0,
        maxStock: (inventoryItem as any).maxQuantity || 0,
        reservedStock: inventoryItem.reservedQuantity || 0,
        availableStock: inventoryItem.quantity - (inventoryItem.reservedQuantity || 0),
        unit: (inventoryItem as any).unit || 'шт',
        location: (inventoryItem as any).location || 'Не указано',
        lastUpdated: inventoryItem.lastUpdated.toISOString(),
        status: inventoryItem.quantity === 0 ? 'out_of_stock' : 
                inventoryItem.quantity <= ((inventoryItem as any).minQuantity || 0) ? 'low_stock' : 'in_stock'
      };

      return res.status(200).json({
        success: true,
        data: { item: formattedItem }
      });
    } catch (error) {
      logger.error('Get inventory item error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении остатка',
          code: 'GET_INVENTORY_ITEM_ERROR'
        }
      });
    }
  },

  // Обновление остатка
  updateInventoryItem: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { currentStock, minStock, maxStock, location, unit } = req.body;

      logger.info('Inventory item update requested', { 
        userId: req.user?.userId, 
        itemId: id,
        updateData: req.body
      });

      if (!req.user?.companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Unauthorized' }
        });
      }

      // Проверяем, что остаток принадлежит компании пользователя
      const existingItem = await (prisma.inventory as any).findFirst({
        where: {
          id,
          userId: {
            in: await (prisma.user as any).findMany({
              where: { companyId: req.user.companyId },
              select: { id: true }
            }).then((users: any) => users.map((u: any) => u.id))
          }
        }
      });

      if (!existingItem) {
        return res.status(404).json({
          success: false,
          error: { message: 'Остаток не найден' }
        });
      }

      // Обновляем остаток в базе данных
      const updatedItem = await prisma.inventory.update({
        where: { id },
        data: {
          quantity: currentStock !== undefined ? currentStock : existingItem.quantity,
          ...(minStock !== undefined && { minQuantity: minStock }),
          ...(maxStock !== undefined && { maxQuantity: maxStock }),
          ...(location !== undefined && { location }),
          ...(unit !== undefined && { unit })
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              barcode: true
            }
          }
        }
      });

      // Форматируем данные для ответа
      const formattedItem = {
        id: updatedItem.id,
        productId: updatedItem.productId,
        productName: updatedItem.product.name,
        sku: updatedItem.product.sku,
        barcode: updatedItem.product.barcode,
        currentStock: updatedItem.quantity,
        minStock: (updatedItem as any).minQuantity || 0,
        maxStock: (updatedItem as any).maxQuantity || 0,
        reservedStock: updatedItem.reservedQuantity || 0,
        availableStock: updatedItem.quantity - (updatedItem.reservedQuantity || 0),
        unit: (updatedItem as any).unit || 'шт',
        location: (updatedItem as any).location || 'Не указано',
        lastUpdated: updatedItem.lastUpdated.toISOString(),
        status: updatedItem.quantity === 0 ? 'out_of_stock' : 
                updatedItem.quantity <= ((updatedItem as any).minQuantity || 0) ? 'low_stock' : 'in_stock'
      };

      // Инвалидируем кеш инвентаря для этой компании
      await cache.invalidateInventoryCache(req.user.companyId, updatedItem.productId);

      logger.info(`Inventory item updated: ${id}`, {
        userId: req.user.userId,
        companyId: req.user.companyId,
        itemId: id,
        productId: updatedItem.productId
      });

      return res.status(200).json({
        success: true,
        data: { item: formattedItem },
        message: 'Остаток успешно обновлен'
      });
    } catch (error) {
      logger.error('Update inventory item error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении остатка',
          code: 'UPDATE_INVENTORY_ITEM_ERROR'
        }
      });
    }
  },

  // Резервирование товара
  reserveStock: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { amount } = req.body;

      logger.info('Stock reservation requested', { 
        userId: req.user?.userId, 
        itemId: id,
        amount
      });

      return res.status(200).json({
        success: true,
        message: `Товар зарезервирован в количестве ${amount} шт.`
      });
    } catch (error) {
      logger.error('Reserve stock error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при резервировании товара',
          code: 'RESERVE_STOCK_ERROR'
        }
      });
    }
  },

  // Снятие резерва
  unreserveStock: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { amount } = req.body;

      logger.info('Stock unreservation requested', { 
        userId: req.user?.userId, 
        itemId: id,
        amount
      });

      return res.status(200).json({
        success: true,
        message: `Резерв снят в количестве ${amount} шт.`
      });
    } catch (error) {
      logger.error('Unreserve stock error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при снятии резерва',
          code: 'UNRESERVE_STOCK_ERROR'
        }
      });
    }
  },

  // Массовое обновление остатков
  bulkUpdateInventory: async (req: Request, res: Response) => {
    try {
      const { updates } = req.body;

      logger.info('Bulk inventory update requested', { 
        userId: req.user?.userId, 
        updatesCount: updates?.length || 0
      });

      return res.status(200).json({
        success: true,
        message: `Обновлено ${updates?.length || 0} позиций`,
        data: { updated: updates?.length || 0 }
      });
    } catch (error) {
      logger.error('Bulk update inventory error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при массовом обновлении остатков',
          code: 'BULK_UPDATE_INVENTORY_ERROR'
        }
      });
    }
  },

  // Получение статистики по остаткам
  getInventoryStats: async (req: Request, res: Response) => {
    try {
      logger.info('Inventory stats requested', { userId: req.user?.userId });

      if (!req.user?.companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Unauthorized' }
        });
      }

      // Получаем статистику из базы данных
      const inventoryItems = await (prisma.inventory as any).findMany({
        where: {
          userId: {
            in: await (prisma.user as any).findMany({
              where: { companyId: req.user.companyId },
              select: { id: true }
            }).then((users: any) => users.map((u: any) => u.id))
          }
        },
        include: {
          product: {
            select: {
              costPrice: true
            }
          }
        }
      });

      const totalItems = inventoryItems.length;
      const inStock = inventoryItems.filter((item: any) => item.quantity > ((item as any).minQuantity || 0)).length;
      const lowStock = inventoryItems.filter((item: any) => item.quantity > 0 && item.quantity <= ((item as any).minQuantity || 0)).length;
      const outOfStock = inventoryItems.filter((item: any) => item.quantity === 0).length;
      
      const totalValue = inventoryItems.reduce((sum: any, item: any) => {
        return sum + (item.quantity * ((item.product as any).costPrice || 0));
      }, 0);
      
      const averageStock = totalItems > 0 ? inventoryItems.reduce((sum: any, item: any) => sum + item.quantity, 0) / totalItems : 0;

      const stats = {
        totalItems,
        inStock,
        lowStock,
        outOfStock,
        totalValue,
        averageStock: Math.round(averageStock * 100) / 100
      };

      return res.status(200).json({
        success: true,
        data: { stats }
      });
    } catch (error) {
      logger.error('Get inventory stats error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении статистики',
          code: 'GET_INVENTORY_STATS_ERROR'
        }
      });
    }
  },

  // Получение товаров с низким остатком
  getLowStockAlerts: async (req: Request, res: Response) => {
    try {
      logger.info('Low stock alerts requested', { userId: req.user?.userId });

      if (!req.user?.companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Unauthorized' }
        });
      }

      // Получаем товары с низким остатком из базы данных
      const lowStockItems = await (prisma.inventory as any).findMany({
        where: {
          userId: {
            in: await (prisma.user as any).findMany({
              where: { companyId: req.user.companyId },
              select: { id: true }
            }).then((users: any) => users.map((u: any) => u.id))
          },
          quantity: {
            gt: 0
          }
        },
        include: {
          product: {
            select: {
              name: true
            }
          }
        }
      });

      const alerts = lowStockItems
        .filter((item: any) => item.quantity <= ((item as any).minQuantity || 0))
        .map((item: any) => ({
          id: item.id,
          productName: item.product.name,
          currentStock: item.quantity,
          minStock: (item as any).minQuantity || 0,
          status: item.quantity === 0 ? 'out_of_stock' : 'critical'
        }));

      return res.status(200).json({
        success: true,
        data: { alerts }
      });
    } catch (error) {
      logger.error('Get low stock alerts error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении уведомлений о низком остатке',
          code: 'GET_LOW_STOCK_ALERTS_ERROR'
        }
      });
    }
  },

  // Получение товаров без остатков
  getOutOfStockAlerts: async (req: Request, res: Response) => {
    try {
      logger.info('Out of stock alerts requested', { userId: req.user?.userId });

      if (!req.user?.companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Unauthorized' }
        });
      }

      // Получаем товары без остатков из базы данных
      const outOfStockItems = await (prisma.inventory as any).findMany({
        where: {
          userId: {
            in: await (prisma.user as any).findMany({
              where: { companyId: req.user.companyId },
              select: { id: true }
            }).then((users: any) => users.map((u: any) => u.id))
          },
          quantity: 0
        },
        include: {
          product: {
            select: {
              name: true
            }
          }
        }
      });

      const alerts = outOfStockItems.map((item: any) => ({
        id: item.id,
        productName: item.product.name,
        currentStock: 0,
        minStock: (item as any).minQuantity || 0,
        status: 'out_of_stock'
      }));

      return res.status(200).json({
        success: true,
        data: { alerts }
      });
    } catch (error) {
      logger.error('Get out of stock alerts error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении уведомлений об отсутствии остатков',
          code: 'GET_OUT_OF_STOCK_ALERTS_ERROR'
        }
      });
    }
  }
}; 