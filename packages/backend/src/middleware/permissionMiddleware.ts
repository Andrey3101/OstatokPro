import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { CompanyRolesService } from '../services/companyRolesService';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    companyId: string;
    role: string;
    iat?: number;
    exp?: number;
  };
}

export function requirePermission(_permission: string) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required' }
      });
    }
    
    // TODO: Implement permission checking
    return next();
  };
}

/**
 * Middleware для проверки разрешений по модулю и действию
 */
export const requireModulePermission = (module: string, action: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.userId;
      const companyId = req.user?.['companyId'] || req.params['companyId'] || req.body['companyId'];

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      if (!companyId) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'ID компании не указан',
            code: 'COMPANY_ID_REQUIRED'
          }
        });
      }

      // Проверяем разрешение
      const canPerform = await CompanyRolesService.canUserPerformAction(
        userId,
        companyId,
        module,
        action
      );

      if (!canPerform) {
        logger.warn('Module permission denied', {
          userId,
          companyId,
          module,
          action,
          endpoint: req.originalUrl
        });

        return res.status(403).json({
          success: false,
          error: {
            message: 'Недостаточно прав для выполнения действия',
            code: 'INSUFFICIENT_PERMISSIONS',
            requiredModule: module,
            requiredAction: action
          }
        });
      }

      return next();
    } catch (error) {
      logger.error('Error checking module permission:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка проверки разрешений',
          code: 'PERMISSION_CHECK_ERROR'
        }
      });
    }
  };
};

export function requireRole(role: string) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required' }
      });
    }
    
    if (req.user.role !== role) {
      return res.status(403).json({
        success: false,
        error: { message: 'Insufficient permissions' }
      });
    }
    
    return next();
  };
}

export function requireAnyRole(roles: string[]) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required' }
      });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { message: 'Insufficient permissions' }
      });
    }
    
    return next();
  };
}

/**
 * Middleware для проверки роли пользователя
 */
export const requireOwnerOrAdmin = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }
  
  if (req.user.role !== 'admin' && req.user.role !== 'owner') {
    return res.status(403).json({
      success: false,
      error: { message: 'Admin or owner access required' }
    });
  }
  
  return next();
};

/**
 * Middleware для проверки лимитов компании
 */
export const checkCompanyLimits = (limitType: 'users' | 'products' | 'warehouses' | 'storage') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const companyId = req.user?.['companyId'] || req.params['companyId'] || req.body['companyId'];

      if (!companyId) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'ID компании не указан',
            code: 'COMPANY_ID_REQUIRED'
          }
        });
      }

      // Получаем информацию о компании
      const company = await prisma.company.findUnique({
        where: { id: companyId },
        select: {
          maxUsers: true,
          maxProducts: true,
          maxWarehouses: true,
          storageLimitGb: true,
          companyType: true
        }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Компания не найдена',
            code: 'COMPANY_NOT_FOUND'
          }
        });
      }

      let currentCount: number;
      let limit: number;
      let limitName: string;

      switch (limitType) {
        case 'users':
          currentCount = await prisma.user.count({ where: { companyId } });
          limit = company.maxUsers;
          limitName = 'пользователей';
          break;
        case 'products':
          currentCount = await prisma.product.count({ where: { companyId } });
          limit = company.maxProducts;
          limitName = 'продуктов';
          break;
        case 'warehouses':
          currentCount = await prisma.warehouse.count({ where: { companyId } });
          limit = company.maxWarehouses;
          limitName = 'складов';
          break;
        case 'storage':
          // Здесь должна быть логика подсчета используемого хранилища
          currentCount = 0; // Заглушка
          limit = company.storageLimitGb;
          limitName = 'хранилища (ГБ)';
          break;
        default:
          return next();
      }

      if (currentCount >= limit) {
        logger.warn('Company limit exceeded', {
          companyId,
          limitType,
          currentCount,
          limit,
          companyType: company.companyType
        });

        return res.status(403).json({
          success: false,
          error: {
            message: `Достигнут лимит ${limitName} для вашего тарифного плана`,
            code: 'COMPANY_LIMIT_EXCEEDED',
            limitType,
            currentCount,
            limit,
            companyType: company.companyType
          }
        });
      }

      next();
    } catch (error) {
      logger.error('Error checking company limits:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка проверки лимитов компании',
          code: 'LIMIT_CHECK_ERROR'
        }
      });
    }
  };
};

/**
 * Middleware для логирования действий пользователей
 */
export const logUserAction = (action: string) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const userId = req.user?.userId;
    const companyId = req.user?.['companyId'] || req.params['companyId'] || req.body['companyId'];

    if (userId && companyId) {
      logger.info('User action', {
        userId,
        companyId,
        action,
        endpoint: req.originalUrl,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
    }

    next();
  };
};

export function checkCompanyStatus() {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new Error('Authentication required'));
    }
    
    // TODO: Implement company status checking
    return next();
  };
}

export const checkCompanyStatusAsync = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' }
    });
  }
  
  // TODO: Implement company status checking
  return next();
};

// Экспорт всех middleware
export const permissionMiddleware = {
  requirePermission,
  requireModulePermission,
  requireRole,
  requireOwnerOrAdmin,
  checkCompanyLimits,
  logUserAction,
  checkCompanyStatus
}; 