import { Router } from 'express';
import { analyticsController as c } from '../controllers/analyticsController';
import { authMiddleware } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(authMiddleware.authenticate);

router.get('/overview', asyncHandler(c.overview));
router.get('/sales', asyncHandler(c.sales));
router.get('/stock-forecast', asyncHandler(c.stockForecast));
router.get('/profitability', asyncHandler(c.profitability));
router.get('/report/:period', asyncHandler(c.report)); // daily | weekly | monthly

export default router;
