import { Request } from 'express';

// Интерфейс для параметров пагинации
export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

// Интерфейс для результата пагинации
export interface PaginationResult<T> {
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

// Интерфейс для опций пагинации
export interface PaginationOptions {
  defaultLimit?: number;
  maxLimit?: number;
  minLimit?: number;
}

// Функция для извлечения параметров пагинации из запроса
export function extractPaginationParams(req: Request, options: PaginationOptions = {}): PaginationParams {
  const {
    defaultLimit = 10,
    maxLimit = 100,
    minLimit = 1
  } = options;

  // Получаем параметры из query
  const page = Math.max(1, parseInt(req.query['page'] as string) || 1);
  let limit = parseInt(req.query['limit'] as string) || defaultLimit;
  
  // Ограничиваем лимит
  limit = Math.max(minLimit, Math.min(maxLimit, limit));
  
  // Вычисляем offset
  const offset = (page - 1) * limit;

  return {
    page,
    limit,
    offset
  };
}

// Функция для создания результата пагинации
export function createPaginationResult<T>(
  data: T[],
  total: number,
  paginationParams: PaginationParams
): PaginationResult<T> {
  const { page, limit } = paginationParams;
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

// Функция для создания Prisma параметров пагинации
export function createPrismaPaginationParams(paginationParams: PaginationParams) {
  return {
    skip: paginationParams.offset,
    take: paginationParams.limit
  };
}

// Функция для создания URL с параметрами пагинации
export function createPaginationUrl(baseUrl: string, page: number, limit: number, additionalParams: Record<string, string> = {}): string {
  const url = new URL(baseUrl);
  url.searchParams.set('page', page.toString());
  url.searchParams.set('limit', limit.toString());
  
  // Добавляем дополнительные параметры
  Object.entries(additionalParams).forEach(([key, value]) => {
    if (value) {
      url.searchParams.set(key, value);
    }
  });
  
  return url.toString();
}

// Функция для создания ссылок пагинации
export function createPaginationLinks(
  baseUrl: string,
  pagination: PaginationResult<any>['pagination'],
  additionalParams: Record<string, string> = {}
) {
  const { page, limit, totalPages } = pagination;
  
  const links = {
    first: createPaginationUrl(baseUrl, 1, limit, additionalParams),
    last: createPaginationUrl(baseUrl, totalPages, limit, additionalParams),
    next: pagination.hasNext ? createPaginationUrl(baseUrl, page + 1, limit, additionalParams) : null,
    prev: pagination.hasPrev ? createPaginationUrl(baseUrl, page - 1, limit, additionalParams) : null,
    self: createPaginationUrl(baseUrl, page, limit, additionalParams)
  };

  return links;
}

// Функция для валидации параметров пагинации
export function validatePaginationParams(params: PaginationParams, options: PaginationOptions = {}): boolean {
  const {
    maxLimit = 100,
    minLimit = 1
  } = options;

  return (
    params.page > 0 &&
    params.limit >= minLimit &&
    params.limit <= maxLimit &&
    params.offset >= 0
  );
}

// Функция для создания middleware валидации пагинации
export function paginationValidationMiddleware(options: PaginationOptions = {}) {
  return (req: Request, res: any, next: any) => {
    try {
      const params = extractPaginationParams(req, options);
      
      if (!validatePaginationParams(params, options)) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Некорректные параметры пагинации',
            code: 'INVALID_PAGINATION_PARAMS',
            details: {
              page: params.page,
              limit: params.limit,
              maxLimit: options.maxLimit || 100,
              minLimit: options.minLimit || 1
            }
          }
        });
      }
      
      // Добавляем параметры в request для использования в контроллерах
      (req as any).paginationParams = params;
      next();
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Ошибка валидации параметров пагинации',
          code: 'PAGINATION_VALIDATION_ERROR'
        }
      });
    }
  };
}

// Функция для создания стандартного ответа с пагинацией
export function createPaginatedResponse<T>(
  data: T[],
  total: number,
  req: Request,
  options: PaginationOptions = {}
) {
  const paginationParams = extractPaginationParams(req, options);
  const result = createPaginationResult(data, total, paginationParams);
  const links = createPaginationLinks(req.originalUrl, result.pagination);
  
  return {
    success: true,
    data: result.data,
    pagination: result.pagination,
    links,
    meta: {
      timestamp: new Date().toISOString(),
      totalItems: total,
      itemsPerPage: paginationParams.limit,
      currentPage: paginationParams.page
    }
  };
}

// Функция для создания Prisma запроса с пагинацией
export function createPrismaQueryWithPagination(
  req: Request,
  options: PaginationOptions = {}
) {
  const paginationParams = extractPaginationParams(req, options);
  
  return {
    ...createPrismaPaginationParams(paginationParams),
    orderBy: {
      createdAt: 'desc' as const
    }
  };
}

// Экспорт всех функций
export const paginationUtils = {
  extractPaginationParams,
  createPaginationResult,
  createPrismaPaginationParams,
  createPaginationUrl,
  createPaginationLinks,
  validatePaginationParams,
  paginationValidationMiddleware,
  createPaginatedResponse,
  createPrismaQueryWithPagination
}; 