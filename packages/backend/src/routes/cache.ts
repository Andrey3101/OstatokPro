import { Router } from 'express';
import { cacheController } from '../controllers/cacheController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Применяем аутентификацию ко всем роутам
router.use(authMiddleware.authenticate);

// GET /api/cache/stats - Получить статистику кеша
router.get('/stats', cacheController.getCacheStats);

// POST /api/cache/clear/user - Очистить кеш пользователя
router.post('/clear/user', cacheController.clearUserCache);

// POST /api/cache/clear/products - Очистить кеш продуктов
router.post('/clear/products', cacheController.clearProductCache);

// POST /api/cache/clear/inventory - Очистить кеш инвентаря
router.post('/clear/inventory', cacheController.clearInventoryCache);

// POST /api/cache/clear/scan - Очистить кеш сессий сканирования
router.post('/clear/scan', cacheController.clearScanCache);

// POST /api/cache/clear/all - Очистить весь кеш (только для админов)
router.post('/clear/all', cacheController.clearAllCache);

export default router;
