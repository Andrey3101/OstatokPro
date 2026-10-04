import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../database/connection';
import { config } from '../config';
import { logger } from '../utils/logger';
import { notify } from '../services/notificationService';
import { PLANS, PlanId } from './plans';
import { getAccess } from './access';
import { createPayment, getPayment, isYookassaIp, newIdempotenceKey } from './yookassa';

const DAY = 864e5;

/** Активация оплаченной подписки (идемпотентно — повторное уведомление ничего не меняет). */
async function activate(paymentId: string, externalStatus: string): Promise<void> {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { subscription: true } });
  if (!payment || payment.status === 'COMPLETED') return;

  if (externalStatus === 'canceled') {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: 'CANCELLED' } });
    return;
  }
  if (externalStatus !== 'succeeded' || !payment.subscription) return;

  const sub = payment.subscription;
  const user = await prisma.user.findUnique({ where: { id: payment.userId }, select: { subscriptionExpiresAt: true } });
  // продление считается от текущей даты окончания, если она в будущем
  const start = user?.subscriptionExpiresAt && user.subscriptionExpiresAt > new Date() ? user.subscriptionExpiresAt : new Date();
  const end = new Date(start.getTime() + (sub.billingCycle === 'yearly' ? 365 : 30) * DAY);

  await prisma.$transaction([
    prisma.payment.update({ where: { id: payment.id }, data: { status: 'COMPLETED', paidAt: new Date() } }),
    prisma.subscription.update({ where: { id: sub.id }, data: { status: 'ACTIVE', startDate: start, endDate: end, nextBillingDate: end } }),
    prisma.user.update({ where: { id: payment.userId }, data: { subscription: sub.planId as PlanId, subscriptionExpiresAt: end } }),
  ]);
  await notify(payment.userId, { title: 'Оплата получена', message: `Тариф «${sub.planName}» активен до ${end.toLocaleDateString('ru-RU')}` });
  logger.info('Подписка активирована', { userId: payment.userId, plan: sub.planId, until: end });
}

export const billingController = {
  plans(_req: Request, res: Response) {
    return res.json({ success: true, data: Object.values(PLANS) });
  },

  async current(req: Request, res: Response) {
    return res.json({ success: true, data: await getAccess(req.user!.userId) });
  },

  /** Создание платежа и ссылки на оплату ЮKassa. */
  async checkout(req: Request, res: Response) {
    const parsed = z.object({ planId: z.enum(['BASIC', 'PRO', 'ENTERPRISE']), billingCycle: z.enum(['monthly', 'yearly']).default('monthly') }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ success: false, error: { message: 'Некорректный тариф' } });
    const plan = PLANS[parsed.data.planId];
    const yearly = parsed.data.billingCycle === 'yearly';
    const amount = yearly ? plan.priceYearly : plan.priceMonthly;
    const userId = req.user!.userId;

    const { subscription, payment } = await prisma.$transaction(async (tx) => {
      const subscription = await tx.subscription.create({
        data: {
          userId,
          planId: plan.id,
          planName: plan.name,
          amount,
          billingCycle: parsed.data.billingCycle,
          features: plan.features,
          maxProducts: plan.limits.products,
          maxUsers: plan.limits.users,
        },
      });
      const payment = await tx.payment.create({
        data: { userId, subscriptionId: subscription.id, amount, paymentMethod: 'YOOKASSA', description: `OstatokPro — ${plan.name} (${yearly ? 'год' : 'месяц'})` },
      });
      return { subscription, payment };
    });

    const yoo = await createPayment({
      amountRub: amount,
      description: payment.description ?? plan.name,
      returnUrl: `${config.appUrl}/payments?paymentId=${payment.id}`,
      metadata: { paymentId: payment.id, userId, subscriptionId: subscription.id },
      idempotenceKey: newIdempotenceKey(),
      receiptEmail: req.user!.email,
    });
    await prisma.payment.update({ where: { id: payment.id }, data: { externalId: yoo.id, status: 'PROCESSING' } });
    return res.status(201).json({ success: true, data: { paymentId: payment.id, confirmationUrl: yoo.confirmation?.confirmation_url } });
  },

  /** Статус платежа (с проверкой у ЮKassa — на случай, если уведомление не дошло). */
  async status(req: Request, res: Response) {
    const payment = await prisma.payment.findFirst({ where: { id: String(req.params['id']), userId: req.user!.userId } });
    if (!payment) return res.status(404).json({ success: false, error: { message: 'Платёж не найден' } });
    if (payment.externalId && (payment.status === 'PENDING' || payment.status === 'PROCESSING')) {
      const yoo = await getPayment(payment.externalId);
      await activate(payment.id, yoo.status);
    }
    const fresh = await prisma.payment.findUnique({ where: { id: payment.id } });
    return res.json({ success: true, data: fresh });
  },

  async history(req: Request, res: Response) {
    const payments = await prisma.payment.findMany({ where: { userId: req.user!.userId }, orderBy: { createdAt: 'desc' }, take: 100 });
    return res.json({ success: true, data: payments });
  },

  /**
   * HTTP-уведомление ЮKassa. Телу уведомления не доверяем: проверяем IP отправителя
   * и запрашиваем актуальный статус платежа через API.
   */
  async yookassaWebhook(req: Request, res: Response) {
    if (config.yookassa.checkIp && !isYookassaIp(req.ip)) {
      logger.warn('Уведомление ЮKassa с недоверенного IP', { ip: req.ip });
      return res.status(403).end();
    }
    const id = req.body?.object?.id;
    if (typeof id !== 'string') return res.status(400).end();
    try {
      const yoo = await getPayment(id);
      const paymentId = yoo.metadata?.['paymentId'];
      if (paymentId) await activate(paymentId, yoo.status);
      return res.status(200).end();
    } catch (error) {
      logger.error('Ошибка обработки уведомления ЮKassa', { error: (error as Error).message });
      return res.status(500).end(); // ЮKassa повторит уведомление
    }
  },
};
