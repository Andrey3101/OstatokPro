import { Router } from 'express';
import { telegramController as c } from '../controllers/telegramController';
import { authMiddleware } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// Вызовы Telegram-бота (сервер-сервер, X-Bot-Secret)
router.post('/bot/link', authMiddleware.requireBotSecret, asyncHandler(c.botLink));
router.post('/bot/session', authMiddleware.requireBotSecret, asyncHandler(c.botSession));
router.post('/bot/unlink', authMiddleware.requireBotSecret, asyncHandler(c.botUnlink));

// Веб-интерфейс
router.use(authMiddleware.authenticate);
router.post('/link-token', asyncHandler(c.createLinkToken));
router.get('/status', asyncHandler(c.status));
router.post('/notifications', asyncHandler(c.toggleNotifications));
router.post('/test', asyncHandler(c.sendTest));
router.delete('/link', asyncHandler(c.unlink));

export default router;
