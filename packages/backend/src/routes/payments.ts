import { Router } from 'express';
import { paymentController } from '../controllers/paymentController';
import { webhookController } from '../controllers/webhookController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Публичные webhook'и (без аутентификации)
router.post('/webhooks/yookassa', webhookController.yookassaWebhook);
router.post('/webhooks/tinkoff', webhookController.tinkoffWebhook);
router.post('/webhooks/stripe', webhookController.stripeWebhook);

// Защищенные маршруты (требуют аутентификации)
router.use(authMiddleware.authenticate);

// Создание платежа за подписку
router.post('/subscription', paymentController.createSubscriptionPayment);

// Получение статуса платежа
router.get('/:paymentId/status', paymentController.getPaymentStatus);

// Получение платежей пользователя
router.get('/user', paymentController.getUserPayments);

// Отмена платежа
router.post('/:paymentId/cancel', paymentController.cancelPayment);

// Получение доступных методов оплаты
router.get('/methods', paymentController.getPaymentMethods);

export default router;
