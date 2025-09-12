import { PrismaClient } from '@prisma/client';
import { logger } from './logger';
import { cache, CACHE_TTL } from './cache';

const prisma = new PrismaClient();

// Оптимизированные запросы для пользователей
export class UserQueries {
  // Получение профиля пользователя с кэшированием
  static async getUserProfile(userId: string) {
    const cacheKey = `user_profile:${userId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          status: true,
          companyId: true,
          createdAt: true,
          updatedAt: true,
          company: {
            select: {
              id: true,
              name: true,
              status: true
            }
          }
        }
      });

      return user;
    }, { ttl: CACHE_TTL.USER_PROFILE });
  }

  // Получение интеграций пользователя с кэшированием
  static async getUserIntegrations(userId: string) {
    const cacheKey = `user_integrations:${userId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      const integrations = await prisma.marketplaceIntegration.findMany({
        where: { userId },
        select: {
          id: true,
          type: true,
          name: true,
          status: true,
          apiKey: true,
          apiSecret: true,
          createdAt: true,
          updatedAt: true
        }
      });

      return integrations;
    }, { ttl: CACHE_TTL.MARKETPLACE_INTEGRATIONS });
  }
}

// Оптимизированные запросы для товаров
export class ProductQueries {
  // Получение товаров с пагинацией и оптимизацией
  static async getProductsPaginated(params: {
    userId: string;
    companyId: string;
    page: number;
    limit: number;
    sortBy?: string;
    sortOrder: 'asc' | 'desc';
    search?: string;
  }) {
    const { companyId, page, limit, sortBy, sortOrder, search } = params;
    const offset = (page - 1) * limit;

    // Строим условие поиска
    const where: any = {
      user: { companyId }
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Строим параметры сортировки
    const orderBy = sortBy ? { [sortBy]: sortOrder } as any : { createdAt: 'desc' as const };

    // Выполняем запросы параллельно
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          inventory: {
            select: {
              quantity: true,
              availableQuantity: true,
              reservedQuantity: true,
              lastUpdated: true
            }
          }
        },
        orderBy,
        skip: offset,
        take: limit
      }),
      prisma.product.count({ where })
    ]);

    return { products, total };
  }

  // Получение товара по ID с оптимизацией
  static async getProductById(productId: string, userId: string) {
    return prisma.product.findFirst({
      where: {
        id: productId,
        userId
      },
      include: {
        inventory: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            companyId: true
          }
        }
      }
    });
  }

  // Поиск товара по штрих-коду с оптимизацией
  static async findProductByBarcode(barcode: string, userId: string) {
    return prisma.product.findFirst({
      where: { userId, barcode },
      select: {
        id: true,
        sku: true,
        name: true,
        barcode: true,
        description: true,
        costPrice: true,
        sellingPrice: true,
        status: true,
        inventory: {
          select: {
            quantity: true,
            availableQuantity: true,
            reservedQuantity: true
          }
        }
      }
    });
  }
}

// Оптимизированные запросы для инвентаря
export class InventoryQueries {
  // Обновление остатков с оптимизацией
  static async updateInventory(productId: string, quantity: number, userId: string) {
    return prisma.inventory.upsert({
      where: { productId },
      update: {
        quantity: { increment: quantity },
        availableQuantity: { increment: quantity },
        lastUpdated: new Date()
      },
      create: {
        productId,
        userId,
        quantity,
        availableQuantity: quantity,
        reservedQuantity: 0,
        lastUpdated: new Date()
      }
    });
  }

  // Получение статистики инвентаря
  static async getInventoryStats(companyId: string) {
    const cacheKey = `inventory_stats:${companyId}`;
    
    return await cache.getOrSet(cacheKey, async () => {
      const stats = await prisma.inventory.aggregate({
        where: {
          user: { companyId }
        },
        _sum: {
          quantity: true,
          availableQuantity: true,
          reservedQuantity: true
        },
        _count: {
          productId: true
        }
      });

      const result = {
        totalProducts: stats._count.productId,
        totalQuantity: stats._sum.quantity || 0,
        availableQuantity: stats._sum.availableQuantity || 0,
        reservedQuantity: stats._sum.reservedQuantity || 0
      };

      return result;
    }, { ttl: CACHE_TTL.INVENTORY_STATS });
  }
}

// Оптимизированные запросы для заказов
export class OrderQueries {
  // Получение заказов с пагинацией
  static async getOrdersPaginated(params: {
    companyId: string;
    page: number;
    limit: number;
    status?: string;
    sortBy?: string;
    sortOrder: 'asc' | 'desc';
  }) {
    const { companyId, page, limit, status, sortBy, sortOrder } = params;
    const offset = (page - 1) * limit;

    const where: any = {
      user: { companyId }
    };

    if (status) {
      where.status = status;
    }

    const orderBy = sortBy ? { [sortBy]: sortOrder } as any : { createdAt: 'desc' as const };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          }
        },
        orderBy,
        skip: offset,
        take: limit
      }),
      prisma.order.count({ where })
    ]);

    return { orders, total };
  }
}

// Функция для логирования медленных запросов
export function logSlowQuery(queryName: string, duration: number, threshold: number = 1000): void {
  if (duration > threshold) {
    logger.warn('Slow query detected', {
      query: queryName,
      duration: `${duration}ms`,
      threshold: `${threshold}ms`
    });
  }
}

