import { Router } from 'express';
import { marketplaceController } from '../controllers/marketplaceController';
import { authMiddleware } from '../middleware/authMiddleware';
// import { validationMiddleware } from '../middleware/validation';

const router = Router();

// Тестовый endpoint без аутентификации
router.get('/test', (_req, res) => {
  try {
    res.json({
      success: true,
      message: 'Marketplace API routes are working',
      timestamp: new Date().toISOString(),
      availableEndpoints: [
        'GET /api/marketplace/ - Get integrations',
        'POST /api/marketplace/ - Create integration',
        'GET /api/marketplace/:id - Get integration by ID',
        'PUT /api/marketplace/:id - Update integration',
        'DELETE /api/marketplace/:id - Delete integration',
        'POST /api/marketplace/:id/test - Test connection',
        'POST /api/marketplace/:id/sync - Sync data',
        'POST /api/marketplace/sync-all - Sync all',
        'GET /api/marketplace/stats - Get stats'
      ],
      supportedMarketplaces: ['OZON', 'WILDBERRIES', 'YANDEX_MARKET']
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR'
      }
    });
  }
});

// Применяем аутентификацию к остальным маршрутам
router.use(authMiddleware.authenticate);

// Получение списка интеграций с маркетплейсами
router.get('/', marketplaceController.getMarketplaceIntegrations);

// Получение интеграции по ID
router.get('/:id', marketplaceController.getMarketplaceIntegrationById);

// Создание новой интеграции
router.post('/', marketplaceController.createMarketplaceIntegration);

// Обновление интеграции
router.put('/:id', marketplaceController.updateMarketplaceIntegration);

// Удаление интеграции
router.delete('/:id', marketplaceController.deleteMarketplaceIntegration);

// Тестирование подключения к маркетплейсу
router.post('/:id/test', marketplaceController.testMarketplaceConnection);

// Синхронизация данных с маркетплейсом
router.post('/:id/sync', marketplaceController.syncMarketplaceData);

// Полная синхронизация всех маркетплейсов
router.post('/sync-all', marketplaceController.syncAllMarketplaces);

// Получение статистики по маркетплейсам
router.get('/stats', marketplaceController.getMarketplaceStats);

export default router; 