import express from 'express';
import { authController } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';
import { authRateLimit } from '../middleware/rateLimit';

const router = express.Router();

// Регистрация и аутентификация
router.post('/register', authRateLimit, authController.register.bind(authController));
router.post('/login', authRateLimit, authController.login.bind(authController));
router.post('/logout', authMiddleware.authenticate, authController.logout.bind(authController));
router.post('/refresh', authController.refreshToken.bind(authController));

// Получение данных пользователя и компании
router.get('/me', authMiddleware.authenticate, authController.getCurrentUser.bind(authController));
router.get('/company', authMiddleware.authenticate, authController.getCompany.bind(authController));

// Управление профилем
router.put('/profile', authMiddleware.authenticate, authController.updateProfile.bind(authController));
router.put('/password', authMiddleware.authenticate, authController.changePassword.bind(authController));

// Переключение компании
router.post('/switch-company', authMiddleware.authenticate, authController.switchCompany.bind(authController));

// Управление паролями
router.post('/forgot-password', authController.forgotPassword.bind(authController));
router.post('/reset-password', authController.resetPassword.bind(authController));

export default router; 