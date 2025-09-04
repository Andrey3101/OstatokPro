import { Router } from 'express';
import { advancedAnalyticsController } from '../controllers/advancedAnalyticsController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Применяем middleware аутентификации ко всем маршрутам
router.use(authMiddleware.authenticate);

// Маршруты для аналитики товаров
router.get('/products', advancedAnalyticsController.getProductAnalytics);

// Маршруты для прогнозирования спроса
router.get('/forecasts', advancedAnalyticsController.getDemandForecasts);
router.post('/forecasts', advancedAnalyticsController.createDemandForecast);
router.post('/forecasts/generate', advancedAnalyticsController.generateAutomaticForecasts);

// Аналитика по складам
router.get('/warehouses', advancedAnalyticsController.getWarehouseAnalytics);

export default router; 