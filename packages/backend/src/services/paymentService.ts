import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export interface PaymentGatewayConfig {
  yookassa: {
    shopId: string;
    secretKey: string;
    isTestMode: boolean;
  };
  tinkoff: {
    terminalKey: string;
    password: string;
    isTestMode: boolean;
  };
  stripe: {
    publishableKey: string;
    secretKey: string;
    webhookSecret: string;
  };
}

export interface CreatePaymentRequest {
  userId: string;
  amount: number; // в копейках
  currency: string;
  description: string;
  paymentMethod: 'card' | 'bank_transfer' | 'yookassa' | 'tinkoff';
  subscriptionId?: string;
  metadata?: Record<string, any>;
}

export interface PaymentResult {
  success: boolean;
  paymentId?: string;
  externalId?: string;
  paymentUrl?: string;
  error?: string;
}

export class PaymentService {
  private config: PaymentGatewayConfig;

  constructor(config: PaymentGatewayConfig) {
    this.config = config;
  }

  /**
   * Создать платеж
   */
  async createPayment(request: CreatePaymentRequest): Promise<PaymentResult> {
    try {
      // Создаем запись о платеже в БД
      const payment = await (prisma.payment as any).create({
        data: {
          userId: request.userId,
          subscriptionId: request.subscriptionId,
          amount: request.amount,
          currency: request.currency,
          description: request.description,
          paymentMethod: request.paymentMethod.toUpperCase(),
          status: 'PENDING',
          paymentData: request.metadata || {},
          expiresAt: new Date(Date.now() + 15 * 60 * 1000) // 15 минут
        }
      });

      logger.info('Payment created', { paymentId: payment.id, userId: request.userId });

      // Выбираем платежный шлюз
      switch (request.paymentMethod) {
        case 'yookassa':
          return await this.createYooKassaPayment(payment, request);
        case 'tinkoff':
          return await this.createTinkoffPayment(payment, request);
        case 'card':
          return await this.createStripePayment(payment, request);
        default:
          throw new Error(`Unsupported payment method: ${request.paymentMethod}`);
      }
    } catch (error) {
      logger.error('Create payment error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Создать платеж через ЮKassa
   */
  private async createYooKassaPayment(payment: any, request: CreatePaymentRequest): Promise<PaymentResult> {
    try {
      const yooKassa = require('yookassa');
      const yk = yooKassa({
        shopId: this.config.yookassa.shopId,
        secretKey: this.config.yookassa.secretKey
      });

      const paymentData = {
        amount: {
          value: (request.amount / 100).toFixed(2),
          currency: request.currency
        },
        confirmation: {
          type: 'redirect',
          return_url: `${process.env['FRONTEND_URL']}/payment/success?payment_id=${payment.id}`
        },
        description: request.description,
        metadata: {
          paymentId: payment.id,
          userId: request.userId
        }
      };

      const ykPayment = await yk.createPayment(paymentData);

      // Обновляем платеж с внешним ID
      await (prisma.payment as any).update({
        where: { id: payment.id },
        data: {
          externalId: ykPayment.id,
          paymentData: {
            ...payment.paymentData,
            ykPayment: ykPayment
          }
        }
      });

      return {
        success: true,
        paymentId: payment.id,
        externalId: ykPayment.id,
        paymentUrl: ykPayment.confirmation?.confirmation_url
      };
    } catch (error) {
      logger.error('YooKassa payment creation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'YooKassa error'
      };
    }
  }

  /**
   * Создать платеж через Тинькофф
   */
  private async createTinkoffPayment(payment: any, request: CreatePaymentRequest): Promise<PaymentResult> {
    try {
      const TinkoffAPI = require('tinkoff-payment-api');
      const tinkoff = new TinkoffAPI({
        terminalKey: this.config.tinkoff.terminalKey,
        password: this.config.tinkoff.password,
        isTestMode: this.config.tinkoff.isTestMode
      });

      const paymentData = {
        OrderId: payment.id,
        Amount: request.amount,
        Description: request.description,
        SuccessURL: `${process.env['FRONTEND_URL']}/payment/success?payment_id=${payment.id}`,
        FailURL: `${process.env['FRONTEND_URL']}/payment/failed?payment_id=${payment.id}`,
        NotificationURL: `${process.env['API_URL']}/webhooks/tinkoff`,
        CustomerKey: request.userId
      };

      const tinkoffPayment = await tinkoff.init(paymentData);

      // Обновляем платеж с внешним ID
      await (prisma.payment as any).update({
        where: { id: payment.id },
        data: {
          externalId: tinkoffPayment.PaymentId,
          paymentData: {
            ...payment.paymentData,
            tinkoffPayment: tinkoffPayment
          }
        }
      });

      return {
        success: true,
        paymentId: payment.id,
        externalId: tinkoffPayment.PaymentId,
        paymentUrl: tinkoffPayment.PaymentURL
      };
    } catch (error) {
      logger.error('Tinkoff payment creation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Tinkoff error'
      };
    }
  }

  /**
   * Создать платеж через Stripe
   */
  private async createStripePayment(payment: any, request: CreatePaymentRequest): Promise<PaymentResult> {
    try {
      const stripe = require('stripe')(this.config.stripe.secretKey);

      const paymentIntent = await stripe.paymentIntents.create({
        amount: request.amount,
        currency: request.currency.toLowerCase(),
        description: request.description,
        metadata: {
          paymentId: payment.id,
          userId: request.userId
        }
      });

      // Обновляем платеж с внешним ID
      await (prisma.payment as any).update({
        where: { id: payment.id },
        data: {
          externalId: paymentIntent.id,
          paymentData: {
            ...payment.paymentData,
            stripePaymentIntent: paymentIntent
          }
        }
      });

      return {
        success: true,
        paymentId: payment.id,
        externalId: paymentIntent.id,
        paymentUrl: `${process.env['FRONTEND_URL']}/payment/stripe?payment_intent=${paymentIntent.id}`
      };
    } catch (error) {
      logger.error('Stripe payment creation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Stripe error'
      };
    }
  }

  /**
   * Подтвердить платеж
   */
  async confirmPayment(paymentId: string, externalData?: any): Promise<boolean> {
    try {
      const payment = await (prisma.payment as any).findUnique({
        where: { id: paymentId },
        include: { subscription: true }
      });

      if (!payment) {
        logger.error('Payment not found', { paymentId });
        return false;
      }

      // Обновляем статус платежа
      await (prisma.payment as any).update({
        where: { id: paymentId },
        data: {
          status: 'COMPLETED',
          paidAt: new Date(),
          paymentData: {
            ...payment.paymentData,
            confirmationData: externalData
          }
        }
      });

      // Если это платеж за подписку, активируем её
      if (payment.subscriptionId) {
        await this.activateSubscription(payment.subscriptionId);
      }

      logger.info('Payment confirmed', { paymentId });
      return true;
    } catch (error) {
      logger.error('Confirm payment error:', error);
      return false;
    }
  }

  /**
   * Активировать подписку
   */
  private async activateSubscription(subscriptionId: string): Promise<void> {
    try {
      const subscription = await (prisma.subscription as any).findUnique({
        where: { id: subscriptionId }
      });

      if (!subscription) {
        throw new Error('Subscription not found');
      }

      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 1); // +1 месяц

      await (prisma.subscription as any).update({
        where: { id: subscriptionId },
        data: {
          status: 'ACTIVE',
          startDate: new Date(),
          endDate: endDate,
          nextBillingDate: endDate
        }
      });

      // Обновляем подписку пользователя
      await (prisma.user as any).update({
        where: { id: subscription.userId },
        data: {
          subscription: subscription.planId.toUpperCase(),
          subscriptionExpiresAt: endDate
        }
      });

      logger.info('Subscription activated', { subscriptionId });
    } catch (error) {
      logger.error('Activate subscription error:', error);
      throw error;
    }
  }

  /**
   * Отменить платеж
   */
  async cancelPayment(paymentId: string): Promise<boolean> {
    try {
      await (prisma.payment as any).update({
        where: { id: paymentId },
        data: {
          status: 'CANCELLED',
          updatedAt: new Date()
        }
      });

      logger.info('Payment cancelled', { paymentId });
      return true;
    } catch (error) {
      logger.error('Cancel payment error:', error);
      return false;
    }
  }

  /**
   * Получить платеж по ID
   */
  async getPayment(paymentId: string): Promise<any> {
    try {
      return await (prisma.payment as any).findUnique({
        where: { id: paymentId },
        include: {
          user: {
            select: { id: true, email: true, firstName: true, lastName: true }
          },
          subscription: true
        }
      });
    } catch (error) {
      logger.error('Get payment error:', error);
      return null;
    }
  }

  /**
   * Получить платежи пользователя
   */
  async getUserPayments(userId: string, limit: number = 10, offset: number = 0): Promise<any[]> {
    try {
      return await (prisma.payment as any).findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          subscription: {
            select: { planName: true, planId: true }
          }
        }
      });
    } catch (error) {
      logger.error('Get user payments error:', error);
      return [];
    }
  }
}

// Экспортируем экземпляр сервиса
export const paymentService = new PaymentService({
  yookassa: {
    shopId: process.env['YOOKASSA_SHOP_ID'] || '',
    secretKey: process.env['YOOKASSA_SECRET_KEY'] || '',
    isTestMode: process.env['NODE_ENV'] !== 'production'
  },
  tinkoff: {
    terminalKey: process.env['TINKOFF_TERMINAL_KEY'] || '',
    password: process.env['TINKOFF_PASSWORD'] || '',
    isTestMode: process.env['NODE_ENV'] !== 'production'
  },
  stripe: {
    publishableKey: process.env['STRIPE_PUBLISHABLE_KEY'] || '',
    secretKey: process.env['STRIPE_SECRET_KEY'] || '',
    webhookSecret: process.env['STRIPE_WEBHOOK_SECRET'] || ''
  }
});
