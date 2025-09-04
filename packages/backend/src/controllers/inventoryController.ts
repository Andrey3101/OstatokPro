import { Request, Response } from 'express';
import { logger } from '../utils/logger';

export const inventoryController = {
  // Получение списка остатков
  getInventory: async (req: Request, res: Response) => {
    try {
      logger.info('Inventory list requested', { userId: req.user?.userId });

      // Моковые данные для остатков
      const mockInventory = [
        {
          id: '1',
          productId: 'prod_001',
          productName: 'Смартфон iPhone 15',
          sku: 'IPH15-128-BLK',
          currentStock: 25,
          minStock: 10,
          maxStock: 100,
          reservedStock: 5,
          availableStock: 20,
          unit: 'шт',
          location: 'Склад A, Полка 1',
          lastUpdated: new Date().toISOString(),
          status: 'in_stock'
        },
        {
          id: '2',
          productId: 'prod_002',
          productName: 'Ноутбук MacBook Pro',
          sku: 'MBP-14-M2',
          currentStock: 8,
          minStock: 15,
          maxStock: 50,
          reservedStock: 2,
          availableStock: 6,
          unit: 'шт',
          location: 'Склад A, Полка 2',
          lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
          status: 'low_stock'
        },
        {
          id: '3',
          productId: 'prod_003',
          productName: 'Наушники AirPods Pro',
          sku: 'APP-2ND-GEN',
          currentStock: 0,
          minStock: 20,
          maxStock: 200,
          reservedStock: 0,
          availableStock: 0,
          unit: 'шт',
          location: 'Склад B, Полка 3',
          lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
          status: 'out_of_stock'
        }
      ];

      return res.status(200).json({
        success: true,
        data: {
          inventory: mockInventory,
          total: mockInventory.length
        }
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

      // Моковые данные
      const mockItem = {
        id,
        productId: 'prod_001',
        productName: 'Смартфон iPhone 15',
        sku: 'IPH15-128-BLK',
        currentStock: 25,
        minStock: 10,
        maxStock: 100,
        reservedStock: 5,
        availableStock: 20,
        unit: 'шт',
        location: 'Склад A, Полка 1',
        lastUpdated: new Date().toISOString(),
        status: 'in_stock'
      };

      return res.status(200).json({
        success: true,
        data: { item: mockItem }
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
      const { currentStock, minStock, maxStock, location } = req.body;

      logger.info('Inventory item update requested', { 
        userId: req.user?.userId, 
        itemId: id,
        updateData: req.body
      });

      // В реальном приложении здесь было бы обновление в базе данных
      const updatedItem = {
        id,
        productId: 'prod_001',
        productName: 'Смартфон iPhone 15',
        sku: 'IPH15-128-BLK',
        currentStock: currentStock || 25,
        minStock: minStock || 10,
        maxStock: maxStock || 100,
        reservedStock: 5,
        availableStock: (currentStock || 25) - 5,
        unit: 'шт',
        location: location || 'Склад A, Полка 1',
        lastUpdated: new Date().toISOString(),
        status: currentStock > (minStock || 10) ? 'in_stock' : 'low_stock'
      };

      return res.status(200).json({
        success: true,
        data: { item: updatedItem },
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

      const mockStats = {
        totalItems: 150,
        inStock: 120,
        lowStock: 20,
        outOfStock: 10,
        totalValue: 2500000,
        averageStock: 25.5
      };

      return res.status(200).json({
        success: true,
        data: { stats: mockStats }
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

      const mockAlerts = [
        {
          id: '2',
          productName: 'Ноутбук MacBook Pro',
          currentStock: 8,
          minStock: 15,
          status: 'critical'
        }
      ];

      return res.status(200).json({
        success: true,
        data: { alerts: mockAlerts }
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

      const mockAlerts = [
        {
          id: '3',
          productName: 'Наушники AirPods Pro',
          currentStock: 0,
          minStock: 20,
          status: 'out_of_stock'
        }
      ];

      return res.status(200).json({
        success: true,
        data: { alerts: mockAlerts }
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