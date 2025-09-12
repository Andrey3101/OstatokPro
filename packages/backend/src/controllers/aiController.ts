import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { AIService } from '../services/aiService';
import { 
  AIRecommendationType, 
  AIContext
} from '@ostatokpro/shared';
import { AppError, ErrorFactory } from '../utils/errorTypes';

export const aiController = {
  // Получение рекомендаций по закупкам
  getPurchaseRecommendations: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      const { productId } = req.query;
      const context: AIContext = {
        userId: req.user.userId,
        companyId: req.user.companyId!,
        userRole: req.user.role,
        currentPage: 'purchase-recommendations',
        selectedProduct: productId as string,
        additionalData: {
          filters: req.query
        }
      };

      logger.info('Getting purchase recommendations', { 
        userId: req.user.userId, 
        companyId: req.user.companyId,
        productId 
      });

      const response = await AIService.getPurchaseRecommendations(context, productId as string);

      return res.status(200).json({
        success: true,
        data: response,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('Get purchase recommendations error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получение рекомендаций по ценообразованию
  getPricingRecommendations: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      const { productId } = req.query;
      const context: AIContext = {
        userId: req.user.userId,
        companyId: req.user.companyId!,
        userRole: req.user.role,
        currentPage: 'pricing-recommendations',
        selectedProduct: productId as string,
        additionalData: {
          filters: req.query
        }
      };

      logger.info('Getting pricing recommendations', { 
        userId: req.user.userId, 
        companyId: req.user.companyId,
        productId 
      });

      const response = await AIService.getPricingRecommendations(context, productId as string);

      return res.status(200).json({
        success: true,
        data: response,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('Get pricing recommendations error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получение рекомендаций по управлению запасами
  getInventoryRecommendations: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      const { productId } = req.query;
      const context: AIContext = {
        userId: req.user.userId,
        companyId: req.user.companyId!,
        userRole: req.user.role,
        currentPage: 'inventory-recommendations',
        selectedProduct: productId as string,
        additionalData: {
          filters: req.query
        }
      };

      logger.info('Getting inventory recommendations', { 
        userId: req.user.userId, 
        companyId: req.user.companyId,
        productId 
      });

      const response = await AIService.getInventoryRecommendations(context, productId as string);

      return res.status(200).json({
        success: true,
        data: response,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('Get inventory recommendations error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получение маркетинговых рекомендаций
  getMarketingRecommendations: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      const { productId } = req.query;
      const context: AIContext = {
        userId: req.user.userId,
        companyId: req.user.companyId!,
        userRole: req.user.role,
        currentPage: 'marketing-recommendations',
        selectedProduct: productId as string,
        additionalData: {
          filters: req.query
        }
      };

      logger.info('Getting marketing recommendations', { 
        userId: req.user.userId, 
        companyId: req.user.companyId,
        productId 
      });

      const response = await AIService.getMarketingRecommendations(context, productId as string);

      return res.status(200).json({
        success: true,
        data: response,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('Get marketing recommendations error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // AI чат
  chat: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      const { message, sessionId } = req.body;

      if (!message || typeof message !== 'string') {
        return res.status(400).json({
          success: false,
          error: { message: 'Message is required and must be a string' }
        });
      }

      const context: AIContext = {
        userId: req.user.userId,
        companyId: req.user.companyId!,
        userRole: req.user.role,
        currentPage: req.headers.referer || 'unknown',
        additionalData: {
          sessionId,
          userAgent: req.headers['user-agent']
        }
      };

      logger.info('AI chat request', { 
        userId: req.user.userId, 
        companyId: req.user.companyId,
        messageLength: message.length,
        sessionId 
      });

      const response = await AIService.chatWithAI(message, context, sessionId);

      return res.status(200).json({
        success: true,
        data: response,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('AI chat error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получение AI инсайтов для дашборда
  getInsights: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      const context: AIContext = {
        userId: req.user.userId,
        companyId: req.user.companyId!,
        userRole: req.user.role,
        currentPage: 'dashboard',
        additionalData: {
          filters: req.query
        }
      };

      logger.info('Getting AI insights', { 
        userId: req.user.userId, 
        companyId: req.user.companyId 
      });

      const insights = await AIService.getAIInsights(context);

      return res.status(200).json({
        success: true,
        data: {
          insights,
          totalInsights: insights.length,
          criticalInsights: insights.filter(i => i.impact === 'high').length,
          actionableInsights: insights.filter(i => i.actionable).length
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('Get AI insights error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Универсальный метод для получения рекомендаций
  getRecommendation: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      const { type, productId, customPrompt } = req.body;

      if (!type || !Object.values(AIRecommendationType).includes(type)) {
        return res.status(400).json({
          success: false,
          error: { 
            message: 'Invalid recommendation type',
            validTypes: Object.values(AIRecommendationType)
          }
        });
      }

      const context: AIContext = {
        userId: req.user.userId,
        companyId: req.user.companyId!,
        userRole: req.user.role,
        currentPage: 'ai-recommendations',
        selectedProduct: productId,
        additionalData: {
          customPrompt,
          requestBody: req.body
        }
      };

      logger.info('Getting AI recommendation', { 
        userId: req.user.userId, 
        companyId: req.user.companyId,
        type,
        productId 
      });

      const response = await AIService.getRecommendation(
        type as AIRecommendationType,
        context,
        productId,
        customPrompt
      );

      return res.status(200).json({
        success: true,
        data: response,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('Get AI recommendation error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получение статистики использования AI
  getStats: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      // Здесь можно добавить логику для получения статистики
      // Например, количество запросов, популярные типы рекомендаций и т.д.

      const stats = {
        totalRequests: 0,
        requestsByType: {
          purchase: 0,
          pricing: 0,
          inventory: 0,
          marketing: 0,
          chat: 0
        },
        averageResponseTime: 0,
        successRate: 0,
        tokensUsed: 0,
        lastRequest: null
      };

      return res.status(200).json({
        success: true,
        data: stats,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('Get AI stats error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Тестирование подключения к AI
  testConnection: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      const context: AIContext = {
        userId: req.user.userId,
        companyId: req.user.companyId!,
        userRole: req.user.role,
        currentPage: 'ai-test'
      };

      // Простой тестовый запрос
      const response = await AIService.chatWithAI(
        'Привет! Это тестовое сообщение для проверки подключения.',
        context
      );

      return res.status(200).json({
        success: true,
        data: {
          connected: response.success,
          responseTime: response.metadata.processingTime,
          model: response.metadata.model,
          tokensUsed: response.metadata.tokensUsed,
          message: response.data.type === 'chat' ? response.data.message : 'Test completed'
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('AI connection test error:', error);
      return res.status(500).json({
        success: false,
        error: { 
          message: 'AI connection test failed',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }
};
