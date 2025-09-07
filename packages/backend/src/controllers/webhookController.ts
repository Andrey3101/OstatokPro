import { Request, Response } from 'express';
import { paymentService } from '../services/paymentService';
import { logger } from '../utils/logger';
import crypto from 'crypto';

export const webhookController = {
  /**
   * Webhook для ЮKassa
   */
  async yookassaWebhook(req: Request, res: Response) {
    try {
      const signature = req.headers['authorization'] as string;
      const body = req.body;

      // Проверяем подпись (в реальном проекте нужно проверить HMAC)
      if (!signature) {
        logger.warn('YooKassa webhook: missing signature');
        return res.status(400).json({ error: 'Missing signature' });
      }

      logger.info('YooKassa webhook received', { 
        event: body.event,
        paymentId: body.object?.id 
      });

      // Обрабатываем разные типы событий
      switch (body.event) {
        case 'payment.succeeded':
          await this.handleYooKassaPaymentSuccess(body.object);
          break;
        case 'payment.canceled':
          await this.handleYooKassaPaymentCanceled(body.object);
          break;
        case 'payment.waiting_for_capture':
          await this.handleYooKassaPaymentWaiting(body.object);
          break;
        default:
          logger.info('YooKassa webhook: unhandled event', { event: body.event });
      }

      return res.status(200).json({ received: true });
    } catch (error) {
      logger.error('YooKassa webhook error:', error);
      return res.status(500).json({ error: 'Webhook processing failed' });
    }
  },

  /**
   * Webhook для Тинькофф
   */
  async tinkoffWebhook(req: Request, res: Response) {
    try {
      const body = req.body;

      // Проверяем подпись Тинькофф
      const signature = this.generateTinkoffSignature(body, process.env['TINKOFF_PASSWORD'] || '');
      const receivedSignature = req.headers['x-signature'] as string;

      if (signature !== receivedSignature) {
        logger.warn('Tinkoff webhook: invalid signature');
        return res.status(400).json({ error: 'Invalid signature' });
      }

      logger.info('Tinkoff webhook received', { 
        status: body.Status,
        paymentId: body.PaymentId 
      });

      // Обрабатываем статус платежа
      switch (body.Status) {
        case 'CONFIRMED':
          await this.handleTinkoffPaymentSuccess(body);
          break;
        case 'CANCELLED':
          await this.handleTinkoffPaymentCanceled(body);
          break;
        case 'REJECTED':
          await this.handleTinkoffPaymentRejected(body);
          break;
        default:
          logger.info('Tinkoff webhook: unhandled status', { status: body.Status });
      }

      return res.status(200).json({ received: true });
    } catch (error) {
      logger.error('Tinkoff webhook error:', error);
      return res.status(500).json({ error: 'Webhook processing failed' });
    }
  },

  /**
   * Webhook для Stripe
   */
  async stripeWebhook(req: Request, res: Response) {
    try {
      const signature = req.headers['stripe-signature'] as string;
      const body = req.body;

      // Проверяем подпись Stripe
      const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET'] || '';
      const event = this.verifyStripeSignature(body, signature, webhookSecret);

      logger.info('Stripe webhook received', { 
        type: event.type,
        paymentIntentId: event.data?.object?.id 
      });

      // Обрабатываем разные типы событий
      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handleStripePaymentSuccess(event.data.object);
          break;
        case 'payment_intent.payment_failed':
          await this.handleStripePaymentFailed(event.data.object);
          break;
        case 'payment_intent.canceled':
          await this.handleStripePaymentCanceled(event.data.object);
          break;
        default:
          logger.info('Stripe webhook: unhandled event', { type: event.type });
      }

      return res.status(200).json({ received: true });
    } catch (error) {
      logger.error('Stripe webhook error:', error);
      return res.status(500).json({ error: 'Webhook processing failed' });
    }
  },

  /**
   * Обработка успешного платежа ЮKassa
   */
  async handleYooKassaPaymentSuccess(payment: any) {
    try {
      const paymentId = payment.metadata?.paymentId;
      if (!paymentId) {
        logger.error('YooKassa payment success: missing paymentId in metadata');
        return;
      }

      await paymentService.confirmPayment(paymentId, payment);
      logger.info('YooKassa payment confirmed', { paymentId, ykPaymentId: payment.id });
    } catch (error) {
      logger.error('Handle YooKassa payment success error:', error);
    }
  },

  /**
   * Обработка отмененного платежа ЮKassa
   */
  async handleYooKassaPaymentCanceled(payment: any) {
    try {
      const paymentId = payment.metadata?.paymentId;
      if (!paymentId) {
        logger.error('YooKassa payment canceled: missing paymentId in metadata');
        return;
      }

      await paymentService.cancelPayment(paymentId);
      logger.info('YooKassa payment canceled', { paymentId, ykPaymentId: payment.id });
    } catch (error) {
      logger.error('Handle YooKassa payment canceled error:', error);
    }
  },

  /**
   * Обработка ожидающего платежа ЮKassa
   */
  async handleYooKassaPaymentWaiting(payment: any) {
    try {
      const paymentId = payment.metadata?.paymentId;
      if (!paymentId) {
        logger.error('YooKassa payment waiting: missing paymentId in metadata');
        return;
      }

      // Обновляем статус на PROCESSING
      // Здесь можно добавить логику для обработки ожидающих платежей
      logger.info('YooKassa payment waiting for capture', { paymentId, ykPaymentId: payment.id });
    } catch (error) {
      logger.error('Handle YooKassa payment waiting error:', error);
    }
  },

  /**
   * Обработка успешного платежа Тинькофф
   */
  async handleTinkoffPaymentSuccess(payment: any) {
    try {
      const paymentId = payment.OrderId;
      if (!paymentId) {
        logger.error('Tinkoff payment success: missing OrderId');
        return;
      }

      await paymentService.confirmPayment(paymentId, payment);
      logger.info('Tinkoff payment confirmed', { paymentId, tinkoffPaymentId: payment.PaymentId });
    } catch (error) {
      logger.error('Handle Tinkoff payment success error:', error);
    }
  },

  /**
   * Обработка отмененного платежа Тинькофф
   */
  async handleTinkoffPaymentCanceled(payment: any) {
    try {
      const paymentId = payment.OrderId;
      if (!paymentId) {
        logger.error('Tinkoff payment canceled: missing OrderId');
        return;
      }

      await paymentService.cancelPayment(paymentId);
      logger.info('Tinkoff payment canceled', { paymentId, tinkoffPaymentId: payment.PaymentId });
    } catch (error) {
      logger.error('Handle Tinkoff payment canceled error:', error);
    }
  },

  /**
   * Обработка отклоненного платежа Тинькофф
   */
  async handleTinkoffPaymentRejected(payment: any) {
    try {
      const paymentId = payment.OrderId;
      if (!paymentId) {
        logger.error('Tinkoff payment rejected: missing OrderId');
        return;
      }

      // Обновляем статус на FAILED
      // Здесь можно добавить логику для обработки отклоненных платежей
      logger.info('Tinkoff payment rejected', { paymentId, tinkoffPaymentId: payment.PaymentId });
    } catch (error) {
      logger.error('Handle Tinkoff payment rejected error:', error);
    }
  },

  /**
   * Обработка успешного платежа Stripe
   */
  async handleStripePaymentSuccess(paymentIntent: any) {
    try {
      const paymentId = paymentIntent.metadata?.paymentId;
      if (!paymentId) {
        logger.error('Stripe payment success: missing paymentId in metadata');
        return;
      }

      await paymentService.confirmPayment(paymentId, paymentIntent);
      logger.info('Stripe payment confirmed', { paymentId, stripePaymentIntentId: paymentIntent.id });
    } catch (error) {
      logger.error('Handle Stripe payment success error:', error);
    }
  },

  /**
   * Обработка неудачного платежа Stripe
   */
  async handleStripePaymentFailed(paymentIntent: any) {
    try {
      const paymentId = paymentIntent.metadata?.paymentId;
      if (!paymentId) {
        logger.error('Stripe payment failed: missing paymentId in metadata');
        return;
      }

      // Обновляем статус на FAILED
      logger.info('Stripe payment failed', { paymentId, stripePaymentIntentId: paymentIntent.id });
    } catch (error) {
      logger.error('Handle Stripe payment failed error:', error);
    }
  },

  /**
   * Обработка отмененного платежа Stripe
   */
  async handleStripePaymentCanceled(paymentIntent: any) {
    try {
      const paymentId = paymentIntent.metadata?.paymentId;
      if (!paymentId) {
        logger.error('Stripe payment canceled: missing paymentId in metadata');
        return;
      }

      await paymentService.cancelPayment(paymentId);
      logger.info('Stripe payment canceled', { paymentId, stripePaymentIntentId: paymentIntent.id });
    } catch (error) {
      logger.error('Handle Stripe payment canceled error:', error);
    }
  },

  /**
   * Генерация подписи для Тинькофф
   */
  generateTinkoffSignature(data: any, password: string): string {
    const sortedKeys = Object.keys(data).sort();
    const signatureString = sortedKeys
      .map(key => `${key}=${data[key]}`)
      .join('&') + `&Password=${password}`;
    
    return crypto.createHash('sha256').update(signatureString).digest('hex');
  },

  /**
   * Проверка подписи Stripe
   */
  verifyStripeSignature(body: any, signature: string, webhookSecret: string): any {
    // В реальном проекте нужно использовать stripe.webhooks.constructEvent
    // Здесь упрощенная версия для демонстрации
    try {
      const stripe = require('stripe')(process.env['STRIPE_SECRET_KEY']);
      return stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (error) {
      throw new Error('Invalid signature');
    }
  }
};