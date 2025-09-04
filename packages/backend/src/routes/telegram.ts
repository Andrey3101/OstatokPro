import { Router } from 'express';
import { telegramController } from '../controllers/telegramController';
import { authMiddleware } from '../middleware/authMiddleware';
import { sanitizeData } from '../middleware/zodValidation';

const router = Router();

// Роуты для Telegram бота
router.post('/login', 
  sanitizeData,
  telegramController.telegramLogin
);

router.get('/user/:telegramId', 
  authMiddleware.authenticate,
  telegramController.getUserByTelegramId
);

router.post('/link-account', 
  sanitizeData,
  telegramController.linkTelegramAccount
);

router.post('/unlink-account', 
  authMiddleware.authenticate,
  telegramController.unlinkTelegramAccount
);

router.get('/notifications/:userId', 
  authMiddleware.authenticate,
  telegramController.getUserNotifications
);

router.post('/send-notification', 
  authMiddleware.authenticate,
  telegramController.sendNotification
);

router.get('/bot-status', 
  telegramController.getBotStatus
);

export default router; 