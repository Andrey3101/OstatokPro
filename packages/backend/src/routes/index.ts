import express from 'express';
import { cacheMiddleware } from '../middleware/cache';
import { generalLimiter, authLimiter } from '../middleware/rateLimit';

// Import routes
import authRoutes from './auth';
import productRoutes from './product';
import inventoryRoutes from './inventory';
import orderRoutes from './order';
import analyticsRoutes from './analytics';
import automationRoutes from './automation';
import customerRoutes from './customers';
import warehouseRoutes from './warehouse';
import labelRoutes from './labels';
import scanRoutes from './scan';
import marketplaceRoutes from './marketplace';
import ozonRoutes from './ozon';
import telegramRoutes from './telegram';
import systemRoutes from './system';
import telegramNotificationRoutes from './telegramNotifications';
import notificationRoutes from './notification';
import subscriptionRoutes from './subscription';
import exportRoutes from './export';
import paymentRoutes from './payments';
// Добавляем новые маршруты
import employeeRoutes from './employee';
import webhookRoutes from './webhook';

const router = express.Router();

// Apply cache middleware with proper options
router.use('/products', cacheMiddleware.productCache({ ttl: 300 }));
router.use('/inventory', cacheMiddleware.inventoryCache({ ttl: 180 }));
router.use('/orders', cacheMiddleware.orderCache({ ttl: 120 }));
router.use('/analytics', cacheMiddleware.analyticsCache({ ttl: 3600 }));

// Apply rate limiting
router.use('/auth', authLimiter);
router.use('/', generalLimiter);

// API Routes - все под /api
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/orders', orderRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/automation', automationRoutes);
router.use('/customers', customerRoutes);
router.use('/warehouses', warehouseRoutes);
router.use('/labels', labelRoutes);
router.use('/scan', scanRoutes);
router.use('/marketplace', marketplaceRoutes);
router.use('/ozon', ozonRoutes);
router.use('/notifications', notificationRoutes);
router.use('/subscription', subscriptionRoutes);
router.use('/telegram', telegramRoutes);
router.use('/system', systemRoutes);
router.use('/telegram-notifications', telegramNotificationRoutes);
router.use('/export', exportRoutes);
router.use('/payments', paymentRoutes);
// Добавляем новые маршруты
router.use('/employees', employeeRoutes);
router.use('/webhooks', webhookRoutes);

// Cache management endpoints
router.post('/cache/clear', async (_req, res) => {
  try {
    // TODO: Implement cache clearing
    return res.status(200).json({
      success: true,
      data: { message: 'Cache cleared successfully' }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Failed to clear cache' }
    });
  }
});

router.get('/cache/stats', async (_req, res) => {
  try {
    // TODO: Implement cache stats
    return res.status(200).json({
      success: true,
      data: { stats: {} }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Failed to get cache stats' }
    });
  }
});

export default router;
