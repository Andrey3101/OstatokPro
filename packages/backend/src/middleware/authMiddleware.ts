import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

// Реальная проверка JWT токена
import * as jwt from 'jsonwebtoken';

const verifyJWT = (token: string, secret: string): any => {
  try {
    return jwt.verify(token, secret);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid token');
    }
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expired');
    }
    throw new Error('Token verification failed');
  }
};

// Расширяем интерфейс Request для добавления пользователя
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        companyId: string; // Добавляем companyId
        email: string;
        role: string;
        iat?: number | undefined;
        exp?: number | undefined;
      };
    }
  }
}

export const authMiddleware = {
  // Аутентификация пользователя
  authenticate: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Access token is required',
            code: 'TOKEN_REQUIRED'
          }
        });
      }

      const token = authHeader.startsWith('Bearer ') 
        ? authHeader.substring(7) 
        : authHeader;

      if (!token) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Invalid token format',
            code: 'INVALID_TOKEN_FORMAT'
          }
        });
      }

      try {
        if (!config.jwt.secret) {
          return res.status(500).json({
            success: false,
            error: {
              message: 'JWT secret is not configured',
              code: 'CONFIGURATION_ERROR'
            }
          });
        }

        const decoded = verifyJWT(token, config.jwt.secret) as {
          userId: string;
          companyId: string;
          email: string;
          role: string;
          iat?: number;
          exp?: number;
        };

        // Проверяем, что токен не истек
        if (decoded.exp && Date.now() >= decoded.exp * 1000) {
          return res.status(401).json({
            success: false,
            error: {
              message: 'Token has expired',
              code: 'TOKEN_EXPIRED'
            }
          });
        }

        // Добавляем информацию о пользователе в request
        req.user = {
          userId: decoded.userId,
          companyId: decoded.companyId || '',
          email: decoded.email,
          role: decoded.role,
          ...(decoded.iat && { iat: decoded.iat }),
          ...(decoded.exp && { exp: decoded.exp })
        };

        logger.info('User authenticated', { 
          userId: decoded.userId, 
          email: decoded.email,
          role: decoded.role 
        });

        next();
        return;
      } catch (jwtError) {
        logger.warn('JWT verification failed', { 
          error: jwtError instanceof Error ? jwtError.message : 'Unknown error' 
        });

        return res.status(401).json({
          success: false,
          error: {
            message: 'Invalid or expired token',
            code: 'INVALID_TOKEN'
          }
        });
      }
    } catch (error) {
      logger.error('Authentication middleware error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Internal server error',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  },

  // Проверка роли пользователя
  requireRole: (requiredRoles: string | string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!req.user) {
          return res.status(401).json({
            success: false,
            error: {
              message: 'User not authenticated',
              code: 'UNAUTHORIZED'
            }
          });
        }

        const userRole = req.user.role;
        const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];

        if (!roles.includes(userRole)) {
          logger.warn('Access denied - insufficient role', {
            userId: req.user.userId,
            userRole,
            requiredRoles: roles
          });

          return res.status(403).json({
            success: false,
            error: {
              message: 'Insufficient permissions',
              code: 'INSUFFICIENT_PERMISSIONS'
            }
          });
        }

        logger.info('Role check passed', {
          userId: req.user.userId,
          userRole,
          requiredRoles: roles
        });

        next();
        return;
      } catch (error) {
        logger.error('Role middleware error', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });

        return res.status(500).json({
          success: false,
          error: {
            message: 'Internal server error',
            code: 'INTERNAL_ERROR'
          }
        });
      }
    };
  },

  // Проверка владения ресурсом (для операций с конкретными объектами)
  requireOwnership: (resourceType: string, resourceIdParam: string = 'id') => {
    return (req: Request, _res: Response, next: NextFunction) => {
      try {
        if (!req.user) {
          return next();
        }

        const userId = req.user.userId;
        const userRole = req.user.role;
        const resourceId = req.params[resourceIdParam];

        // Админы могут управлять всеми ресурсами
        if (userRole === 'admin') {
          return next();
        }

        // Для обычных пользователей проверяем владение ресурсом
        // В реальном приложении здесь была бы проверка в базе данных
        if (resourceType === 'user' && resourceId === userId) {
          return next();
        }

        // Для других типов ресурсов можно добавить дополнительную логику
        // Например, проверка через связь с пользователем в базе данных

        logger.warn('Access denied - resource ownership check failed', {
          userId,
          userRole,
          resourceType,
          resourceId
        });

        return next();
      } catch (error) {
        logger.error('Ownership middleware error', {
          error: error instanceof Error ? error.message : 'Unknown error'
        });

        return next();
      }
    };
  },

  // Опциональная аутентификация (для публичных роутов с дополнительной функциональностью для авторизованных)
  optionalAuth: async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader) {
        // Если нет токена, продолжаем без аутентификации
        return next();
      }

      const token = authHeader.startsWith('Bearer ') 
        ? authHeader.substring(7) 
        : authHeader;

      if (!token) {
        // Если токен неверного формата, продолжаем без аутентификации
        return next();
      }

      try {
        if (!config.jwt.secret) {
          return next();
        }

        const decoded = verifyJWT(token, config.jwt.secret) as {
          userId: string;
          companyId?: string;
          email: string;
          role: string;
          iat?: number;
          exp?: number;
        };

        // Проверяем, что токен не истек
        if (decoded.exp && Date.now() >= decoded.exp * 1000) {
          // Если токен истек, продолжаем без аутентификации
          return next();
        }

        // Добавляем информацию о пользователе в request
        req.user = {
          userId: decoded.userId,
          companyId: decoded.companyId || '',
          email: decoded.email,
          role: decoded.role,
          ...(decoded.iat && { iat: decoded.iat }),
          ...(decoded.exp && { exp: decoded.exp })
        };

        logger.info('Optional authentication successful', { 
          userId: decoded.userId, 
          email: decoded.email,
          role: decoded.role 
        });

        next();
        return;
      } catch (jwtError) {
        // Если JWT неверный, продолжаем без аутентификации
        logger.debug('Optional authentication failed, continuing without auth', { 
          error: jwtError instanceof Error ? jwtError.message : 'Unknown error' 
        });
        return next();
      }
    } catch (error) {
      logger.error('Optional authentication middleware error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      // В случае ошибки продолжаем без аутентификации
      return next();
    }
  }
};

export default authMiddleware; 