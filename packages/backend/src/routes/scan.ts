import { Router } from 'express';
import { scanController } from '../controllers/scanController';
import { authMiddleware } from '../middleware/authMiddleware';
import { trialMiddleware } from '../middleware/trialMiddleware.js';

const router = Router();

// Применяем middleware аутентификации ко всем маршрутам
router.use(authMiddleware.authenticate);

// Применяем middleware проверки пробного периода
router.use(trialMiddleware.checkTrialPeriod);

// Маршруты для сессий сканирования
router.get('/sessions', scanController.getScanSessions);
router.post('/sessions', 
  trialMiddleware.checkFeatureLimit('scans_per_day', 10), // Лимит 10 сессий в день для бесплатных
  scanController.createScanSession
);
router.patch('/sessions/:id/complete', scanController.completeScanSession);
router.delete('/sessions/:id', scanController.deleteScanSession);

// Маршруты для операций сканирования
router.post('/scan', scanController.addScanOperation);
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