import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { cache } from '../utils/cache';

export const cacheController = {
  // Получить статистику кеша
  async getCacheStats(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      // Проверяем права администратора
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          error: { message: 'Access denied. Admin role required.' }
        });
      }

      const stats = await cache.getStats();

      return res.status(200).json({
        success: true,
        data: {
          available: cache.isAvailable(),
          stats
        }
      });
    } catch (error) {
      logger.error('Get cache stats error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Очистить кеш для пользователя/компании
  async clearUserCache(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { userId, companyId } = req.body;

      // Проверяем права - пользователь может очистить только свой кеш
      if (req.user.role !== 'admin' && 
          (userId && userId !== req.user.userId) &&
          (companyId && companyId !== req.user.companyId)) {
        return res.status(403).json({
          success: false,
          error: { message: 'Access denied. You can only clear your own cache.' }
        });
      }

      const targetUserId = userId || req.user.userId;
      const targetCompanyId = companyId || req.user.companyId;

      await cache.invalidateUserCache(targetUserId, targetCompanyId);

      logger.info('User cache cleared', {
        clearedBy: req.user.userId,
        targetUserId,
        targetCompanyId
      });

      return res.status(200).json({
        success: true,
        data: { message: 'User cache cleared successfully' }
      });
    } catch (error) {
      logger.error('Clear user cache error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Очистить кеш продуктов
  async clearProductCache(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { productId, companyId } = req.body;

      // Проверяем права
      if (req.user.role !== 'admin' && 
          companyId && companyId !== req.user.companyId) {
        return res.status(403).json({
          success: false,
          error: { message: 'Access denied. You can only clear cache for your company.' }
        });
      }

      const targetCompanyId = companyId || req.user.companyId;

      if (productId) {
        await cache.invalidateProductCache(productId, targetCompanyId);
      } else {
        // Очищаем весь кеш продуктов для компании
        await cache.invalidatePattern([`products:${targetCompanyId}:*`, `product_detail:*`]);
      }

      logger.info('Product cache cleared', {
        clearedBy: req.user.userId,
        productId,
        companyId: targetCompanyId
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Product cache cleared successfully' }
      });
    } catch (error) {
      logger.error('Clear product cache error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Очистить кеш инвентаря
  async clearInventoryCache(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { companyId, productId } = req.body;

      // Проверяем права
      if (req.user.role !== 'admin' && 
          companyId && companyId !== req.user.companyId) {
        return res.status(403).json({
          success: false,
          error: { message: 'Access denied. You can only clear cache for your company.' }
        });
      }

      const targetCompanyId = companyId || req.user.companyId;

      await cache.invalidateInventoryCache(targetCompanyId, productId);

      logger.info('Inventory cache cleared', {
        clearedBy: req.user.userId,
        companyId: targetCompanyId,
        productId
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Inventory cache cleared successfully' }
      });
    } catch (error) {
      logger.error('Clear inventory cache error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Очистить кеш сессий сканирования
  async clearScanCache(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { companyId, sessionId } = req.body;

      // Проверяем права
      if (req.user.role !== 'admin' && 
          companyId && companyId !== req.user.companyId) {
        return res.status(403).json({
          success: false,
          error: { message: 'Access denied. You can only clear cache for your company.' }
        });
      }

      const targetCompanyId = companyId || req.user.companyId;

      await cache.invalidateScanCache(targetCompanyId, sessionId);

      logger.info('Scan cache cleared', {
        clearedBy: req.user.userId,
        companyId: targetCompanyId,
        sessionId
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Scan cache cleared successfully' }
      });
    } catch (error) {
      logger.error('Clear scan cache error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Очистить весь кеш (только для администраторов)
  async clearAllCache(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      // Проверяем права администратора
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          error: { message: 'Access denied. Admin role required.' }
        });
      }

      await cache.invalidatePattern(['cache:*']);

      logger.info('All cache cleared', {
        clearedBy: req.user.userId
      });

      return res.status(200).json({
        success: true,
        data: { message: 'All cache cleared successfully' }
      });
    } catch (error) {
      logger.error('Clear all cache error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }
};

export default cacheController;
