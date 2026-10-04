import { Router } from 'express';

import authRoutes from './auth';
import productRoutes from './product';
import inventoryRoutes from './inventory';
import orderRoutes from './order';
import analyticsRoutes from './analytics';
import economicsRoutes from './economics';
import warehouseRoutes from './warehouse';
import labelRoutes from './labels';
import scanRoutes from './scan';
import marketplaceRoutes from './marketplace';
import telegramRoutes from './telegram';
import notificationRoutes from './notification';
import exportRoutes from './export';
import paymentRoutes from './payments';
import aiRoutes from './ai';

/** Все маршруты API монтируются под /api (см. src/index.ts). */
const router = Router();

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/orders', orderRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/economics', economicsRoutes);
router.use('/warehouses', warehouseRoutes);
router.use('/labels', labelRoutes);
router.use('/scan', scanRoutes);
router.use('/marketplace', marketplaceRoutes);
router.use('/telegram', telegramRoutes);
router.use('/notifications', notificationRoutes);
router.use('/export', exportRoutes);
router.use('/payments', paymentRoutes);
router.use('/ai', aiRoutes);

export default router;
