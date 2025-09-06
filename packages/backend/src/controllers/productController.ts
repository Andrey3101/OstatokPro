import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const productController = {
  getAllProducts: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      // Получаем товары только для компании пользователя
      const products = await (prisma.product as any).findMany({
        where: {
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
        },
        orderBy: { createdAt: 'desc' }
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

      logger.info(`Retrieved ${products.length} products for company ${req.user.companyId}`);

      return res.status(200).json({
        success: true,
        data: { products: formattedProducts }
      });
    } catch (error) {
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

      return res.status(200).json({
        success: true,
        data: { product: formattedProduct }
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
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { sku, name, barcode, description, costPrice } = req.body;

      // Проверяем обязательные поля
      if (!sku || !name || !barcode) {
        return res.status(400).json({
          success: false,
          error: { message: 'SKU, name, and barcode are required' }
        });
      }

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
        return res.status(409).json({
          success: false,
          error: { message: 'Product with this SKU or barcode already exists' }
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

      return res.status(201).json({
        success: true,
        data: { product: formattedProduct }
      });
    } catch (error) {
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