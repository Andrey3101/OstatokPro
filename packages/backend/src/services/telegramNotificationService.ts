import * as crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface TelegramLinkRequest {
  userId: string;
  email: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface TelegramLinkResponse {
  success: boolean;
  linkToken: string;
  expiresAt: Date;
  message?: string;
}

export interface TelegramLinkConfirmRequest {
  linkToken: string;
  telegramId: string;
  telegramUsername?: string;
}

export interface TelegramNotificationRequest {
  userId: string;
  message: string;
  type?: string;
  data?: any;
}

export class TelegramNotificationService {
  // Генерация токена для привязки
  static generateLinkToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  // Создание запроса на привязку Telegram
  static async createLinkRequest(request: {
    userId: string;
    email: string;
    _ipAddress?: string;
    _userAgent?: string;
  }): Promise<TelegramLinkResponse> {
    try {
      const { userId, email } = request;

      // Проверяем, что пользователь существует
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return {
          success: false,
          linkToken: '',
          expiresAt: new Date(),
          message: 'Пользователь не найден'
        };
      }

      // Проверяем, что email совпадает
      if (user.email !== email) {
        return {
          success: false,
          linkToken: '',
          expiresAt: new Date(),
          message: 'Email не совпадает с аккаунтом'
        };
      }

      // Проверяем, что Telegram уже не привязан
      if (user.telegramConnected && user.telegramId) {
        return {
          success: false,
          linkToken: '',
          expiresAt: new Date(),
          message: 'Telegram аккаунт уже привязан'
        };
      }

      // Генерируем токен
      const linkToken = this.generateLinkToken();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 минут

      // Сохраняем токен в базе
      await prisma.user.update({
        where: { id: userId },
        data: {
          telegramLinkToken: linkToken,
          telegramLinkTokenExpiresAt: expiresAt
        }
      });

      return {
        success: true,
        linkToken,
        expiresAt,
        message: 'Токен для привязки создан'
      };

    } catch (error) {
      return {
        success: false,
        linkToken: '',
        expiresAt: new Date(),
        message: 'Ошибка при создании запроса'
      };
    }
  }

  // Подтверждение привязки Telegram
  static async confirmLink(request: TelegramLinkConfirmRequest): Promise<{ success: boolean; message: string }> {
    try {
      const { linkToken, telegramId, telegramUsername } = request;

      // Находим пользователя по токену
      const user = await prisma.user.findFirst({
        where: {
          telegramLinkToken: linkToken,
          telegramLinkTokenExpiresAt: {
            gt: new Date()
          }
        }
      });

      if (!user) {
        return {
          success: false,
          message: 'Недействительный или истекший токен'
        };
      }

      // Проверяем, что Telegram ID не занят другим пользователем
      const existingUser = await prisma.user.findFirst({
        where: {
          telegramId: telegramId,
          id: { not: user.id }
        }
      });

      if (existingUser) {
        return {
          success: false,
          message: 'Этот Telegram аккаунт уже привязан к другому пользователю'
        };
      }

      // Привязываем Telegram аккаунт
      await prisma.user.update({
        where: { id: user.id },
        data: {
          telegramId: telegramId,
          telegramUsername: telegramUsername,
          telegramConnected: true,
          telegramNotificationsEnabled: true,
          telegramLinkedAt: new Date(),
          telegramLinkToken: null,
          telegramLinkTokenExpiresAt: null
        }
      });

      // Записываем в историю
      await prisma.telegramLinkHistory.create({
        data: {
          userId: user.id,
          telegramId: telegramId,
          telegramUsername: telegramUsername,
          action: 'link',
        }
      });

      return {
        success: true,
        message: 'Telegram аккаунт успешно привязан'
      };

    } catch (error) {
      return {
        success: false,
        message: 'Ошибка при привязке аккаунта'
      };
    }
  }

  // Отвязка Telegram аккаунта
  static async unlinkTelegram(userId: string): Promise<{ success: boolean; message: string }> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return {
          success: false,
          message: 'Пользователь не найден'
        };
      }

      if (!user.telegramConnected || !user.telegramId) {
        return {
          success: false,
          message: 'Telegram аккаунт не привязан'
        };
      }

      const telegramId = user.telegramId;
      const telegramUsername = user.telegramUsername;

      // Отвязываем Telegram аккаунт
      await prisma.user.update({
        where: { id: userId },
        data: {
          telegramId: null,
          telegramUsername: null,
          telegramConnected: false,
          telegramNotificationsEnabled: false,
          telegramLinkedAt: null,
          telegramLinkToken: null,
          telegramLinkTokenExpiresAt: null
        }
      });

      // Записываем в историю
      await prisma.telegramLinkHistory.create({
        data: {
          userId: user.id,
          telegramId: telegramId,
          telegramUsername: telegramUsername,
          action: 'unlink',
        }
      });

      return {
        success: true,
        message: 'Telegram аккаунт успешно отвязан'
      };

    } catch (error) {
      return {
        success: false,
        message: 'Ошибка при отвязке аккаунта'
      };
    }
  }

  // Включение/выключение уведомлений
  static async toggleNotifications(userId: string, enabled: boolean): Promise<{ success: boolean; message: string }> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return {
          success: false,
          message: 'Пользователь не найден'
        };
      }

      if (!user.telegramConnected) {
        return {
          success: false,
          message: 'Telegram аккаунт не привязан'
        };
      }

      await prisma.user.update({
        where: { id: userId },
        data: {
          telegramNotificationsEnabled: enabled
        }
      });

      return {
        success: true,
        message: `Уведомления ${enabled ? 'включены' : 'выключены'}`
      };

    } catch (error) {
      return {
        success: false,
        message: 'Ошибка при изменении настроек уведомлений'
      };
    }
  }

  // Отправка уведомления в Telegram
  static async sendNotification(request: {
    userId: string;
    _message: string;
    _type: string;
    _data?: any;
  }) {
    try {
      const { userId: _userId } = request;
      
      // TODO: Implement notification sending
      return { success: true };
    } catch (error) {
      console.error('Error sending notification:', error);
      return { success: false };
    }
  }

  // Получение статуса привязки
  static async getLinkStatus(userId: string): Promise<{
    success: boolean;
    isLinked: boolean;
    telegramId?: string;
    telegramUsername?: string;
    notificationsEnabled: boolean;
    linkedAt?: Date;
  }> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          telegramConnected: true,
          telegramId: true,
          telegramNotificationsEnabled: true,
          telegramLinkedAt: true
        }
      });

      if (!user) {
        return {
          success: false,
          isLinked: false,
          notificationsEnabled: false
        };
      }

      return {
        success: true,
        isLinked: user.telegramConnected,
        telegramId: user.telegramId || undefined,
        telegramUsername: undefined, // telegramUsername временно отключен
        notificationsEnabled: user.telegramNotificationsEnabled,
        linkedAt: user.telegramLinkedAt || undefined
      };

    } catch (error) {
      return {
        success: false,
        isLinked: false,
        notificationsEnabled: false
      };
    }
  }

  // Получение истории привязки
  static async getLinkHistory(userId: string, limit: number = 10): Promise<{
    success: boolean;
    history: Array<{
      id: string;
      action: string;
      telegramId: string;
      telegramUsername?: string;
      createdAt: Date;
    }>;
  }> {
    try {
      const history = await prisma.telegramLinkHistory.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        select: {
          id: true,
          action: true,
          telegramId: true,
          createdAt: true
        }
      });

      return {
        success: true,
        history: history.map(h => ({
          id: h.id,
          action: h.action,
          telegramId: h.telegramId,
          telegramUsername: undefined, // telegramUsername временно отключен
          createdAt: h.createdAt
        }))
      };

    } catch (error) {
      return {
        success: false,
        history: []
      };
    }
  }

  // Очистка истекших токенов
  static async cleanupExpiredTokens(): Promise<void> {
    try {
      await prisma.user.updateMany({
        where: {
          telegramLinkTokenExpiresAt: {
            lt: new Date()
          }
        },
        data: {
          telegramLinkToken: null,
          telegramLinkTokenExpiresAt: null
        }
      });

    } catch (error) {
    }
  }
} 