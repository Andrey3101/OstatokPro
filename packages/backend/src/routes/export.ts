import express from 'express';
import { exportController } from '../controllers/exportController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Маршруты экспорта данных
router.get('/inventory', authMiddleware.authenticate, exportController.exportInventory);
router.get('/products', authMiddleware.authenticate, exportController.exportProducts);
router.get('/orders', authMiddleware.authenticate, exportController.exportOrders);

// Маршруты создания шаблонов
router.get('/templates/purchase', authMiddleware.authenticate, exportController.createPurchaseTemplate);
router.post('/templates/shipment', authMiddleware.authenticate, exportController.createShipmentTemplate);
router.get('/templates/profit', authMiddleware.authenticate, exportController.createProfitTemplate);

// Информация о доступных форматах
router.get('/formats', exportController.getExportFormats);

export default router;
