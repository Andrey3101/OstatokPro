import express from 'express';
import { systemController } from '../controllers/systemController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Применяем аутентификацию ко всем роутам
router.use(authMiddleware.authenticate);

// Системный статус
router.get('/health', systemController.getSystemHealth.bind(systemController));
router.get('/detailed', systemController.getDetailedSystemStatus.bind(systemController));
// Получение метрик производительности
router.get('/performance',
  systemController.getPerformanceMetrics.bind(systemController)
);
router.get('/services', systemController.getServicesStatus.bind(systemController));
router.get('/alerts', systemController.getActiveAlerts.bind(systemController));
router.get('/uptime', systemController.getUptimeStats.bind(systemController));
router.get('/errors', systemController.getRecentErrors.bind(systemController));

// Синхронизация
router.get('/sync/status', systemController.getSyncStatus.bind(systemController));
router.get('/sync/errors', systemController.getSyncErrors.bind(systemController));
router.get('/sync/schedule', systemController.getSyncSchedule.bind(systemController));
// Запуск синхронизации
router.post('/sync/start',
  systemController.startSync.bind(systemController)
);
router.post('/sync/stop', systemController.stopSync.bind(systemController));
// Принудительная синхронизация
router.post('/sync/force',
  systemController.forceSync.bind(systemController)
);

export default router;
