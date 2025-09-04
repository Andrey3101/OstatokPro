import { Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { logger } from '../utils/logger';

export const companyController = {
  // Получение информации о компании
  getCompany: async (req: Request, res: Response) => {
    try {
      const companyId = req.user?.companyId;
      
      if (!companyId) {
        return res.status(403).json({
          success: false,
          error: {
            message: 'Company access required',
            code: 'COMPANY_ACCESS_REQUIRED'
          }
        });
      }

      const result = await AuthService.getCompany(companyId);

      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error('Get company failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId: req.user?.userId
      });

      return res.status(500).json({
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Ошибка при получении информации о компании',
          code: 'COMPANY_FETCH_ERROR'
        }
      });
    }
  },

  // Получение компании пользователя
  getUserCompany: async (req: Request, res: Response) => {
    try {
      const userId = req.user?.userId;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Authentication required',
            code: 'AUTHENTICATION_REQUIRED'
          }
        });
      }

      const result = await AuthService.getUserCompany(userId);

      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      logger.error('Get user company failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId: req.user?.userId
      });

      return res.status(500).json({
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Ошибка при получении компании пользователя',
          code: 'USER_COMPANY_FETCH_ERROR'
        }
      });
    }
  },

  // Переключение между компаниями
  switchCompany: async (req: Request, res: Response) => {
    try {
      const userId = req.user?.userId;
      const { companyId } = req.body;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Authentication required',
            code: 'AUTHENTICATION_REQUIRED'
          }
        });
      }

      if (!companyId) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Company ID is required',
            code: 'COMPANY_ID_REQUIRED'
          }
        });
      }

      const result = await AuthService.switchCompany(userId, companyId);

      return res.status(200).json({
        success: true,
        data: result,
        message: 'Компания успешно переключена'
      });
    } catch (error) {
      logger.error('Switch company failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId: req.user?.userId,
        companyId: req.body.companyId
      });

      return res.status(500).json({
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Ошибка при переключении компании',
          code: 'COMPANY_SWITCH_ERROR'
        }
      });
    }
  }
}; 