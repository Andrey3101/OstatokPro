import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const subscriptionController = {
  // Получить доступные тарифные планы
  async getPlans(_req: Request, res: Response) {
    try {
      const plans = [
        {
          id: 'basic',
          name: 'Базовый',
          price: 990,
          period: 'month',
          features: [
            'До 1000 товаров',
            'До 100 заказов в месяц',
            'Базовая аналитика',
            'Email поддержка',
            'Интеграция с 2 маркетплейсами'
          ]
        },
        {
          id: 'pro',
          name: 'Профессиональный',
          price: 1990,
          period: 'month',
          features: [
            'До 10000 товаров',
            'Неограниченные заказы',
            'Расширенная аналитика',
            'Приоритетная поддержка',
            'Интеграция с 5 маркетплейсами',
            'API доступ',
            'Автоматические отчеты'
          ],
          popular: true
        },
        {
          id: 'enterprise',
          name: 'Корпоративный',
          price: 4990,
          period: 'month',
          features: [
            'Неограниченные товары',
            'Неограниченные заказы',
            'Полная аналитика',
            'Персональный менеджер',
            'Все интеграции',
            'Полный API доступ',
            'Кастомные отчеты',
            'Белый лейбл'
          ]
        }
      ];

      return res.status(200).json({
        success: true,
        data: plans
      });
    } catch (error) {
      logger.error('Get subscription plans error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Создать подписку
  async createSubscription(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { planId, paymentMethodId } = req.body;

      if (!planId) {
        return res.status(400).json({
          success: false,
          error: { message: 'Plan ID is required' }
        });
      }

      // Валидация плана
      const validPlans = ['basic', 'pro', 'enterprise'];
      if (!validPlans.includes(planId)) {
        return res.status(400).json({
          success: false,
          error: { message: 'Invalid plan ID' }
        });
      }

      // Здесь должна быть интеграция с платежной системой
      // Пока что симулируем успешную оплату
      const subscriptionData = {
        userId: req.user.userId,
        planId,
        status: 'active',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 дней
        paymentMethodId: paymentMethodId || null,
        amount: planId === 'basic' ? 990 : planId === 'pro' ? 1990 : 4990
      };

      // Обновляем подписку пользователя
      const updatedUser = await (prisma.user as any).update({
        where: { id: req.user.userId },
        data: {
          subscription: planId.toUpperCase(),
          subscriptionExpiresAt: subscriptionData.endDate
        }
      });

      logger.info(`Subscription created for user ${req.user.userId}`, {
        userId: req.user.userId,
        planId,
        amount: subscriptionData.amount
      });

      return res.status(201).json({
        success: true,
        data: {
          subscription: {
            id: `sub_${Date.now()}`,
            planId: subscriptionData.planId,
            status: subscriptionData.status,
            startDate: subscriptionData.startDate,
            endDate: subscriptionData.endDate,
            amount: subscriptionData.amount
          },
          user: {
            id: updatedUser.id,
            subscription: (updatedUser as any).subscription,
            subscriptionExpiresAt: (updatedUser as any).subscriptionExpiresAt
          }
        }
      });
    } catch (error) {
      logger.error('Create subscription error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получить текущую подписку пользователя
  async getCurrentSubscription(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const user = await (prisma.user as any).findUnique({
        where: { id: req.user.userId },
        select: {
          subscription: true,
          subscriptionExpiresAt: true
        }
      });

      return res.status(200).json({
        success: true,
        data: {
          subscription: user ? {
            planId: (user as any).subscription.toLowerCase(),
            status: 'active',
            expiresAt: (user as any).subscriptionExpiresAt
          } : null,
          user: {
            subscription: (user as any)?.subscription,
            subscriptionExpiresAt: (user as any)?.subscriptionExpiresAt
          }
        }
      });
    } catch (error) {
      logger.error('Get current subscription error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Отменить подписку
  async cancelSubscription(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      // Возвращаем пользователя на бесплатный план
      await (prisma.user as any).update({
        where: { id: req.user.userId },
        data: {
          subscription: 'FREE',
          subscriptionExpiresAt: null
        }
      });

      logger.info(`Subscription cancelled for user ${req.user.userId}`);

      return res.status(200).json({
        success: true,
        data: { message: 'Subscription cancelled successfully' }
      });
    } catch (error) {
      logger.error('Cancel subscription error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Обновить подписку
  async updateSubscription(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { planId } = req.body;

      if (!planId) {
        return res.status(400).json({
          success: false,
          error: { message: 'Plan ID is required' }
        });
      }

      const validPlans = ['basic', 'pro', 'enterprise'];
      if (!validPlans.includes(planId)) {
        return res.status(400).json({
          success: false,
          error: { message: 'Invalid plan ID' }
        });
      }

      // Обновляем пользователя
      await (prisma.user as any).update({
        where: { id: req.user.userId },
        data: {
          subscription: planId.toUpperCase()
        }
      });

      logger.info(`Subscription updated for user ${req.user.userId}`, {
        userId: req.user.userId,
        newPlanId: planId
      });

      return res.status(200).json({
        success: true,
        data: {
          subscription: {
            planId,
            status: 'active'
          }
        }
      });
    } catch (error) {
      logger.error('Update subscription error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }
};