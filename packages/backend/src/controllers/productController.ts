import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';
import { getPaginationParams, createPaginatedResult } from '../utils/pagination';
import { productSchemas } from '../utils/validationSchemas';
import { AppError, ErrorFactory } from '../utils/errorTypes';
import { cache, CACHE_TTL } from '../utils/cache';

const prisma = new PrismaClient();

export const productController = {
  getAllProducts: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      // Получаем параметры пагинации
      const { page, limit, offset, sortBy, sortOrder } = getPaginationParams(req);

      // Генерируем ключ кеша
      const searchQuery = req.query['search'] as string || '';
      const cacheKey = `products:${req.user.companyId}:${page}:${limit}:${sortBy}:${sortOrder}:${searchQuery}`;

      // Пытаемся получить данные из кеша
      const cachedResult = await cache.get(cacheKey);
      if (cachedResult) {
        logger.debug('Products cache hit', { 
          companyId: req.user.companyId, 
          page, 
          limit,
          cacheKey 
        });
        
        return res.status(200).json({
          success: true,
          data: cachedResult,
          fromCache: true
        });
      }

      // Строим условие для поиска
      const where: any = {
        user: {
          companyId: req.user.companyId
        }
      };

      // Добавляем поиск если есть
      if (req.query['search']) {
        where.OR = [
          { name: { contains: req.query['search'] as string, mode: 'insensitive' } },
          { sku: { contains: req.query['search'] as string, mode: 'insensitive' } },
          { barcode: { contains: req.query['search'] as string, mode: 'insensitive' } }
        ];
      }

      // Строим параметры сортировки
      const orderBy = sortBy ? { [sortBy]: sortOrder } : { createdAt: 'desc' };

      // Получаем общее количество товаров
      const total = await (prisma.product as any).count({ where });

      // Получаем товары с пагинацией
      const products = await (prisma.product as any).findMany({
        where,
        include: {
          inventory: true,
          user: {
            select: {
              id: true,
              name: true,
              companyId: true
            }
          }
        },
        orderBy,
        skip: offset,
        take: limit
      });

      const formattedProducts = products.map((product: any) => ({
        id: product.id,
        sku: product.sku,
        name: product.name,
        barcode: product.barcode,
        description: product.description,
        costPrice: product.costPrice,
        sellingPrice: product.sellingPrice,
        inventory: product.inventory ? {
          quantity: product.inventory.quantity,
          availableQuantity: product.inventory.availableQuantity,
          reservedQuantity: product.inventory.reservedQuantity,
          lastUpdated: product.inventory.lastUpdated
        } : null,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      }));

      // Создаем результат с пагинацией
      const result = createPaginatedResult(formattedProducts, total, page, limit);

      // Сохраняем в кеш
      await cache.set(cacheKey, result, { ttl: CACHE_TTL.PRODUCTS_LIST });

      logger.info(`Retrieved ${products.length} products for company ${req.user.companyId}`, {
        page,
        limit,
        total,
        cacheKey
      });

      return res.status(200).json({
        success: true,
        data: result,
        fromCache: false
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      logger.error('Get all products error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  getProductById: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { id } = req.params;

      // Генерируем ключ кеша
      const cacheKey = `product_detail:${id}:${req.user.companyId}`;

      // Пытаемся получить данные из кеша
      const cachedProduct = await cache.get(cacheKey);
      if (cachedProduct) {
        logger.debug('Product detail cache hit', { 
          productId: id, 
          companyId: req.user.companyId,
          cacheKey 
        });
        
        return res.status(200).json({
          success: true,
          data: { product: cachedProduct },
          fromCache: true
        });
      }

      // Получаем товар только если он принадлежит компании пользователя
      const product = await (prisma.product as any).findFirst({
        where: {
          id,
          user: {
            companyId: req.user.companyId
          }
        },
        include: {
          inventory: true,
          user: {
            select: {
              id: true,
              name: true,
              companyId: true
            }
          }
        }
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          error: { message: 'Product not found' }
        });
      }

      const formattedProduct = {
        id: product.id,
        sku: product.sku,
        name: product.name,
        barcode: product.barcode,
        description: (product as any).description,
        costPrice: (product as any).costPrice,
        inventory: (product as any).inventory ? {
          quantity: (product as any).inventory.quantity,
          availableQuantity: (product as any).inventory.availableQuantity,
          reservedQuantity: (product as any).inventory.reservedQuantity,
          lastUpdated: (product as any).inventory.lastUpdated
        } : null,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      };

      // Сохраняем в кеш
      await cache.set(cacheKey, formattedProduct, { ttl: CACHE_TTL.PRODUCT_DETAIL });

      logger.info(`Retrieved product ${id} for company ${req.user.companyId}`, {
        productId: id,
        companyId: req.user.companyId,
        cacheKey
      });

      return res.status(200).json({
        success: true,
        data: { product: formattedProduct },
        fromCache: false
      });
    } catch (error) {
      logger.error('Get product by id error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  createProduct: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      // Валидируем входные данные
      const validatedData = productSchemas.create.parse(req.body);
      const { sku, name, barcode, description, costPrice, sellingPrice } = validatedData;

      // Проверяем, не существует ли уже товар с таким SKU или штрих-кодом
      const existingProduct = await (prisma.product as any).findFirst({
        where: {
          OR: [
            { sku },
            { barcode }
          ],
          user: {
            companyId: req.user.companyId
          }
        }
      });

      if (existingProduct) {
        throw ErrorFactory.conflictError('Product with this SKU or barcode already exists', {
          sku,
          barcode,
          existingProductId: existingProduct.id
        });
      }

      // Создаем товар
      const product = await (prisma.product as any).create({
        data: {
          sku,
          name,
          barcode,
          description: description || '',
          costPrice: costPrice || 0,
          sellingPrice: sellingPrice || 0,
          userId: req.user.userId
        },
        include: {
          inventory: true,
          user: {
            select: {
              id: true,
              name: true,
              companyId: true
            }
          }
        }
      });

      const formattedProduct = {
        id: product.id,
        sku: product.sku,
        name: product.name,
        barcode: product.barcode,
        description: (product as any).description,
        costPrice: (product as any).costPrice,
        inventory: (product as any).inventory ? {
          quantity: (product as any).inventory.quantity,
          availableQuantity: (product as any).inventory.availableQuantity,
          reservedQuantity: (product as any).inventory.reservedQuantity,
          lastUpdated: (product as any).inventory.lastUpdated
        } : null,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      };

      // Инвалидируем кеш продуктов для этой компании
      await cache.invalidateProductCache(product.id, req.user.companyId);

      logger.info(`Product created: ${product.id}`, {
        userId: req.user.userId,
        companyId: req.user.companyId,
        sku,
        name
      });

      return res.status(201).json({
        success: true,
        data: { product: formattedProduct }
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 
                         error.type === 'CONFLICT_ERROR' ? 409 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      if (error instanceof Error && error.name === 'ZodError') {
        const zodError = error as any;
        return res.status(400).json({
          success: false,
          error: {
            type: 'VALIDATION_ERROR',
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: zodError.errors
          }
        });
      }

      logger.error('Create product error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  updateProduct: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { id } = req.params;
      const { sku, name, barcode, description, costPrice } = req.body;

      // Проверяем, существует ли товар и принадлежит ли он компании пользователя
      const existingProduct = await (prisma.product as any).findFirst({
        where: {
          id,
          user: {
            companyId: req.user.companyId
          }
        }
      });

      if (!existingProduct) {
        return res.status(404).json({
          success: false,
          error: { message: 'Product not found' }
        });
      }

      // Проверяем, не существует ли уже товар с таким SKU или штрих-кодом (кроме текущего)
      if (sku || barcode) {
        const duplicateProduct = await (prisma.product as any).findFirst({
          where: {
            OR: [
              ...(sku ? [{ sku }] : []),
              ...(barcode ? [{ barcode }] : [])
            ],
            NOT: { id },
            user: {
              companyId: req.user.companyId
            }
          }
        });

        if (duplicateProduct) {
          return res.status(409).json({
            success: false,
            error: { message: 'Product with this SKU or barcode already exists' }
          });
        }
      }

      // Обновляем товар
      const product = await (prisma.product as any).update({
        where: { id },
        data: {
          ...(sku && { sku }),
          ...(name && { name }),
          ...(barcode && { barcode }),
          ...(description !== undefined && { description }),
          ...(costPrice !== undefined && { costPrice })
        },
        include: {
          inventory: true,
          user: {
            select: {
              id: true,
              name: true,
              companyId: true
            }
          }
        }
      });

      const formattedProduct = {
        id: product.id,
        sku: product.sku,
        name: product.name,
        barcode: product.barcode,
        description: (product as any).description,
        costPrice: (product as any).costPrice,
        inventory: (product as any).inventory ? {
          quantity: (product as any).inventory.quantity,
          availableQuantity: (product as any).inventory.availableQuantity,
          reservedQuantity: (product as any).inventory.reservedQuantity,
          lastUpdated: (product as any).inventory.lastUpdated
        } : null,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      };

      // Инвалидируем кеш продуктов для этой компании
      await cache.invalidateProductCache(product.id, req.user.companyId);

      logger.info(`Product updated: ${product.id}`, {
        userId: req.user.userId,
        companyId: req.user.companyId,
        productId: id
      });

      return res.status(200).json({
        success: true,
        data: { product: formattedProduct }
      });
    } catch (error) {
      logger.error('Update product error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  deleteProduct: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { id } = req.params;

      // Проверяем, существует ли товар и принадлежит ли он компании пользователя
      const existingProduct = await (prisma.product as any).findFirst({
        where: {
          id,
          user: {
            companyId: req.user.companyId
          }
        }
      });

      if (!existingProduct) {
        return res.status(404).json({
          success: false,
          error: { message: 'Product not found' }
        });
      }

      // Удаляем товар (каскадное удаление также удалит связанные записи инвентаря)
      await prisma.product.delete({
        where: { id }
      });

      // Инвалидируем кеш продуктов для этой компании
      const companyId = req.user.companyId!;
      await cache.invalidateProductCache(id as string, companyId);

      logger.info(`Product deleted: ${id}`, {
        userId: req.user.userId,
        companyId: req.user.companyId,
        productId: id
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Product deleted successfully' }
      });
    } catch (error) {
      logger.error('Delete product error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  searchProducts: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { q, page = 1, limit = 10 } = req.query;
      const searchQuery = q as string;

      if (!searchQuery) {
        return res.status(400).json({
          success: false,
          error: { message: 'Search query is required' }
        });
      }

      const skip = (Number(page) - 1) * Number(limit);

      // Поиск товаров по названию, SKU или штрих-коду только в рамках компании пользователя
      const products = await (prisma.product as any).findMany({
        where: {
          user: {
            companyId: req.user.companyId
          },
          OR: [
            { name: { contains: searchQuery, mode: 'insensitive' } },
            { sku: { contains: searchQuery, mode: 'insensitive' } },
            { barcode: { contains: searchQuery, mode: 'insensitive' } }
          ]
        },
        include: {
          inventory: true,
          user: {
            select: {
              id: true,
              name: true,
              companyId: true
            }
          }
        },
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' }
      });

      const total = await (prisma.product as any).count({
        where: {
          user: {
            companyId: req.user.companyId
          },
          OR: [
            { name: { contains: searchQuery, mode: 'insensitive' } },
            { sku: { contains: searchQuery, mode: 'insensitive' } },
            { barcode: { contains: searchQuery, mode: 'insensitive' } }
          ]
        }
      });

      const formattedProducts = products.map((product: any) => ({
        id: product.id,
        sku: product.sku,
        name: product.name,
        barcode: product.barcode,
        description: (product as any).description,
        costPrice: (product as any).costPrice,
        inventory: (product as any).inventory ? {
          quantity: (product as any).inventory.quantity,
          availableQuantity: (product as any).inventory.availableQuantity,
          reservedQuantity: (product as any).inventory.reservedQuantity,
          lastUpdated: (product as any).inventory.lastUpdated
        } : null,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      }));

      return res.status(200).json({
        success: true,
        data: {
          products: formattedProducts,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            totalPages: Math.ceil(total / Number(limit))
          }
        }
      });
    } catch (error) {
      logger.error('Search products error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }
}; 