import { Request } from 'express';
import { z } from 'zod';

// Схема валидации пагинации
export const paginationSchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).refine(n => n > 0, 'Page must be greater than 0').optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).refine(n => n > 0 && n <= 100, 'Limit must be between 1 and 100').optional(),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional()
});

// Интерфейс для параметров пагинации
export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
  sortBy?: string;
  sortOrder: 'asc' | 'desc';
}

// Интерфейс для результата пагинации
export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Функция для извлечения параметров пагинации из запроса
export function getPaginationParams(req: Request): PaginationParams {
  const { page = 1, limit = 20, sortBy, sortOrder = 'desc' } = req.query;
  
  const pageNum = parseInt(page as string) || 1;
  const limitNum = Math.min(parseInt(limit as string) || 20, 100);
  const offset = (pageNum - 1) * limitNum;

  return {
    page: pageNum,
    limit: limitNum,
    offset,
    sortBy: sortBy as string,
    sortOrder: sortOrder as 'asc' | 'desc'
  };
}

// Функция для создания результата пагинации
export function createPaginatedResult<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / limit);
  
  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  };
}

// Функция для валидации параметров пагинации
export function validatePaginationParams(query: any): PaginationParams {
  try {
    const validated = paginationSchema.parse(query);
    const page = validated.page || 1;
    const limit = validated.limit || 20;
    const offset = (page - 1) * limit;

    return {
      page,
      limit,
      offset,
      sortBy: validated.sortBy,
      sortOrder: validated.sortOrder || 'desc'
    };
  } catch (error) {
    throw new Error('Invalid pagination parameters');
  }
}

// Функция для создания Prisma orderBy объекта
export function createOrderBy(sortBy?: string, sortOrder: 'asc' | 'desc' = 'desc') {
  if (!sortBy) {
    return { createdAt: 'desc' };
  }

  return {
    [sortBy]: sortOrder
  };
}

// Функция для создания метаданных пагинации для ответа
export function createPaginationMeta(page: number, limit: number, total: number) {
  const totalPages = Math.ceil(total / limit);
  
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
    nextPage: page < totalPages ? page + 1 : null,
    prevPage: page > 1 ? page - 1 : null
  };
}