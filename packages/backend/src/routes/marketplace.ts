import { Router } from 'express';
import { marketplaceController } from '../controllers/marketplaceController';
import { authMiddleware } from '../middleware/authMiddleware';
// import { validationMiddleware } from '../middleware/validation';

const router = Router();

// Применяем аутентификацию ко всем маршрутам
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