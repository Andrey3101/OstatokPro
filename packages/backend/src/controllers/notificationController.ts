import { Request, Response } from 'express';
import { logger } from '../utils/logger';

export const notificationController = {
  // Получение списка уведомлений
  getNotifications: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      logger.info('Notifications list requested', { userId: req.user.userId });

      return res.status(200).json({
        success: true,
        data: {
          notifications: [
            {
              id: '1',
              type: 'INFO',
              title: 'Новый заказ',
              message: 'Получен новый заказ #ORD001',
              isRead: false,
              createdAt: new Date().toISOString()
            },
            {
              id: '2',
              type: 'WARNING',
              title: 'Низкий запас',
              message: 'Продукт "Тестовый продукт 1" заканчивается',
              isRead: true,
              createdAt: new Date(Date.now() - 3600000).toISOString()
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Get notifications error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении уведомлений',
          code: 'NOTIFICATIONS_ERROR'
        }
      });
    }
  },

  // Получение уведомления по ID
  getNotificationById: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const notificationId = req.params['id'];

      logger.info('Notification requested', { userId: req.user.userId, notificationId });

      return res.status(200).json({
        success: true,
        data: {
          notification: {
            id: notificationId,
            type: 'INFO',
            title: 'Новый заказ',
            message: 'Получен новый заказ #ORD001',
            isRead: false,
            createdAt: new Date().toISOString(),
            metadata: {
              orderId: 'ORD001',
              customerName: 'Иван Иванов'
            }
          }
        }
      });
    } catch (error) {
      logger.error('Get notification error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении уведомления',
          code: 'NOTIFICATION_ERROR'
        }
      });
    }
  },

  // Создание нового уведомления
  createNotification: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const { type, title, message, metadata } = req.body;

      logger.info('Notification creation attempt', { 
        userId: req.user.userId,
        type,
        title
      });

      return res.status(201).json({
        success: true,
        data: {
          notification: {
            id: 'new-notification-id',
            type,
            title,
            message,
            metadata,
            isRead: false,
            userId: req.user.userId,
            createdAt: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Create notification error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при создании уведомления',
          code: 'CREATE_NOTIFICATION_ERROR'
        }
      });
    }
  },

  // Обновление уведомления
  updateNotification: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const notificationId = req.params['id'];
      const updateData = req.body;

      logger.info('Notification update attempt', { 
        userId: req.user.userId,
        notificationId,
        updateData
      });

      return res.status(200).json({
        success: true,
        data: {
          notification: {
            id: notificationId,
            ...updateData,
            userId: req.user.userId,
            updatedAt: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Update notification error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении уведомления',
          code: 'UPDATE_NOTIFICATION_ERROR'
        }
      });
    }
  },

  // Удаление уведомления
  deleteNotification: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const notificationId = req.params['id'];

      logger.info('Notification deletion attempt', { 
        userId: req.user.userId,
        notificationId
      });

      return res.status(200).json({
        success: true,
        message: 'Уведомление успешно удалено'
      });
    } catch (error) {
      logger.error('Delete notification error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при удалении уведомления',
          code: 'DELETE_NOTIFICATION_ERROR'
        }
      });
    }
  },

  // Отметка уведомления как прочитанного
  markAsRead: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      const notificationId = req.params['id'];

      logger.info('Notification mark as read attempt', { 
        userId: req.user.userId,
        notificationId
      });

      return res.status(200).json({
        success: true,
        data: {
          notification: {
            id: notificationId,
            isRead: true,
            readAt: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Mark notification as read error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при отметке уведомления как прочитанного',
          code: 'MARK_AS_READ_ERROR'
        }
      });
    }
  },

  // Получение непрочитанных уведомлений
  getUnreadNotifications: async (req: Request, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не аутентифицирован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      logger.info('Unread notifications requested', { userId: req.user.userId });

      return res.status(200).json({
        success: true,
        data: {
          notifications: [
            {
              id: '1',
              type: 'INFO',
              title: 'Новый заказ',
              message: 'Получен новый заказ #ORD001',
              isRead: false,
              createdAt: new Date().toISOString()
            }
          ],
          count: 1
        }
      });
    } catch (error) {
      logger.error('Get unread notifications error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении непрочитанных уведомлений',
          code: 'UNREAD_NOTIFICATIONS_ERROR'
        }
      });
    }
  }
};

export default notificationController; 