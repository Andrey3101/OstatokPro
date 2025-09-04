import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { logger } from '../utils/logger';

// Интерфейс для расширенного Request с валидированными данными
export interface ValidatedRequest<T = any> extends Request {
  validatedData: T;
}

// Функция для создания middleware валидации
export function validateRequest<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Валидируем данные в зависимости от метода запроса
      let dataToValidate: any;
      
      if (req.method === 'GET') {
        dataToValidate = req.query;
      } else {
        dataToValidate = req.body;
      }
      
      const validatedData = schema.parse(dataToValidate);
      
      // Добавляем валидированные данные к запросу
      (req as ValidatedRequest<T>).validatedData = validatedData;
      
      logger.debug('Request validation successful', {
        path: req.path,
        method: req.method,
        dataKeys: Object.keys(validatedData as object)
      });
      
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        logger.warn('Request validation failed', {
          path: req.path,
          method: req.method,
          errors: error.errors
        });
        
        res.status(400).json({
          success: false,
          error: {
            message: 'Ошибка валидации данных',
            code: 'VALIDATION_ERROR',
            details: error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message,
              code: err.code
            }))
          }
        });
      } else {
        logger.error('Unexpected validation error:', error);
        res.status(500).json({
          success: false,
          error: {
            message: 'Внутренняя ошибка валидации',
            code: 'VALIDATION_INTERNAL_ERROR'
          }
        });
      }
    }
  };
}

// Функция для валидации параметров URL
export function validateParams<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedParams = schema.parse(req.params);
      (req as ValidatedRequest<T>).validatedData = validatedParams;
      
      logger.debug('Params validation successful', {
        path: req.path,
        params: validatedParams
      });
      
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        logger.warn('Params validation failed', {
          path: req.path,
          errors: error.errors
        });
        
        res.status(400).json({
          success: false,
          error: {
            message: 'Ошибка валидации параметров',
            code: 'PARAMS_VALIDATION_ERROR',
            details: error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message,
              code: err.code
            }))
          }
        });
      } else {
        logger.error('Unexpected params validation error:', error);
        res.status(500).json({
          success: false,
          error: {
            message: 'Внутренняя ошибка валидации параметров',
            code: 'PARAMS_VALIDATION_INTERNAL_ERROR'
          }
        });
      }
    }
  };
}

// Функция для валидации заголовков
export function validateHeaders<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedHeaders = schema.parse(req.headers);
      (req as ValidatedRequest<T>).validatedData = validatedHeaders;
      
      logger.debug('Headers validation successful', {
        path: req.path,
        headers: Object.keys(validatedHeaders as object)
      });
      
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        logger.warn('Headers validation failed', {
          path: req.path,
          errors: error.errors
        });
        
        res.status(400).json({
          success: false,
          error: {
            message: 'Ошибка валидации заголовков',
            code: 'HEADERS_VALIDATION_ERROR',
            details: error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message,
              code: err.code
            }))
          }
        });
      } else {
        logger.error('Unexpected headers validation error:', error);
        res.status(500).json({
          success: false,
          error: {
            message: 'Внутренняя ошибка валидации заголовков',
            code: 'HEADERS_VALIDATION_INTERNAL_ERROR'
          }
        });
      }
    }
  };
}

// Утилита для создания API ответов
export const createApiResponse = <T>(data: T, message?: string) => ({
  success: true,
  data,
  message
});

export const createApiError = (message: string, code: string, details?: any) => ({
  success: false,
  error: {
    message,
    code,
    ...(details && { details })
  }
});

// Утилита для санитизации данных
export function sanitizeData<T>(data: T): T {
  if (typeof data === 'string') {
    return data.trim() as T;
  }
  
  if (typeof data === 'object' && data !== null) {
    const sanitized: any = Array.isArray(data) ? [] : {};
    
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'string') {
        sanitized[key] = value.trim();
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = sanitizeData(value);
      } else {
        sanitized[key] = value;
      }
    }
    
    return sanitized;
  }
  
  return data;
}

// Middleware для санитизации данных
export function sanitizeRequest() {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.body) {
      req.body = sanitizeData(req.body);
    }
    if (req.query) {
      req.query = sanitizeData(req.query);
    }
    next();
  };
} 

export function validateZodSchema(_schema: z.ZodSchema) {
  return (_req: Request, _res: Response, next: NextFunction) => {
    try {
      // TODO: Implement Zod validation
      next();
    } catch (error) {
      return next(error);
    }
  };
} 