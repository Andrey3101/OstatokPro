import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { logger } from '../utils/logger';
// Removed unused import

const prisma = new PrismaClient();

export const telegramController = {
  // Аутентификация через Telegram
  telegramLogin: async (req: Request, res: Response) => {
    try {
      const { telegramId, email } = req.body;

      if (!telegramId || !email) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Telegram ID и email обязательны',
            code: 'BAD_REQUEST'
          }
        });
      }

      // Ищем пользователя по email
      const user = await (prisma.user as any).findFirst({
        where: { email }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Пользователь с таким email не найден',
            code: 'NOT_FOUND'
          }
        });
      }

      if ((user as any).status !== 'ACTIVE') {
        return res.status(403).json({
          success: false,
          error: {
            message: 'Аккаунт заблокирован',
            code: 'FORBIDDEN'
          }
        });
      }

      // Обновляем или создаем связь с Telegram
      await (prisma.user as any).update({
        where: { id: user.id },
        data: {
          telegramId: telegramId.toString()
        }
      });

      // Генерируем JWT токен напрямую
      const tokenPayload = {
        userId: user.id,
        companyId: (user as any).companyId,
        email: user.email,
        role: (user as any).role
      };

      const accessToken = (jwt.sign as any)(tokenPayload, config.jwt.secret!, { 
        expiresIn: config.jwt.accessTokenExpiresIn || '1h'
      });

      logger.info('Telegram login successful', { telegramId, email, userId: user.id });

      return res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            companyId: (user as any).companyId,
            email: user.email,
            firstName: (user as any).firstName,
            lastName: (user as any).lastName,
            role: (user as any).role,
            isActive: (user as any).status === 'ACTIVE',
            createdAt: user.createdAt.toISOString(),
            updatedAt: user.updatedAt.toISOString()
          },
          token: accessToken
        },
        message: 'Аккаунт успешно связан с Telegram'
      });

    } catch (error) {
      logger.error('Telegram login failed:', error);
      
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  },

  // Получение пользователя по Telegram ID
  getUserByTelegramId: async (req: Request, res: Response) => {
    try {
      const { telegramId } = req.params;

      if (!telegramId) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Telegram ID обязателен',
            code: 'BAD_REQUEST'
          }
        });
      }

      const user = await (prisma.user as any).findFirst({
        where: { telegramId: telegramId.toString() }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Пользователь с таким Telegram ID не найден',
            code: 'NOT_FOUND'
          }
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            companyId: (user as any).companyId,
            email: user.email,
            firstName: (user as any).firstName,
            lastName: (user as any).lastName,
            role: (user as any).role,
            isActive: (user as any).status === 'ACTIVE',
            createdAt: user.createdAt.toISOString(),
            updatedAt: user.updatedAt.toISOString()
          }
        }
      });

    } catch (error) {
      logger.error('Get user by Telegram ID failed:', error);
      
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  },

  // Связывание аккаунта с Telegram
  linkTelegramAccount: async (req: Request, res: Response) => {
    try {
      const { userId, telegramId } = req.body;

      if (!userId || !telegramId) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'User ID и Telegram ID обязательны',
            code: 'BAD_REQUEST'
          }
        });
      }

      // Проверяем, что пользователь существует
      const user = await (prisma.user as any).findUnique({
        where: { id: userId }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Пользователь не найден',
            code: 'NOT_FOUND'
          }
        });
      }

      // Проверяем, что Telegram ID не занят другим пользователем
      const existingUser = await (prisma.user as any).findFirst({
        where: { 
          telegramId: telegramId.toString(),
          id: { not: userId }
        }
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: {
            message: 'Этот Telegram ID уже связан с другим аккаунтом',
            code: 'CONFLICT'
          }
        });
      }

      // Обновляем пользователя
      await (prisma.user as any).update({
        where: { id: userId },
        data: {
          telegramId: telegramId.toString()
        }
      });

      logger.info('Telegram account linked', { userId, telegramId });

      return res.status(200).json({
        success: true,
        message: 'Аккаунт успешно связан с Telegram'
      });

    } catch (error) {
      logger.error('Link Telegram account failed:', error);
      
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  },

  // Отвязывание аккаунта от Telegram
  unlinkTelegramAccount: async (req: Request, res: Response) => {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не авторизован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      await (prisma.user as any).update({
        where: { id: userId },
        data: {
          telegramId: null
        }
      });

      logger.info('Telegram account unlinked', { userId });

      return res.status(200).json({
        success: true,
        message: 'Аккаунт отвязан от Telegram'
      });

    } catch (error) {
      logger.error('Unlink Telegram account failed:', error);
      
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  },

  // Получение уведомлений пользователя
  getUserNotifications: async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const currentUserId = req.user?.userId;

      if (!currentUserId) {
        return res.status(401).json({
          success: false,
          error: {
            message: 'Пользователь не авторизован',
            code: 'UNAUTHORIZED'
          }
        });
      }

      // Проверяем права доступа
      if (currentUserId !== userId) {
        return res.status(403).json({
          success: false,
          error: {
            message: 'Нет прав для просмотра уведомлений другого пользователя',
            code: 'FORBIDDEN'
          }
        });
      }

      const notifications = await (prisma as any).notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50
      });

      return res.status(200).json({
        success: true,
        data: {
          notifications: notifications.map((notification: any) => ({
            id: notification.id,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            data: notification.data,
            isRead: notification.read,
            createdAt: notification.createdAt.toISOString()
          }))
        }
      });

    } catch (error) {
      logger.error('Get user notifications failed:', error);
      
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  },

  // Отправка уведомления
  sendNotification: async (req: Request, res: Response) => {
    try {
      const { userId, type, title, message, data } = req.body;

      if (!userId || !type || !title || !message) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Все поля обязательны',
            code: 'BAD_REQUEST'
          }
        });
      }

      const notification = await (prisma as any).notification.create({
        data: {
          userId,
          type,
          title,
          message,
          data: data || {},
          read: false
        }
      });

      logger.info('Notification sent', { userId, type, notificationId: notification.id });

      return res.status(201).json({
        success: true,
        data: {
          notification: {
            id: notification.id,
            type: notification.type,
            title: notification.title,
            message: notification.message,
            data: notification.data,
            isRead: notification.read,
            createdAt: notification.createdAt.toISOString()
          }
        },
        message: 'Уведомление отправлено'
      });

    } catch (error) {
      logger.error('Send notification failed:', error);
      
      return res.status(500).json({
        success: false,
        error: {
          message: 'Внутренняя ошибка сервера',
          code: 'INTERNAL_ERROR'
        }
      });
    }
  },

  // Статус бота
  getBotStatus: async (_req: Request, res: Response) => {
    try {
      // TODO: Implement get bot status
      return res.status(200).json({
        success: true,
        data: { status: 'active' }
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }
}; 