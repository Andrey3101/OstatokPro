import { Request, Response } from 'express';
import { logger } from '../utils/logger';

export const customersController = {
  // Получение списка клиентов
  getCustomers: async (req: Request, res: Response) => {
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

      logger.info('Customers list requested', { userId: req.user.userId });

      return res.status(200).json({
        success: true,
        data: {
          customers: [
            {
              id: '1',
              name: 'Иван Иванов',
              email: 'ivan@example.com',
              phone: '+79001234567',
              company: 'ООО "Технологии"',
              status: 'active',
              totalOrders: 15,
              totalSpent: 45000,
              lastOrderDate: new Date(Date.now() - 86400000).toISOString(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            },
            {
              id: '2',
              name: 'Петр Петров',
              email: 'petr@example.com',
              phone: '+79009876543',
              company: 'ИП Петров',
              status: 'active',
              totalOrders: 8,
              totalSpent: 23000,
              lastOrderDate: new Date(Date.now() - 172800000).toISOString(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            },
            {
              id: '3',
              name: 'Анна Сидорова',
              email: 'anna@example.com',
              phone: '+79005554433',
              company: 'ООО "Инновации"',
              status: 'inactive',
              totalOrders: 3,
              totalSpent: 12000,
              lastOrderDate: new Date(Date.now() - 259200000).toISOString(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          ],
          total: 3,
          page: 1,
          limit: 20
        }
      });
    } catch (error) {
      logger.error('Get customers error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении клиентов',
          code: 'CUSTOMERS_ERROR'
        }
      });
    }
  },

  // Получение клиента по ID
  getCustomerById: async (req: Request, res: Response) => {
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

      const customerId = req.params['id'];

      logger.info('Customer requested', { userId: req.user.userId, customerId });

      return res.status(200).json({
        success: true,
        data: {
          customer: {
            id: customerId,
            name: 'Иван Иванов',
            email: 'ivan@example.com',
            phone: '+79001234567',
            company: 'ООО "Технологии"',
            status: 'active',
            totalOrders: 15,
            totalSpent: 45000,
            lastOrderDate: new Date(Date.now() - 86400000).toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            orders: [
              {
                id: '1',
                orderNumber: 'ORD001',
                status: 'delivered',
                totalAmount: 3000,
                orderDate: new Date(Date.now() - 86400000).toISOString()
              },
              {
                id: '2',
                orderNumber: 'ORD002',
                status: 'processing',
                totalAmount: 1500,
                orderDate: new Date(Date.now() - 172800000).toISOString()
              }
            ]
          }
        }
      });
    } catch (error) {
      logger.error('Get customer error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении клиента',
          code: 'CUSTOMER_ERROR'
        }
      });
    }
  },

  // Создание нового клиента
  createCustomer: async (req: Request, res: Response) => {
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

      const { name, email, phone, company } = req.body;

      logger.info('Customer creation attempt', { 
        userId: req.user.userId,
        name,
        email
      });

      return res.status(201).json({
        success: true,
        data: {
          customer: {
            id: 'new-customer-id',
            name,
            email,
            phone,
            company,
            status: 'active',
            totalOrders: 0,
            totalSpent: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Create customer error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при создании клиента',
          code: 'CREATE_CUSTOMER_ERROR'
        }
      });
    }
  },

  // Обновление клиента
  updateCustomer: async (req: Request, res: Response) => {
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

      const customerId = req.params['id'];
      const updateData = req.body;

      logger.info('Customer update attempt', { 
        userId: req.user.userId,
        customerId,
        updateData
      });

      return res.status(200).json({
        success: true,
        data: {
          customer: {
            id: customerId,
            ...updateData,
            updatedAt: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Update customer error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при обновлении клиента',
          code: 'UPDATE_CUSTOMER_ERROR'
        }
      });
    }
  },

  // Удаление клиента
  deleteCustomer: async (req: Request, res: Response) => {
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

      const customerId = req.params['id'];

      logger.info('Customer deletion attempt', { 
        userId: req.user.userId,
        customerId
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Клиент успешно удален' }
      });
    } catch (error) {
      logger.error('Delete customer error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при удалении клиента',
          code: 'DELETE_CUSTOMER_ERROR'
        }
      });
    }
  },

  // Получение статистики клиентов
  getCustomerStats: async (req: Request, res: Response) => {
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

      logger.info('Customer stats requested', { userId: req.user.userId });

      return res.status(200).json({
        success: true,
        data: {
          stats: {
            totalCustomers: 150,
            activeCustomers: 120,
            newCustomersThisMonth: 25,
            averageOrderValue: 2800,
            topCustomers: [
              {
                id: '1',
                name: 'Иван Иванов',
                totalSpent: 45000,
                totalOrders: 15
              },
              {
                id: '2',
                name: 'Петр Петров',
                totalSpent: 23000,
                totalOrders: 8
              }
            ]
          }
        }
      });
    } catch (error) {
      logger.error('Get customer stats error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(500).json({
        success: false,
        error: {
          message: 'Ошибка при получении статистики клиентов',
          code: 'CUSTOMER_STATS_ERROR'
        }
      });
    }
  }
};

export default customersController; 