import { Request, Response, NextFunction } from 'express';
import { prisma } from '../database/connection';
import { PLANS, PlanId, TRIAL_DAYS } from './plans';

export interface AccessInfo {
  plan: PlanId | 'TRIAL' | 'EXPIRED';
  active: boolean;
  expiresAt: Date | null;
  limits: { products: number | null; integrations: number | null };
}

/** Доступ пользователя: оплаченный тариф → пробный период → истёк. */
export async function getAccess(userId: string): Promise<AccessInfo> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { subscription: true, subscriptionExpiresAt: true, createdAt: true } });
  if (!user) return { plan: 'EXPIRED', active: false, expiresAt: null, limits: { products: 0, integrations: 0 } };
  const now = new Date();
  if (user.subscription !== 'FREE' && user.subscriptionExpiresAt && user.subscriptionExpiresAt > now) {
    const plan = PLANS[user.subscription as PlanId];
    return { plan: plan.id, active: true, expiresAt: user.subscriptionExpiresAt, limits: { products: plan.limits.products, integrations: plan.limits.integrations } };
  }
  const trialEnds = new Date(user.createdAt.getTime() + TRIAL_DAYS * 864e5);
  if (trialEnds > now) {
    return { plan: 'TRIAL', active: true, expiresAt: trialEnds, limits: { products: PLANS.PRO.limits.products, integrations: PLANS.PRO.limits.integrations } };
  }
  return { plan: 'EXPIRED', active: false, expiresAt: user.subscriptionExpiresAt ?? trialEnds, limits: { products: 50, integrations: 1 } };
}

/** Операции, изменяющие данные (синхронизация, сканирование), доступны при активном тарифе или триале. */
export async function requireActivePlan(req: Request, res: Response, next: NextFunction) {
  const access = await getAccess(req.user!.userId);
  if (!access.active) {
    return res.status(402).json({
      success: false,
      error: { message: 'Пробный период или подписка закончились. Продлите тариф.', code: 'SUBSCRIPTION_REQUIRED', data: { upgradeUrl: '/upgrade' } },
    });
  }
  return next();
}
