import { Router } from 'express';
import { billingController as c } from '../billing/billingController';
import { authMiddleware } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Публичный вебхук (проверка по IP и повторному запросу статуса)
router.post('/webhooks/yookassa', asyncHandler(c.yookassaWebhook));

router.get('/plans', c.plans);
router.use(authMiddleware.authenticate);
router.get('/subscription', asyncHandler(c.current));
router.post('/checkout', authMiddleware.requireRole('ADMIN'), asyncHandler(c.checkout));
router.get('/', asyncHandler(c.history));
router.get('/:id', asyncHandler(c.status));

export default router;
