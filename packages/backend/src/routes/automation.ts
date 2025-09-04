import { Router } from 'express';
import { automationController } from '../controllers/automationController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Применяем middleware аутентификации ко всем маршрутам
router.use(authMiddleware.authenticate);

// Маршруты для правил автоматизации
router.get('/rules', automationController.getAutomationRules);
router.post('/rules', automationController.createAutomationRule);
router.put('/rules/:id', automationController.updateAutomationRule);
router.delete('/rules/:id', automationController.deleteAutomationRule);
router.put('/rules/:id/toggle', automationController.toggleAutomationRule);

// Выполнение и проверка правил
router.post('/check', automationController.checkAutomationRules);
router.get('/stats', automationController.getAutomationStats);

export default router; 