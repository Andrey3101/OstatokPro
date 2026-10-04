import { prisma } from '../database/connection';
import { acquireLock, releaseLock } from '../database/redis';
import { config } from '../config';
import { logger } from '../utils/logger';
import { syncAllForUser } from './marketplaceSyncService';
import { notify } from './notificationService';

/**
 * Фоновые задачи. Блокировка в Redis гарантирует, что при нескольких
 * экземплярах API задача выполняется одним из них.
 */
const timers: NodeJS.Timeout[] = [];

async function withLock(name: string, ttlSeconds: number, fn: () => Promise<void>): Promise<void> {
  const locked = await acquireLock(`lock:${name}`, ttlSeconds).catch(() => false);
  if (!locked) return;
  try {
    await fn();
  } catch (error) {
    logger.error(`Задача ${name} завершилась ошибкой`, { error: (error as Error).message });
  } finally {
    await releaseLock(`lock:${name}`).catch(() => undefined);
  }
}

async function syncMarketplaces(): Promise<void> {
  const users = await prisma.marketplaceIntegration.findMany({
    where: { status: { not: 'INACTIVE' } },
    distinct: ['userId'],
    select: { userId: true },
  });
  for (const { userId } of users) await syncAllForUser(userId);
}

/** Напоминания о скором окончании срока API-ключей (WB — 180 дней, Ozon — 3 месяца). */
async function remindKeyExpiry(): Promise<void> {
  const soon = new Date(Date.now() + 7 * 24 * 3600 * 1000);
  const expiring = await prisma.marketplaceIntegration.findMany({
    where: { status: { not: 'INACTIVE' }, apiKeyExpiresAt: { lte: soon } },
    select: { userId: true, name: true, apiKeyExpiresAt: true, id: true },
  });
  for (const i of expiring) {
    await notify(i.userId, {
      title: 'Скоро истекает API-ключ',
      message: `Ключ интеграции «${i.name}» действует до ${i.apiKeyExpiresAt?.toLocaleDateString('ru-RU')}. Выпустите новый в кабинете продавца.`,
      data: { integrationId: i.id },
    });
  }
}

export function startScheduler(): void {
  if (config.nodeEnv === 'test') return;
  const minutes = config.sync.intervalMinutes;
  if (minutes > 0) {
    timers.push(setInterval(() => void withLock('marketplace-sync', minutes * 60, syncMarketplaces), minutes * 60 * 1000));
    logger.info(`⏱️  Синхронизация маркетплейсов каждые ${minutes} мин`);
  }
  timers.push(setInterval(() => void withLock('key-expiry', 3600, remindKeyExpiry), 24 * 3600 * 1000));
}

export function stopScheduler(): void {
  timers.splice(0).forEach(clearInterval);
}
