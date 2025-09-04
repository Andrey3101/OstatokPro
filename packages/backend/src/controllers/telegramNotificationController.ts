import { Request, Response } from 'express';
import { TelegramNotificationService } from '../services/telegramNotificationService';
import { logger } from '../utils/logger';

export class TelegramNotificationController {
  // Создание запроса на привязку Telegram
  static async createLinkRequest(req: Request, res: Response): Promise<Response> {
    try {
      const { email } = req.body;
      const userId = (req.user as any)?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      if (!email) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Email обязателен',
            code: 'EMAIL_REQUIRED'
          }
        });
      }

      const request = {
        userId,
        email,
        ipAddress: req.ip || '',
        userAgent: req.get('User-Agent') || ''
      };

      const result = await TelegramNotificationService.createLinkRequest(request);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            message: result.message || 'Ошибка при создании запроса',
            code: 'CREATE_REQUEST_ERROR'
          }
        });
      }

      return res.json({
        success: true,
        data: {
          linkToken: result.linkToken,
          expiresAt: result.expiresAt,
          instructions: `
Для привязки Telegram аккаунта:

1. Откройте Telegram
2. Найдите бота @OstatokProBot
3. Отправьте команду: /link ${result.linkToken}
4. Подтвердите привязку

Токен действителен 15 минут.
          `.trim()
        },
        message: 'Запрос на привязку создан'
      });

    } catch (error) {
      logger.error('Error in createLinkRequest:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  }

  // Подтверждение привязки Telegram (вызывается из бота)
  static async confirmLink(req: Request, res: Response): Promise<Response> {
    try {
      const { linkToken, telegramId, telegramUsername } = req.body;

      if (!linkToken || !telegramId) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Токен и Telegram ID обязательны',
            code: 'TOKEN_AND_ID_REQUIRED'
          }
        });
      }

      const result = await TelegramNotificationService.confirmLink({
        linkToken,
        telegramId,
        telegramUsername
      });

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            message: result.message || 'Ошибка при подтверждении',
            code: 'CONFIRM_ERROR'
          }
        });
      }

      return res.json({
        success: true,
        message: result.message
      });

    } catch (error) {
      logger.error('Error in confirmLink:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  }

  // Отвязка Telegram аккаунта
  static async unlinkTelegram(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req.user as any)?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const result = await TelegramNotificationService.unlinkTelegram(userId);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            message: result.message || 'Ошибка при отвязке',
            code: 'UNLINK_ERROR'
          }
        });
      }

      return res.json({
        success: true,
        message: result.message
      });

    } catch (error) {
      logger.error('Error in unlinkTelegram:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  }

  // Включение/выключение уведомлений
  static async toggleNotifications(req: Request, res: Response): Promise<Response> {
    try {
      const { enabled } = req.body;
      const userId = (req.user as any)?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      if (typeof enabled !== 'boolean') {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Параметр enabled должен быть boolean',
            code: 'INVALID_ENABLED_TYPE'
          }
        });
      }

      const result = await TelegramNotificationService.toggleNotifications(userId, enabled);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            message: result.message || 'Ошибка при изменении настроек',
            code: 'TOGGLE_ERROR'
          }
        });
      }

      return res.json({
        success: true,
        message: result.message,
        data: { enabled }
      });

    } catch (error) {
      logger.error('Error in toggleNotifications:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  }

  // Получение статуса привязки
  static async getLinkStatus(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req.user as any)?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const result = await TelegramNotificationService.getLinkStatus(userId);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ошибка при получении статуса',
            code: 'GET_STATUS_ERROR'
          }
        });
      }

      return res.json({
        success: true,
        data: {
          isLinked: result.isLinked,
          telegramId: result.telegramId,
          telegramUsername: result.telegramUsername,
          notificationsEnabled: result.notificationsEnabled
        }
      });

    } catch (error) {
      logger.error('Error in getLinkStatus:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  }

  // Получение истории уведомлений
  static async getNotificationHistory(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req.user as any)?.id;
      const { limit = 20 } = req.query;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      if (Number(limit) > 50) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Лимит не может превышать 50',
            code: 'LIMIT_EXCEEDED'
          }
        });
      }

      // TODO: Implement getNotificationHistory method in TelegramNotificationService
      const result = { success: true, notifications: [], total: 0 };

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ошибка при получении истории',
            code: 'GET_HISTORY_ERROR'
          }
        });
      }

      return res.json({
        success: true,
        data: {
          notifications: result.notifications,
          total: result.total
        }
      });

    } catch (error) {
      logger.error('Error in getNotificationHistory:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  }

  // Отправка тестового уведомления
  static async sendTestNotification(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req.user as any)?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      // TODO: Implement sendTestNotification method in TelegramNotificationService
      const result = { success: true, messageId: 'test-msg-id', sentAt: new Date() };

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Ошибка при отправке уведомления',
            code: 'SEND_NOTIFICATION_ERROR'
          }
        });
      }

      return res.json({
        success: true,
        message: 'Тестовое уведомление отправлено',
        data: {
          messageId: result.messageId,
          sentAt: result.sentAt
        }
      });

    } catch (error) {
      logger.error('Error in sendTestNotification:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  }

  // Получение статистики уведомлений
  static async getNotificationStats(req: Request, res: Response): Promise<Response> {
    try {
      const userId = (req.user as any)?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      // TODO: Implement getNotificationStats method in TelegramNotificationService
      const result = { 
        totalSent: 0, 
        totalDelivered: 0, 
        totalFailed: 0, 
        deliveryRate: 0, 
        lastSentAt: null 
      };

      return res.json({
        success: true,
        data: {
          totalSent: result.totalSent,
          totalDelivered: result.totalDelivered,
          totalFailed: result.totalFailed,
          deliveryRate: result.deliveryRate,
          lastSentAt: result.lastSentAt
        }
      });

    } catch (error) {
      logger.error('Error in getNotificationStats:', error);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  }
} 