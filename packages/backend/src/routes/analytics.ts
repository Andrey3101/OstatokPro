import express from 'express';
import { analyticsController } from '../controllers/analyticsController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = express.Router();

// Получение ежедневного отчёта
router.get('/daily',
  authMiddleware.authenticate,
  analyticsController.getDailyReport
);

// Получение недельного отчёта
router.get('/weekly',
  authMiddleware.authenticate,
  analyticsController.getWeeklyReport
);

// Получение месячного отчёта
router.get('/monthly',
  authMiddleware.authenticate,
  analyticsController.getMonthlyReport
);

// Получение прогнозов
router.get('/forecasts',
  authMiddleware.authenticate,
  analyticsController.getForecasts
);

// Получение прогнозов инвентаря
router.get('/inventory-predictions',
  authMiddleware.authenticate,
  analyticsController.getInventoryPredictions
);

// Получение общей аналитики
router.get('/overview',
  authMiddleware.authenticate,
  analyticsController.getAnalyticsOverview
);

// Получение аналитики продаж
router.get('/sales',
  authMiddleware.authenticate,
  analyticsController.getSalesAnalytics
);

// Получение аналитики прибыльности
router.get('/profitability',
  authMiddleware.authenticate,
  analyticsController.getProfitabilityAnalytics
);

// Получение аналитики товаров
router.get('/products',
  authMiddleware.authenticate,
  analyticsController.getProductAnalytics
);

export default router; 