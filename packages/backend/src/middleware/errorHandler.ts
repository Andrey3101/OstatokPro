import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { config } from '../config';

export interface ApiError extends Error {
  statusCode?: number;
  code?: string;
  details?: any;
}

export const errorHandler = {
  // Обработка ошибок валидации
  validationError: (error: any) => {
    return {
      statusCode: 400,
      success: false,
      error: {
        message: 'Validation error',
        code: 'VALIDATION_ERROR',
        details: error.details || error.message
      }
    };
  },

  // Обработка ошибок аутентификации
  authenticationError: (message: string = 'Authentication failed') => {
    return {
      statusCode: 401,
      success: false,
      error: {
        message,
        code: 'AUTHENTICATION_ERROR'
      }
    };
  },

  // Обработка ошибок авторизации
  authorizationError: (message: string = 'Insufficient permissions') => {
    return {
      statusCode: 403,
      success: false,
      error: {
        message,
        code: 'AUTHORIZATION_ERROR'
      }
    };
  },

  // Обработка ошибок "не найдено"
  notFoundError: (resource: string = 'Resource') => {
    return {
      statusCode: 404,
      success: false,
      error: {
        message: `${resource} not found`,
        code: 'NOT_FOUND'
      }
    };
  },

  // Обработка конфликтов
  conflictError: (message: string = 'Resource conflict') => {
    return {
      statusCode: 409,
      success: false,
      error: {
        message,
        code: 'CONFLICT'
      }
    };
  },

  // Обработка внутренних ошибок сервера
  internalError: (error?: any) => {
    return {
      statusCode: 500,
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
        details: config.nodeEnv === 'development' ? error?.message : undefined
      }
    };
  }
};

// Middleware для обработки ошибок
export const errorMiddleware = (
  error: ApiError,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  logger.error('Error occurred:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    userId: req.user?.userId
  });

  // Определяем тип ошибки и соответствующий ответ
  let errorResponse;

  if (error.statusCode) {
    // Если ошибка уже имеет статус код
    errorResponse = {
      statusCode: error.statusCode,
      success: false,
      error: {
        message: error.message,
        code: error.code || 'CUSTOM_ERROR',
        details: error.details
      }
    };
  } else if ((error as any).type === 'entity.parse.failed') {
    errorResponse = { statusCode: 400, success: false, error: { message: 'Некорректный JSON', code: 'BAD_JSON' } };
  } else if ((error as any).code === 'P2002') {
    errorResponse = errorHandler.conflictError('Запись с такими данными уже существует');
  } else if ((error as any).code === 'P2025') {
    errorResponse = errorHandler.notFoundError('Запись');
  } else if (error.name === 'ZodError') {
    errorResponse = errorHandler.validationError({ details: (error as any).issues });
  } else if (error.name === 'ValidationError') {
    // Ошибки валидации
    errorResponse = errorHandler.validationError(error);
  } else if (error.name === 'JsonWebTokenError') {
    // Ошибки JWT
    errorResponse = errorHandler.authenticationError('Invalid token');
  } else if (error.name === 'TokenExpiredError') {
    // Истекший токен
    errorResponse = errorHandler.authenticationError('Token expired');
  } else {
    // Внутренняя ошибка сервера
    errorResponse = errorHandler.internalError(error);
  }

  // Отправляем ответ
  res.status(errorResponse.statusCode).json({
    success: errorResponse.success,
    error: errorResponse.error
  });
};

// Middleware для обработки 404 ошибок
export const notFoundMiddleware = (req: Request, res: Response) => {
  const errorResponse = errorHandler.notFoundError('API endpoint');
  
  logger.warn('404 Not Found:', {
    url: req.url,
    method: req.method,
    ip: req.ip
  });

  res.status(errorResponse.statusCode).json({
    success: errorResponse.success,
    error: errorResponse.error
  });
};

// Middleware для обработки необработанных ошибок
export const unhandledErrorMiddleware = (
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  logger.error('Unhandled error:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method
  });

  const errorResponse = errorHandler.internalError(error);

  res.status(errorResponse.statusCode).json({
    success: errorResponse.success,
    error: errorResponse.error
  });
};

export default errorHandler; 