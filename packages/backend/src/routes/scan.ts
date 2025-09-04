import { Router } from 'express';
import { scanController } from '../controllers/scanController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Применяем middleware аутентификации ко всем маршрутам
router.use(authMiddleware.authenticate);

// Маршруты для сессий сканирования
router.get('/sessions', scanController.getActiveScanSessions);
router.post('/sessions', scanController.createScanSession);
router.put('/sessions/:id/complete', scanController.completeScanSession);

// Маршруты для операций сканирования
router.post('/sessions/:sessionId/operations', scanController.addScanOperation);
router.get('/sessions/:sessionId/operations', scanController.getScanSessionOperations);

// Статистика по сканированию
router.get('/stats', scanController.getScanStats);

export default router; 