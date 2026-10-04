import { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * Обёртка для async-обработчиков Express 4: отклонённый промис уходит в errorMiddleware,
 * а не теряется (в Express 5 это поведение встроено).
 */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => unknown): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
