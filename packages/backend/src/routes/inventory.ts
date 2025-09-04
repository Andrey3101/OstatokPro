import { Router } from 'express';
import { inventoryController } from '../controllers/inventoryController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Все роуты требуют аутентификации
router.use(authMiddleware.authenticate);

// Получение списка остатков
router.get('/', inventoryController.getInventory);

// Получение остатка по ID
router.get('/:id', inventoryController.getInventoryItem);

// Обновление остатка
router.put('/:id', inventoryController.updateInventoryItem);

// Резервирование товара
router.post('/:id/reserve', inventoryController.reserveStock);

// Снятие резерва
router.post('/:id/unreserve', inventoryController.unreserveStock);

// Массовое обновление остатков
router.post('/bulk-update', inventoryController.bulkUpdateInventory);

// Получение статистики по остаткам
router.get('/stats/overview', inventoryController.getInventoryStats);

// Получение товаров с низким остатком
router.get('/alerts/low-stock', inventoryController.getLowStockAlerts);

// Получение товаров без остатков
router.get('/alerts/out-of-stock', inventoryController.getOutOfStockAlerts);

export default router; 