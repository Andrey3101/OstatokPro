import { Router } from 'express';
import { aiController } from '../controllers/aiController';
import { authMiddleware } from '../middleware/authMiddleware';
import { createRateLimit } from '../middleware/rateLimit';

const router = Router();

// Применяем аутентификацию ко всем маршрутам
router.use(authMiddleware.authenticate);

// Rate limiting для AI запросов (более строгий лимит)
router.use(createRateLimit({ windowMs: 60_000, max: 20, message: 'Слишком много запросов к AI, подождите минуту' }));

// Тестовый endpoint для проверки подключения
router.get('/test', aiController.testConnection);

// Получение AI инсайтов для дашборда
router.get('/insights', aiController.getInsights);

// Получение статистики использования AI
router.get('/stats', aiController.getStats);

// Рекомендации по закупкам
router.get('/recommendations/purchase', aiController.getPurchaseRecommendations);

// Рекомендации по ценообразованию
router.get('/recommendations/pricing', aiController.getPricingRecommendations);

// Рекомендации по управлению запасами
router.get('/recommendations/inventory', aiController.getInventoryRecommendations);

// Маркетинговые рекомендации
router.get('/recommendations/marketing', aiController.getMarketingRecommendations);

// Универсальный endpoint для получения рекомендаций
router.post('/recommendations', aiController.getRecommendation);

// AI чат
router.post('/chat', aiController.chat);

// Дополнительные маршруты для расширенной функциональности

// Получение рекомендаций для конкретного товара
router.get('/recommendations/product/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const { type = 'purchase' } = req.query;

    // Перенаправляем на соответствующий контроллер
    req.query['productId'] = productId;
    
    switch (type) {
      case 'purchase':
        return aiController.getPurchaseRecommendations(req, res);
      case 'pricing':
        return aiController.getPricingRecommendations(req, res);
      case 'inventory':
        return aiController.getInventoryRecommendations(req, res);
      case 'marketing':
        return aiController.getMarketingRecommendations(req, res);
      default:
        return res.status(400).json({
          success: false,
          error: {
            message: 'Invalid recommendation type',
            validTypes: ['purchase', 'pricing', 'inventory', 'marketing']
          }
        });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Internal server error' }
    });
  }
});

// Получение истории AI запросов пользователя
router.get('/history', async (_req, res) => {
  try {
    // Здесь можно добавить логику для получения истории запросов
    // Пока возвращаем заглушку
    return res.status(200).json({
      success: true,
      data: {
        history: [],
        totalRequests: 0,
        lastRequest: null
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Internal server error' }
    });
  }
});

// Сохранение избранных рекомендаций
router.post('/favorites', async (req, res) => {
  try {
    const { recommendationId, type, productId } = req.body;

    if (!recommendationId || !type) {
      return res.status(400).json({
        success: false,
        error: { message: 'recommendationId and type are required' }
      });
    }

    // Здесь можно добавить логику для сохранения избранных рекомендаций
    // Пока возвращаем заглушку
    return res.status(200).json({
      success: true,
      data: {
        id: recommendationId,
        type,
        productId,
        savedAt: new Date().toISOString()
      },
      message: 'Recommendation saved to favorites'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Internal server error' }
    });
  }
});

// Получение избранных рекомендаций
router.get('/favorites', async (_req, res) => {
  try {
    // Здесь можно добавить логику для получения избранных рекомендаций
    // Пока возвращаем заглушку
    return res.status(200).json({
      success: true,
      data: {
        favorites: [],
        total: 0
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Internal server error' }
    });
  }
});

// Удаление избранной рекомендации
router.delete('/favorites/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Здесь можно добавить логику для удаления избранной рекомендации
    // Пока возвращаем заглушку
    return res.status(200).json({
      success: true,
      data: { id },
      message: 'Recommendation removed from favorites'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Internal server error' }
    });
  }
});

// Получение конфигурации AI
router.get('/config', async (_req, res) => {
  try {
    const config = {
      model: 'deepseek-chat',
      temperature: 0.7,
      maxTokens: 2000,
      enableContext: true,
      enableRecommendations: true,
      enableChat: true,
      supportedTypes: [
        'purchase',
        'pricing', 
        'inventory',
        'marketing',
        'optimization'
      ],
      rateLimits: {
        requestsPerMinute: 10,
        requestsPerHour: 100,
        requestsPerDay: 1000
      }
    };

    return res.status(200).json({
      success: true,
      data: config,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Internal server error' }
    });
  }
});

// Обновление конфигурации AI (только для админов)
router.put('/config', async (req, res) => {
  try {
    // Проверяем права администратора
    if (!req.user || req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: { message: 'Admin access required' }
      });
    }

    const { temperature, maxTokens, enableContext, enableRecommendations, enableChat } = req.body;

    // Здесь можно добавить логику для обновления конфигурации
    // Пока возвращаем заглушку
    const updatedConfig = {
      temperature: temperature || 0.7,
      maxTokens: maxTokens || 2000,
      enableContext: enableContext !== undefined ? enableContext : true,
      enableRecommendations: enableRecommendations !== undefined ? enableRecommendations : true,
      enableChat: enableChat !== undefined ? enableChat : true,
      updatedAt: new Date().toISOString(),
      updatedBy: req.user.userId
    };

    return res.status(200).json({
      success: true,
      data: updatedConfig,
      message: 'AI configuration updated successfully'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Internal server error' }
    });
  }
});

export default router;
