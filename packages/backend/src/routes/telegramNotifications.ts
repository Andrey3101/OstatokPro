import express from 'express';
import { TelegramNotificationController } from '../controllers/telegramNotificationController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Routes
router.post('/link', authMiddleware.authenticate, TelegramNotificationController.createLinkRequest.bind(TelegramNotificationController));
router.post('/confirm', TelegramNotificationController.confirmLink.bind(TelegramNotificationController));
router.post('/unlink', authMiddleware.authenticate, TelegramNotificationController.unlinkTelegram.bind(TelegramNotificationController));
router.post('/toggle', authMiddleware.authenticate, TelegramNotificationController.toggleNotifications.bind(TelegramNotificationController));
router.get('/status', authMiddleware.authenticate, TelegramNotificationController.getTelegramStatus.bind(TelegramNotificationController));
router.get('/history', authMiddleware.authenticate, TelegramNotificationController.getLinkHistory.bind(TelegramNotificationController));
router.post('/test', authMiddleware.authenticate, TelegramNotificationController.sendTestNotification.bind(TelegramNotificationController));
router.post('/cleanup', authMiddleware.authenticate, TelegramNotificationController.cleanupExpiredTokens.bind(TelegramNotificationController));

export default router; 