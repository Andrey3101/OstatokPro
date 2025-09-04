import { Request, Response } from 'express';
import { logger } from '../utils/logger';

export const supportController = {
  // Получение запросов функций
  getFeatureRequests: async (req: Request, res: Response) => {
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

      logger.info('Feature requests requested', { userId: req.user.userId });

      // Мок запросов функций
      const featureRequests = [
        {
          id: '1',
          title: 'Интеграция с Wildberries',
          description: 'Добавить поддержку маркетплейса Wildberries',
          status: 'in_progress',
          priority: 'high',
          createdAt: '2024-01-15T10:00:00Z',
          companyId: req.user.companyId
        },
        {
          id: '2',
          title: 'Мобильное приложение',
          description: 'Создать мобильное приложение для iOS и Android',
          status: 'planned',
          priority: 'medium',
          createdAt: '2024-01-10T14:30:00Z',
          companyId: req.user.companyId
        },
        {
          id: '3',
          title: 'API для интеграций',
          description: 'Предоставить API для внешних интеграций',
          status: 'completed',
          priority: 'low',
          createdAt: '2024-01-05T09:15:00Z',
          companyId: req.user.companyId
        }
      ];

      const response = {
        success: true,
        data: featureRequests,
        message: 'Запросы функций получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get feature requests error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении запросов функций',
          code: 'GET_FEATURES_ERROR'
        }
      });
    }
  },

  // Получение отчётов об ошибках
  getBugReports: async (req: Request, res: Response) => {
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

      logger.info('Bug reports requested', { userId: req.user.userId });

      // Мок отчётов об ошибках
      const bugReports = [
        {
          id: '1',
          title: 'Ошибка при загрузке товаров',
          description: 'При загрузке большого количества товаров возникает ошибка',
          severity: 'medium',
          status: 'open',
          createdAt: '2024-01-20T11:00:00Z',
          companyId: req.user.companyId
        },
        {
          id: '2',
          title: 'Проблема с синхронизацией',
          description: 'Синхронизация с маркетплейсом работает нестабильно',
          severity: 'high',
          status: 'in_progress',
          createdAt: '2024-01-18T16:45:00Z',
          companyId: req.user.companyId
        },
        {
          id: '3',
          title: 'Ошибка в отчётах',
          description: 'В некоторых отчётах отображаются некорректные данные',
          severity: 'low',
          status: 'resolved',
          createdAt: '2024-01-12T13:20:00Z',
          companyId: req.user.companyId
        }
      ];

      const response = {
        success: true,
        data: bugReports,
        message: 'Отчёты об ошибках получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get bug reports error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении отчётов об ошибках',
          code: 'GET_BUGS_ERROR'
        }
      });
    }
  },

  // Получение статуса тикета
  getTicketStatus: async (req: Request, res: Response) => {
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

      const { ticketNumber } = req.params;

      logger.info('Ticket status requested', { 
        userId: req.user.userId,
        ticketNumber 
      });

      // Мок статуса тикета
      const ticketStatus = {
        id: ticketNumber,
        title: 'Запрос на интеграцию с новым маркетплейсом',
        status: 'in_progress',
        priority: 'high',
        assignedTo: 'support@ostatokpro.com',
        createdAt: '2024-01-15T10:00:00Z',
        updatedAt: '2024-01-22T14:30:00Z',
        estimatedResolution: '2024-01-25T18:00:00Z',
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: ticketStatus,
        message: 'Статус тикета получен успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get ticket status error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении статуса тикета',
          code: 'GET_TICKET_ERROR'
        }
      });
    }
  },

  // Создание нового тикета
  createTicket: async (req: Request, res: Response) => {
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

      const { title, description, type, priority } = req.body;

      logger.info('Ticket creation attempt', { 
        userId: req.user.userId,
        title,
        type,
        priority
      });

      // Мок создания тикета
      const newTicket = {
        id: `TICKET-${Date.now()}`,
        title,
        description,
        type,
        priority,
        status: 'open',
        createdAt: new Date().toISOString(),
        companyId: req.user.companyId
      };

      const response = {
        success: true,
        data: newTicket,
        message: 'Тикет создан успешно'
      };

      return res.status(201).json(response);
    } catch (error) {
      logger.error('Create ticket error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при создании тикета',
          code: 'CREATE_TICKET_ERROR'
        }
      });
    }
  },

  // Получение всех тикетов пользователя
  getUserTickets: async (req: Request, res: Response) => {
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

      logger.info('User tickets requested', { userId: req.user.userId });

      // Мок тикетов пользователя
      const userTickets = [
        {
          id: 'TICKET-001',
          title: 'Проблема с синхронизацией',
          type: 'bug',
          status: 'open',
          priority: 'high',
          createdAt: '2024-01-20T10:00:00Z',
          companyId: req.user.companyId
        },
        {
          id: 'TICKET-002',
          title: 'Запрос новой функции',
          type: 'feature',
          status: 'in_progress',
          priority: 'medium',
          createdAt: '2024-01-18T14:30:00Z',
          companyId: req.user.companyId
        },
        {
          id: 'TICKET-003',
          title: 'Вопрос по использованию',
          type: 'question',
          status: 'resolved',
          priority: 'low',
          createdAt: '2024-01-15T09:15:00Z',
          companyId: req.user.companyId
        }
      ];

      const response = {
        success: true,
        data: userTickets,
        message: 'Тикеты пользователя получены успешно'
      };

      return res.status(200).json(response);
    } catch (error) {
      logger.error('Get user tickets error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении тикетов',
          code: 'GET_TICKETS_ERROR'
        }
      });
    }
  }
}; 