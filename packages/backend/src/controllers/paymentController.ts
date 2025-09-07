import { Request, Response } from 'express';
import { paymentService } from '../services/paymentService';
import { logger } from '../utils/logger';

export const paymentController = {
  /**
   * Создать платеж за подписку
   */
  async createSubscriptionPayment(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { planId, paymentMethod } = req.body;

      if (!planId || !paymentMethod) {
        return res.status(400).json({
          success: false,
          error: { message: 'Plan ID and payment method are required' }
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

      // Определяем стоимость плана
      const planPrices = {
        basic: 99000,      // 990 рублей в копейках
        pro: 199000,       // 1990 рублей в копейках
        enterprise: 499000 // 4990 рублей в копейках
      };

      const planNames = {
        basic: 'Базовый',
        pro: 'Профессиональный',
        enterprise: 'Корпоративный'
      };

      const amount = planPrices[planId as keyof typeof planPrices];
      const planName = planNames[planId as keyof typeof planNames];

      // Создаем платеж
      const paymentResult = await paymentService.createPayment({
        userId: req.user.userId,
        amount: amount,
        currency: 'RUB',
        description: `Подписка ${planName} на месяц`,
        paymentMethod: paymentMethod,
        metadata: {
          planId,
          planName,
          type: 'subscription'
        }
      });

      if (!paymentResult.success) {
        return res.status(400).json({
          success: false,
          error: { message: paymentResult.error || 'Payment creation failed' }
        });
      }

      logger.info('Subscription payment created', {
        userId: req.user.userId,
        planId,
        paymentId: paymentResult.paymentId,
        amount
      });

      return res.status(201).json({
        success: true,
        data: {
          paymentId: paymentResult.paymentId,
          paymentUrl: paymentResult.paymentUrl,
          amount: amount,
          currency: 'RUB',
          planId,
          planName
        }
      });
    } catch (error) {
      logger.error('Create subscription payment error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  /**
   * Получить статус платежа
   */
  async getPaymentStatus(req: Request, res: Response) {
    try {
      const { paymentId } = req.params;

      if (!paymentId) {
        return res.status(400).json({
          success: false,
          error: { message: 'Payment ID is required' }
        });
      }

      const payment = await paymentService.getPayment(paymentId);

      if (!payment) {
        return res.status(404).json({
          success: false,
          error: { message: 'Payment not found' }
        });
      }

      // Проверяем права доступа
      if (req.user && payment.userId !== req.user.userId) {
        return res.status(403).json({
          success: false,
          error: { message: 'Access denied' }
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          id: payment.id,
          status: payment.status,
          amount: payment.amount,
          currency: payment.currency,
          description: payment.description,
          paymentMethod: payment.paymentMethod,
          createdAt: payment.createdAt,
          paidAt: payment.paidAt,
          expiresAt: payment.expiresAt,
          paymentUrl: payment.paymentData?.ykPayment?.confirmation?.confirmation_url ||
                     payment.paymentData?.tinkoffPayment?.PaymentURL ||
                     payment.paymentData?.stripePaymentIntent?.client_secret
        }
      });
    } catch (error) {
      logger.error('Get payment status error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  /**
   * Получить платежи пользователя
   */
  async getUserPayments(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const limit = parseInt(req.query['limit'] as string) || 10;
      const offset = parseInt(req.query['offset'] as string) || 0;

      const payments = await paymentService.getUserPayments(
        req.user.userId,
        limit,
        offset
      );

      return res.status(200).json({
        success: true,
        data: {
          payments: payments.map(payment => ({
            id: payment.id,
            status: payment.status,
            amount: payment.amount,
            currency: payment.currency,
            description: payment.description,
            paymentMethod: payment.paymentMethod,
            createdAt: payment.createdAt,
            paidAt: payment.paidAt,
            subscription: payment.subscription ? {
              planName: payment.subscription.planName,
              planId: payment.subscription.planId
            } : null
          })),
          pagination: {
            limit,
            offset,
            total: payments.length
          }
        }
      });
    } catch (error) {
      logger.error('Get user payments error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  /**
   * Отменить платеж
   */
  async cancelPayment(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { paymentId } = req.params;

      if (!paymentId) {
        return res.status(400).json({
          success: false,
          error: { message: 'Payment ID is required' }
        });
      }

      // Проверяем права доступа
      const payment = await paymentService.getPayment(paymentId);
      if (!payment || payment.userId !== req.user.userId) {
        return res.status(404).json({
          success: false,
          error: { message: 'Payment not found' }
        });
      }

      // Проверяем, можно ли отменить платеж
      if (payment.status !== 'PENDING') {
        return res.status(400).json({
          success: false,
          error: { message: 'Payment cannot be cancelled' }
        });
      }

      const success = await paymentService.cancelPayment(paymentId);

      if (!success) {
        return res.status(500).json({
          success: false,
          error: { message: 'Failed to cancel payment' }
        });
      }

      logger.info('Payment cancelled', {
        paymentId,
        userId: req.user.userId
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Payment cancelled successfully' }
      });
    } catch (error) {
      logger.error('Cancel payment error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  /**
   * Получить доступные методы оплаты
   */
  async getPaymentMethods(_req: Request, res: Response) {
    try {
      const methods = [
        {
          id: 'yookassa',
          name: 'ЮKassa',
          description: 'Банковские карты, электронные деньги',
          icon: '💳',
          supportedCurrencies: ['RUB'],
          isAvailable: true
        },
        {
          id: 'tinkoff',
          name: 'Тинькофф',
          description: 'Банковские карты Тинькофф',
          icon: '🏦',
          supportedCurrencies: ['RUB'],
          isAvailable: true
        },
        {
          id: 'card',
          name: 'Банковская карта',
          description: 'Visa, MasterCard, МИР',
          icon: '💳',
          supportedCurrencies: ['RUB', 'USD', 'EUR'],
          isAvailable: true
        }
      ];

      return res.status(200).json({
        success: true,
        data: { methods }
      });
    } catch (error) {
      logger.error('Get payment methods error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }
};
