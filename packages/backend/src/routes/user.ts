import express from 'express';
import { userController } from '../controllers/userController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Получение профиля пользователя
router.get('/profile',
  authMiddleware.authenticate,
  userController.getProfile.bind(userController)
);

// Получение текущего пользователя (для Telegram Bot)
router.get('/me',
  authMiddleware.authenticate,
  userController.getCurrentUser.bind(userController)
);

// Получение статистики пользователя
router.get('/stats',
  authMiddleware.authenticate,
  userController.getUserStats.bind(userController)
);

// Получение информации о биллинге
router.get('/billing',
  authMiddleware.authenticate,
  userController.getBillingInfo.bind(userController)
);

// Получение настроек уведомлений
router.get('/notifications',
  authMiddleware.authenticate,
  userController.getNotificationSettings.bind(userController)
);

// Получение настроек Telegram
router.get('/telegram',
  authMiddleware.authenticate,
  userController.getTelegramSettings.bind(userController)
);

// Получение настроек Email
router.get('/email',
  authMiddleware.authenticate,
  userController.getEmailSettings.bind(userController)
);

// Получение настроек отчётов
router.get('/reports',
  authMiddleware.authenticate,
  userController.getReportSettings.bind(userController)
);

// Получение настроек алертов
router.get('/alerts',
  authMiddleware.authenticate,
  userController.getAlertSettings.bind(userController)
);

// Получение настроек дашборда
router.get('/dashboard',
  authMiddleware.authenticate,
  userController.getDashboardSettings.bind(userController)
);

// Получение настроек доступа
router.get('/access',
  authMiddleware.authenticate,
  userController.getAccessSettings.bind(userController)
);

// Обновление профиля пользователя
router.put('/profile',
  authMiddleware.authenticate,
  userController.updateProfile.bind(userController)
);

// Получение настроек пользователя
router.get('/settings',
  authMiddleware.authenticate,
  userController.getSettings.bind(userController)
);

// Обновление настроек пользователя
router.put('/settings',
  authMiddleware.authenticate,
  userController.updateSettings.bind(userController)
);

export default router; 