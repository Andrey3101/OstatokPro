import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { User } from '@ostatokpro/shared';

// Расширяем тип пользователя для req.user
interface AuthenticatedUser {
  userId: string;
  companyId: string;
  email: string;
  role: string;
  firstName?: string;
  lastName?: string;
  status?: string;
  authType?: string;
  subscriptionPlan?: string;
  createdAt?: string;
  updatedAt?: string;
  iat?: number | undefined;
  exp?: number | undefined;
}

// Расширяем Request для включения типизированного пользователя
interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export const userController = {
  // Получение профиля пользователя
  getProfile: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('User profile requested', { userId: req.user.userId });

      return res.status(200).json({
        success: true,
        data: {
          user: {
            id: req.user.userId,
            email: req.user.email,
            role: req.user.role
          }
        }
      });
    } catch (error) {
      logger.error('Get profile error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении профиля',
          code: 'PROFILE_ERROR'
        }
      });
    }
  },

  // Получение текущего пользователя (для Telegram Bot)
  getCurrentUser: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Current user requested', { userId: req.user.userId });

      const user: User = {
        id: req.user.userId,
        email: req.user.email,
        firstName: req.user.firstName || '',
        lastName: req.user.lastName || '',
        role: req.user.role as any, // Приводим к any для совместимости
        status: req.user.status || 'active' as any, // Приводим к any для совместимости
        authType: req.user.authType || 'email' as any, // Приводим к any для совместимости
        subscriptionPlan: req.user.subscriptionPlan || 'basic' as any, // Приводим к any для совместимости
        company: req.user.companyId, // Используем company вместо companyId
        createdAt: req.user.createdAt || new Date().toISOString() as any, // Приводим к any для совместимости
        updatedAt: req.user.updatedAt || new Date().toISOString() as any, // Приводим к any для совместимости
        isEmailVerified: true, // Добавляем недостающее поле
        isTelegramVerified: false // Добавляем недостающее поле
      };

      const response = {
        success: true,
        data: { user },
        message: 'Пользователь получен успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get current user error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении пользователя',
          code: 'GET_USER_ERROR'
        }
      });
    }
  },

  // Получение статистики пользователя
  getUserStats: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('User stats requested', { userId: req.user.userId });

      // Мок статистики пользователя
      const stats = {
        totalOrders: 150,
        totalProducts: 45,
        totalCustomers: 23,
        totalRevenue: 1250000,
        lastActivity: new Date().toISOString(),
        loginCount: 89,
        sessionDuration: 45,
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: stats,
        message: 'Статистика пользователя получена успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get user stats error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении статистики',
          code: 'GET_STATS_ERROR'
        }
      });
    }
  },

  // Получение информации о биллинге
  getBillingInfo: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Billing info requested', { userId: req.user.userId });

      // Мок информации о биллинге
      const billingInfo = {
        plan: 'premium',
        status: 'active',
        nextBilling: '2024-02-15',
        amount: 2999,
        currency: 'RUB',
        paymentMethod: 'card',
        autoRenew: true,
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: billingInfo,
        message: 'Информация о биллинге получена успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get billing info error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении информации о биллинге',
          code: 'GET_BILLING_ERROR'
        }
      });
    }
  },

  // Получение настроек уведомлений
  getNotificationSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Notification settings requested', { userId: req.user.userId });

      // Мок настроек уведомлений
      const notificationSettings = {
        email: {
          enabled: true,
          frequency: 'daily',
          types: ['orders', 'inventory', 'analytics']
        },
        telegram: {
          enabled: true,
          frequency: 'realtime',
          types: ['orders', 'inventory', 'alerts']
        },
        sms: {
          enabled: false,
          frequency: 'never',
          types: []
        },
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: notificationSettings,
        message: 'Настройки уведомлений получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get notification settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении настроек уведомлений',
          code: 'GET_NOTIFICATIONS_ERROR'
        }
      });
    }
  },

  // Получение настроек Telegram
  getTelegramSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Telegram settings requested', { userId: req.user.userId });

      // Мок настроек Telegram
      const telegramSettings = {
        enabled: true,
        chatId: '123456789',
        notifications: {
          orders: true,
          inventory: true,
          analytics: true,
          alerts: true
        },
        commands: {
          analytics: true,
          orders: true,
          inventory: true,
          status: true
        },
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: telegramSettings,
        message: 'Настройки Telegram получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get telegram settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении настроек Telegram',
          code: 'GET_TELEGRAM_ERROR'
        }
      });
    }
  },

  // Получение настроек Email
  getEmailSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Email settings requested', { userId: req.user.userId });

      // Мок настроек Email
      const emailSettings = {
        enabled: true,
        frequency: 'daily',
        types: ['orders', 'inventory', 'analytics', 'reports'],
        template: 'default',
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: emailSettings,
        message: 'Настройки Email получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get email settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении настроек Email',
          code: 'GET_EMAIL_ERROR'
        }
      });
    }
  },

  // Получение настроек отчётов
  getReportSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Report settings requested', { userId: req.user.userId });

      // Мок настроек отчётов
      const reportSettings = {
        frequency: 'weekly',
        format: 'pdf',
        includeCharts: true,
        includeTables: true,
        recipients: [req.user.email],
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: reportSettings,
        message: 'Настройки отчётов получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get report settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении настроек отчётов',
          code: 'GET_REPORTS_ERROR'
        }
      });
    }
  },

  // Получение настроек алертов
  getAlertSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Alert settings requested', { userId: req.user.userId });

      // Мок настроек алертов
      const alertSettings = {
        lowStock: {
          enabled: true,
          threshold: 10,
          channels: ['telegram', 'email']
        },
        outOfStock: {
          enabled: true,
          channels: ['telegram', 'email', 'sms']
        },
        highDemand: {
          enabled: true,
          threshold: 50,
          channels: ['telegram', 'email']
        },
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: alertSettings,
        message: 'Настройки алертов получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get alert settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении настроек алертов',
          code: 'GET_ALERTS_ERROR'
        }
      });
    }
  },

  // Получение настроек дашборда
  getDashboardSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Dashboard settings requested', { userId: req.user.userId });

      // Мок настроек дашборда
      const dashboardSettings = {
        layout: 'grid',
        widgets: ['sales', 'inventory', 'orders', 'analytics'],
        refreshInterval: 300,
        theme: 'light',
        language: 'ru',
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: dashboardSettings,
        message: 'Настройки дашборда получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get dashboard settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении настроек дашборда',
          code: 'GET_DASHBOARD_ERROR'
        }
      });
    }
  },

  // Получение настроек доступа
  getAccessSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('Access settings requested', { userId: req.user.userId });

      // Мок настроек доступа
      const accessSettings = {
        twoFactorAuth: false,
        sessionTimeout: 3600,
        ipWhitelist: [],
        permissions: {
          products: 'read',
          orders: 'write',
          inventory: 'write',
          analytics: 'read',
          users: 'read'
        },
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: accessSettings,
        message: 'Настройки доступа получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get access settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении настроек доступа',
          code: 'GET_ACCESS_ERROR'
        }
      });
    }
  },

  // Обновление профиля пользователя
  updateProfile: async (req: AuthenticatedRequest, res: Response) => {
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

      const { firstName, lastName } = req.body;

      logger.info('User profile update attempt', { 
        userId: req.user.userId,
        firstName,
        lastName
      });

      return res.status(200).json({
        success: true,
        message: 'Профиль обновлен успешно',
        data: {
          user: {
            id: req.user.userId,
            email: req.user.email,
            role: req.user.role,
            firstName,
            lastName
          }
        }
      });
    } catch (error) {
      logger.error('Update profile error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении профиля',
          code: 'UPDATE_PROFILE_ERROR'
        }
      });
    }
  },

  // Получение настроек пользователя
  getSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      logger.info('User settings requested', { userId: req.user.userId });

      // Мок настроек пользователя
      const settings = {
        theme: 'light',
        language: 'ru',
        timezone: 'Europe/Moscow',
        currency: 'RUB',
        notifications: {
          email: true,
          telegram: true,
          sms: false
        },
        companyId: req.user.companyId
      };

      return res.status(200).json({
        success: true,
        data: settings
      });
    } catch (error) {
      logger.error('Get settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении настроек',
          code: 'GET_SETTINGS_ERROR'
        }
      });
    }
  },

  // Обновление настроек пользователя
  updateSettings: async (req: AuthenticatedRequest, res: Response) => {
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

      const { theme, language, timezone, currency, notifications } = req.body;

      logger.info('User settings update attempt', { 
        userId: req.user.userId,
        theme,
        language,
        timezone,
        currency
      });

      return res.status(200).json({
        success: true,
        message: 'Настройки обновлены успешно',
        data: {
          settings: {
            theme,
            language,
            timezone,
            currency,
            notifications
          }
        }
      });
    } catch (error) {
      logger.error('Update settings error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении настроек',
          code: 'UPDATE_SETTINGS_ERROR'
        }
      });
    }
  }
};

export default userController; 