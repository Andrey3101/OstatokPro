import { Router } from 'express';
import { webhookController } from '../controllers/webhookController';

const router = Router();

// Платежные webhook'и
router.post('/yookassa', webhookController.yookassaWebhook);
router.post('/tinkoff', webhookController.tinkoffWebhook);
router.post('/stripe', webhookController.stripeWebhook);

export default router;

