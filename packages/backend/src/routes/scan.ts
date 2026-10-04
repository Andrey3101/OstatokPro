import { Router } from 'express';
import { scanController } from '../controllers/scanController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireActivePlan } from '../billing/access';
import { scanRateLimit } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Применяем middleware аутентификации ко всем маршрутам
router.use(authMiddleware.authenticate);

// Сканирование меняет остатки — нужен активный тариф или пробный период
router.use(asyncHandler(requireActivePlan));

// Маршруты для сессий сканирования
router.get('/sessions', scanController.getScanSessions);
router.post('/sessions', scanController.createScanSession);
router.patch('/sessions/:id/complete', scanController.completeScanSession);
router.delete('/sessions/:id', scanController.deleteScanSession);

// Маршруты для операций сканирования
router.post('/scan', scanRateLimit, scanController.addScanOperation);
router.get('/sessions/:id/operations', scanController.getScanSessionOperations);

// Печать этикетки после сканирования
router.post('/print-label', scanController.printLabelAfterScan);

// Маршруты для результатов сканирования
router.get('/results', scanController.getScanResults);
router.delete('/results/:id', scanController.deleteScanResult);

// Маршруты для сканеров
router.get('/scanners', scanController.getScanners);
router.delete('/scanners/:id', scanController.deleteScanner);

// Дашборд и статистика по сканированию
router.get('/dashboard', scanController.getScanDashboard);
router.get('/stats', scanController.getScanStats);


export default router;