import express from 'express';
import { TelegramNotificationController } from '../controllers/telegramNotificationController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Routes
router.post('/link', authMiddleware.authenticate, TelegramNotificationController.createLinkRequest.bind(TelegramNotificationController));
router.post('/confirm', TelegramNotificationController.confirmLink.bind(TelegramNotificationController));
router.post('/toggle', authMiddleware.authenticate, TelegramNotificationController.toggleNotifications.bind(TelegramNotificationController));
router.get('/status', authMiddleware.authenticate, TelegramNotificationController.getLinkStatus.bind(TelegramNotificationController));

export default router; 