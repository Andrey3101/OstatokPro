import { Request, Response } from 'express';
import { TelegramNotificationService } from '../services/telegramNotificationService';
import { logger } from '../utils/logger';

export class TelegramNotificationController {
  // Создание запроса на привязку Telegram
  static async createLinkRequest(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req as any).user?.userId;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const result = await TelegramNotificationService.createLinkRequest(userId);
      
      return res.status(200).json({
        success: result.success,
        data: { message: result.message },
        ...(result.linkToken && { linkToken: result.linkToken })
      });
    } catch (error) {
      logger.error('Create link request error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }

  // Подтверждение привязки Telegram
  static async confirmLink(req: Request, res: Response): Promise<Response> {
    try {
      const { token, telegramId } = req.body;
      
      if (!token || !telegramId) {
        return res.status(400).json({
          success: false,
          error: { message: 'Token and telegramId are required' }
        });
      }

      const result = await TelegramNotificationService.confirmLink({ linkToken: token, telegramId });
      
      return res.status(200).json({
        success: result.success,
        data: { message: result.message }
      });
    } catch (error) {
      logger.error('Confirm link error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }

  // Отвязка Telegram
  static async unlinkTelegram(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const result = await TelegramNotificationService.unlinkTelegram(userId);
      
      return res.status(200).json({
        success: result.success,
        data: { message: result.message }
      });
    } catch (error) {
      logger.error('Unlink telegram error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }

  // Включение/выключение уведомлений
  static async toggleNotifications(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req as any).user?.userId;
      const { enabled } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      if (typeof enabled !== 'boolean') {
        return res.status(400).json({
          success: false,
          error: { message: 'Enabled field must be a boolean' }
        });
      }

      const result = await TelegramNotificationService.toggleNotifications(userId, enabled);
      
      return res.status(200).json({
        success: result.success,
        data: { message: result.message }
      });
    } catch (error) {
      logger.error('Toggle notifications error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }

  // Получение статуса Telegram
  static async getTelegramStatus(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const result = await TelegramNotificationService.getLinkStatus(userId);
      
      return res.status(200).json({
        success: result.success,
        data: {
          isLinked: result.isLinked,
          telegramId: result.telegramId,
          telegramUsername: result.telegramUsername,
          notificationsEnabled: result.notificationsEnabled,
          linkedAt: result.linkedAt
        }
      });
    } catch (error) {
      logger.error('Get telegram status error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }

  // Получение истории привязок
  static async getLinkHistory(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const result = await TelegramNotificationService.getLinkHistory(userId);
      
      return res.status(200).json({
        success: result.success,
        data: result.history
      });
    } catch (error) {
      logger.error('Get link history error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }

  // Очистка истекших токенов
  static async cleanupExpiredTokens(_req: Request, res: Response): Promise<Response> {
    try {
      await TelegramNotificationService.cleanupExpiredTokens();
      
      return res.status(200).json({
        success: true,
        data: { message: 'Expired tokens cleaned up successfully' }
      });
    } catch (error) {
      logger.error('Cleanup expired tokens error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }

  // Отправка тестового уведомления
  static async sendTestNotification(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const result = await TelegramNotificationService.sendNotification({
        userId,
        _message: 'Тестовое уведомление от OstatokPro',
        _type: 'test',
        _data: { timestamp: new Date().toISOString() }
      });
      
      return res.status(200).json({
        success: result.success,
        data: { message: 'Test notification sent successfully' }
      });
    } catch (error) {
      logger.error('Send test notification error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }
}