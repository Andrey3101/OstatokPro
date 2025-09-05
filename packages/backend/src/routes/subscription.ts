import { Router } from 'express';
import { subscriptionController } from '../controllers/subscriptionController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Применяем middleware аутентификации ко всем маршрутам
router.use(authMiddleware.authenticate);

// Маршруты для подписок
router.get('/plans', subscriptionController.getPlans);
router.get('/current', subscriptionController.getCurrentSubscription);
router.post('/create', subscriptionController.createSubscription);
router.put('/update', subscriptionController.updateSubscription);
router.delete('/cancel', subscriptionController.cancelSubscription);

export default router; 