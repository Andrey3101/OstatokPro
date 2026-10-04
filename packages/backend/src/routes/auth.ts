import express from 'express';
import { authController } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';
import { loginRateLimit } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';

const router = express.Router();
const auth = authMiddleware.authenticate;

router.post('/register', loginRateLimit, asyncHandler(authController.register));
router.post('/login', loginRateLimit, asyncHandler(authController.login));
router.post('/refresh', asyncHandler(authController.refreshToken));
router.post('/forgot-password', loginRateLimit, asyncHandler(authController.forgotPassword));
router.post('/reset-password', loginRateLimit, asyncHandler(authController.resetPassword));

router.post('/logout', auth, asyncHandler(authController.logout));
router.get('/me', auth, asyncHandler(authController.getCurrentUser));
router.get('/company', auth, asyncHandler(authController.getCompany));
router.put('/company', auth, authMiddleware.requireRole('ADMIN'), asyncHandler(authController.updateCompany));
router.put('/profile', auth, asyncHandler(authController.updateProfile));
router.put('/password', auth, asyncHandler(authController.changePassword));

export default router;
