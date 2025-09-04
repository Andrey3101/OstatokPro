import { Request, Response, NextFunction } from 'express';
import { logApiRequest } from '../utils/logger';

// Middleware для логирования HTTP запросов
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  
  // Логирование начала запроса
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url} - Started`);
  
  // Перехват завершения ответа
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    
    // Логирование завершения запроса
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url} - ${statusCode} - ${duration}ms`);
    
    // Детальное логирование для API
    if (req.url.startsWith('/api/')) {
      logApiRequest(req, res, duration);
    }
  });
  
  next();
}

// Middleware для логирования ошибок запросов
export function errorRequestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  
  res.on('error', (error) => {
    const duration = Date.now() - start;
    console.error(`${new Date().toISOString()} - Error in ${req.method} ${req.url} - ${duration}ms:`, error);
  });
  
  next();
}

// Middleware для логирования медленных запросов
export function slowRequestLogger(threshold: number = 1000) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const start = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - start;
      
      if (duration > threshold) {
        console.warn(`${new Date().toISOString()} - Slow request: ${req.method} ${req.url} - ${duration}ms`);
      }
    });
    
    next();
  };
}

// Middleware для логирования размера запросов
export function requestSizeLogger(req: Request, _res: Response, next: NextFunction): void {
  const contentLength = req.headers['content-length'];
  
  if (contentLength) {
    const sizeInMB = parseInt(contentLength) / (1024 * 1024);
    
    if (sizeInMB > 1) {
      console.log(`${new Date().toISOString()} - Large request: ${req.method} ${req.url} - ${sizeInMB.toFixed(2)}MB`);
    }
  }
  
  next();
}

// Middleware для логирования заголовков запросов
export function requestHeadersLogger(req: Request, _res: Response, next: NextFunction): void {
      if (process.env['NODE_ENV'] === 'development') {
      console.log(`${new Date().toISOString()} - Request headers for ${req.method} ${req.url}:`, {
        'User-Agent': req.headers['user-agent'],
        'Accept': req.headers['accept'],
        'Content-Type': req.headers['content-type'],
        'Authorization': req.headers['authorization'] ? '***' : 'none',
        'X-Requested-With': req.headers['x-requested-with'],
        'Origin': req.headers['origin'],
        'Referer': req.headers['referer']
      });
    }
  
  next();
}

// Middleware для логирования параметров запроса
export function requestParamsLogger(req: Request, _res: Response, next: NextFunction): void {
  if (process.env['NODE_ENV'] === 'development') {
    const hasParams = Object.keys(req.params).length > 0 || Object.keys(req.query).length > 0;
    
    if (hasParams) {
      console.log(`${new Date().toISOString()} - Request params for ${req.method} ${req.url}:`, {
        params: req.params,
        query: req.query
      });
    }
  }
  
  next();
}

// Middleware для логирования тела запроса (только для разработки)
export function requestBodyLogger(req: Request, _res: Response, next: NextFunction): void {
  if (process.env['NODE_ENV'] === 'development' && req.body && Object.keys(req.body).length > 0) {
    // Не логируем чувствительные данные
    const sanitizedBody = { ...req.body };
    
    if (sanitizedBody.password) {
      sanitizedBody.password = '***';
    }
    
    if (sanitizedBody.token) {
      sanitizedBody.token = '***';
    }
    
    if (sanitizedBody.apiKey) {
      sanitizedBody.apiKey = '***';
    }
    
    console.log(`${new Date().toISOString()} - Request body for ${req.method} ${req.url}:`, sanitizedBody);
  }
  
  next();
}

// Комбинированный middleware для логирования
export function comprehensiveRequestLogger(): (req: Request, res: Response, next: NextFunction) => void {
  return (req: Request, res: Response, next: NextFunction) => {
    requestLogger(req, res, next);
    errorRequestLogger(req, res, next);
    slowRequestLogger(1000)(req, res, next);
    requestSizeLogger(req, res, next);
    requestHeadersLogger(req, res, next);
    requestParamsLogger(req, res, next);
    requestBodyLogger(req, res, next);
  };
} 