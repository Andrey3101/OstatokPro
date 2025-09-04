import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export function validateCompanyAccess(req: Request, res: Response, next: NextFunction) {
  const companyId = req.params['companyId'] || req.body['companyId'] || req.query['companyId'];
  
  if (!companyId) {
    return res.status(400).json({
      success: false,
      error: { message: 'Company ID is required' }
    });
  }
  
  // TODO: Implement company access validation
  return next();
}

export async function validateCompanyExists(req: Request, res: Response, next: NextFunction) {
  const companyId = req.params['companyId'] || req.body['companyId'] || req.query['companyId'];
  
  if (!companyId) {
    return res.status(400).json({
      success: false,
      error: { message: 'Company ID is required' }
    });
  }
  
  try {
    // TODO: Implement company existence check
    return next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Failed to validate company' }
    });
  }
}

export async function validateCompanyLimits(req: Request, res: Response, next: NextFunction) {
  const companyId = req.params['companyId'] || req.body['companyId'] || req.query['companyId'];
  
  if (!companyId) {
    return res.status(400).json({
      success: false,
      error: { message: 'Company ID is required' }
    });
  }
  
  try {
    // TODO: Implement company limits validation
    return next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: 'Failed to validate company limits' }
    });
  }
}

export function requireCompanyAccess(_permissions: string[] = []) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const companyId = req.params['companyId'] || req.body['companyId'] || req.query['companyId'];
    
    if (!companyId) {
      return next(new Error('Company ID is required'));
    }
    
    // TODO: Implement permission checking
    return next();
  };
}

// Middleware для логирования операций с компанией
export function logCompanyOperation(operation: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const companyId = req.user?.companyId;
    const userId = req.user?.userId;
    
    logger.info('Company operation', {
      operation,
      companyId,
      userId,
      method: req.method,
      path: req.path,
      ip: req.ip
    });
    
    next();
  };
}

// Функция для получения компании пользователя
export async function getUserCompany(userId: string) {
  try {
    const user = await prisma.user.findFirst({
      where: { id: userId },
      include: {
        company: true
      }
    });

    return user?.company || null;
  } catch (error) {
    logger.error('Error getting user company:', error);
    return null;
  }
}

// Функция для проверки доступа пользователя к компании
export async function validateUserCompanyAccess(userId: string, companyId: string) {
  try {
    const user = await prisma.user.findFirst({
      where: { 
        id: userId,
        companyId: companyId
      }
    });

    return !!user;
  } catch (error) {
    logger.error('Error validating user company access:', error);
    return false;
  }
}

// Расширяем интерфейс Request
declare global {
  namespace Express {
    interface Request {
      company?: any;
      companyLimits?: {
        limits: {
          users: number;
          products: number;
          warehouses: number;
        };
        current: {
          users: number;
          products: number;
          warehouses: number;
        };
      };
    }
  }
}

export default {
  validateCompanyAccess,
  validateCompanyExists,
  validateCompanyLimits,
  logCompanyOperation,
  getUserCompany,
  validateUserCompanyAccess
}; 