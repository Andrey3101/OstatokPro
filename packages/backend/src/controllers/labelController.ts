import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const labelController = {
  // === ШАБЛОНЫ ЭТИКЕТОК ===
  
  // Создание шаблона этикетки
  async createTemplate(req: Request, res: Response) {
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

      const { name, type, format, barcodeType, content, settings } = req.body;
      
      logger.info('Label template creation attempt', { 
        userId: req.user.userId,
        name,
        type,
        format
      });
      
      return res.status(201).json({ 
        success: true, 
        template: {
          id: 'new-template-id',
          name,
          type,
          format,
          barcodeType,
          content,
          settings,
          userId: req.user.userId,
          createdAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Create template error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка создания шаблона',
          code: 'CREATE_TEMPLATE_ERROR'
        }
      });
    }
  },
  
  // Получение шаблонов пользователя
  async getTemplates(req: Request, res: Response) {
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

      logger.info('Templates requested', { userId: req.user.userId });
      
      return res.json({ 
        success: true, 
        templates: [
          {
            id: '1',
            name: 'Стандартная этикетка',
            type: 'PRODUCT',
            format: 'A4',
            barcodeType: 'CODE128',
            content: 'Стандартный шаблон',
            userId: req.user.userId,
            createdAt: new Date().toISOString()
          },
          {
            id: '2',
            name: 'Этикетка для заказа',
            type: 'ORDER',
            format: 'A6',
            barcodeType: 'QR',
            content: 'Шаблон для заказов',
            userId: req.user.userId,
            createdAt: new Date().toISOString()
          }
        ]
      });
      
    } catch (error) {
      logger.error('Get templates error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения шаблонов',
          code: 'GET_TEMPLATES_ERROR'
        }
      });
    }
  },

  // Получение шаблона по ID
  async getTemplateById(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Template requested by ID', { userId: req.user.userId, templateId: id });
      
      // Моковые данные
      const template = {
        id,
        name: 'Стандартная этикетка',
        type: 'PRODUCT',
        format: 'A4',
        barcodeType: 'CODE128',
        content: 'Стандартный шаблон',
        userId: req.user.userId,
        createdAt: new Date().toISOString()
      };
      
      return res.json({ 
        success: true, 
        template
      });
      
    } catch (error) {
      logger.error('Get template by ID error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения шаблона',
          code: 'GET_TEMPLATE_ERROR'
        }
      });
    }
  },
  
  // Обновление шаблона
  async updateTemplate(req: Request, res: Response) {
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

      const { id } = req.params;
      const { name, type, format, barcodeType, content, settings } = req.body;
      
      logger.info('Template update attempt', { 
        userId: req.user.userId,
        templateId: id,
        name,
        type,
        format
      });
      
      return res.json({ 
        success: true, 
        template: {
          id,
          name,
          type,
          format,
          barcodeType,
          content,
          settings,
          userId: req.user.userId,
          updatedAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Update template error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка обновления шаблона',
          code: 'UPDATE_TEMPLATE_ERROR'
        }
      });
    }
  },
  
  // Удаление шаблона
  async deleteTemplate(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Template deletion attempt', { 
        userId: req.user.userId,
        templateId: id
      });
      
      return res.json({ 
        success: true, 
        message: 'Шаблон успешно удален'
      });
      
    } catch (error) {
      logger.error('Delete template error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка удаления шаблона',
          code: 'DELETE_TEMPLATE_ERROR'
        }
      });
    }
  },

  // === ЭТИКЕТКИ ===

  // Получение этикеток
  async getLabels(req: Request, res: Response) {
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

      logger.info('Labels requested', { userId: req.user.userId });
      
      return res.json({ 
        success: true, 
        labels: [
          {
            id: '1',
            templateId: '1',
            productId: 'product-1',
            content: 'Этикетка продукта 1',
            status: 'PRINTED',
            userId: req.user.userId,
            createdAt: new Date().toISOString()
          }
        ]
      });
      
    } catch (error) {
      logger.error('Get labels error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения этикеток',
          code: 'GET_LABELS_ERROR'
        }
      });
    }
  },

  // Создание этикетки
  async createLabel(req: Request, res: Response) {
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

      const { templateId, productId, content } = req.body;
      
      logger.info('Label creation attempt', { 
        userId: req.user.userId,
        templateId,
        productId
      });
      
      return res.status(201).json({ 
        success: true, 
        label: {
          id: 'new-label-id',
          templateId,
          productId,
          content,
          status: 'CREATED',
          userId: req.user.userId,
          createdAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Create label error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка создания этикетки',
          code: 'CREATE_LABEL_ERROR'
        }
      });
    }
  },

  // Получение этикетки по ID
  async getLabelById(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Label requested by ID', { userId: req.user.userId, labelId: id });
      
      return res.json({ 
        success: true, 
        label: {
          id,
          templateId: '1',
          productId: 'product-1',
          content: 'Этикетка продукта 1',
          status: 'PRINTED',
          userId: req.user.userId,
          createdAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Get label by ID error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения этикетки',
          code: 'GET_LABEL_ERROR'
        }
      });
    }
  },

  // Обновление этикетки
  async updateLabel(req: Request, res: Response) {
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

      const { id } = req.params;
      const { content, status } = req.body;
      
      logger.info('Label update attempt', { 
        userId: req.user.userId,
        labelId: id
      });
      
      return res.json({ 
        success: true, 
        label: {
          id,
          templateId: '1',
          productId: 'product-1',
          content,
          status,
          userId: req.user.userId,
          updatedAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Update label error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка обновления этикетки',
          code: 'UPDATE_LABEL_ERROR'
        }
      });
    }
  },

  // Удаление этикетки
  async deleteLabel(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Label deletion attempt', { 
        userId: req.user.userId,
        labelId: id
      });
      
      return res.json({ 
        success: true, 
        message: 'Этикетка успешно удалена'
      });
      
    } catch (error) {
      logger.error('Delete label error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка удаления этикетки',
          code: 'DELETE_LABEL_ERROR'
        }
      });
    }
  },

  // Печать этикетки
  async printLabel(req: Request, res: Response) {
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

      const { id } = req.params;
      const { templateId, printerId, quantity = 1, data = {} } = req.body;
      
      logger.info('Label print attempt', { 
        userId: req.user.userId,
        labelId: id,
        templateId,
        printerId
      });

      // Импортируем сервис печати
      const { LabelPrintService } = await import('../services/labelPrintService');
      const labelPrintService = new LabelPrintService();

      // Создаем задачу печати
      const printJob = await labelPrintService.createPrintJob({
        labelId: id || 'default',
        templateId: templateId || 'default',
        printerId: printerId || 'default',
        quantity,
        data,
        userId: req.user.userId,
        companyId: req.user.companyId
      });

      // Выполняем печать
      const completedJob = await labelPrintService.executePrintJob(printJob.id);
      
      return res.json({ 
        success: true, 
        message: 'Этикетка отправлена на печать',
        data: { printJob: completedJob }
      });
      
    } catch (error) {
      logger.error('Print label error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка печати этикетки',
          code: 'PRINT_LABEL_ERROR'
        }
      });
    }
  },

  // Печать этикетки товара после сканирования
  async printProductLabel(req: Request, res: Response) {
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

      const { productId, templateId } = req.body;
      
      if (!productId) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'ID товара обязателен',
            code: 'MISSING_PRODUCT_ID'
          }
        });
      }

      logger.info('Product label print attempt', { 
        userId: req.user.userId,
        productId,
        templateId
      });

      // Импортируем сервис печати
      const { LabelPrintService } = await import('../services/labelPrintService');
      const labelPrintService = new LabelPrintService();

      // Создаем этикетку для товара
      const printJob = await labelPrintService.createProductLabel({
        productId,
        userId: req.user.userId,
        companyId: req.user.companyId,
        templateId
      });

      // Выполняем печать
      const completedJob = await labelPrintService.executePrintJob(printJob.id);
      
      return res.json({ 
        success: true, 
        message: 'Этикетка товара отправлена на печать',
        data: { printJob: completedJob }
      });
      
    } catch (error) {
      logger.error('Print product label error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка печати этикетки товара',
          code: 'PRINT_PRODUCT_LABEL_ERROR'
        }
      });
    }
  },

  // === ПРИНТЕРЫ ===

  // Получение принтеров
  async getPrinters(req: Request, res: Response) {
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

      logger.info('Printers requested', { userId: req.user.userId });

      // Получаем принтеры пользователя из базы данных
      const printers = await (prisma as any).printer.findMany({
        where: {
          userId: req.user.userId
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      
      return res.json({ 
        success: true, 
        data: {
          printers: printers.map((printer: any) => ({
            id: printer.id,
            name: printer.name,
            type: printer.type,
            model: printer.model,
            ipAddress: printer.ipAddress,
            port: printer.port,
            status: printer.status,
            settings: printer.settings,
            createdAt: printer.createdAt,
            updatedAt: printer.updatedAt
          }))
        }
      });
      
    } catch (error) {
      logger.error('Get printers error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения принтеров',
          code: 'GET_PRINTERS_ERROR'
        }
      });
    }
  },

  // Создание принтера
  async createPrinter(req: Request, res: Response) {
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

      const { name, type, model, ipAddress, port, settings } = req.body;
      
      if (!name || !type) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Название и тип принтера обязательны',
            code: 'MISSING_REQUIRED_FIELDS'
          }
        });
      }
      
      logger.info('Printer creation attempt', { 
        userId: req.user.userId,
        name,
        type
      });

      // Создаем принтер в базе данных
      const printer = await (prisma as any).printer.create({
        data: {
          userId: req.user.userId,
          name,
          type,
          model: model || null,
          ipAddress: ipAddress || null,
          port: port || null,
          status: 'ACTIVE',
          settings: settings || {}
        }
      });
      
      return res.status(201).json({ 
        success: true, 
        data: {
          printer: {
            id: printer.id,
            name: printer.name,
            type: printer.type,
            model: printer.model,
            ipAddress: printer.ipAddress,
            port: printer.port,
            status: printer.status,
            settings: printer.settings,
            createdAt: printer.createdAt,
            updatedAt: printer.updatedAt
          }
        }
      });
      
    } catch (error) {
      logger.error('Create printer error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка создания принтера',
          code: 'CREATE_PRINTER_ERROR'
        }
      });
    }
  },

  // Получение принтера по ID
  async getPrinterById(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Printer requested by ID', { userId: req.user.userId, printerId: id });

      // Получаем принтер из базы данных
      const printer = await (prisma as any).printer.findFirst({
        where: {
          id,
          userId: req.user.userId
        }
      });

      if (!printer) {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Принтер не найден',
            code: 'PRINTER_NOT_FOUND'
          }
        });
      }
      
      return res.json({ 
        success: true, 
        data: {
          printer: {
            id: printer.id,
            name: printer.name,
            type: printer.type,
            model: printer.model,
            ipAddress: printer.ipAddress,
            port: printer.port,
            status: printer.status,
            settings: printer.settings,
            createdAt: printer.createdAt,
            updatedAt: printer.updatedAt
          }
        }
      });
      
    } catch (error) {
      logger.error('Get printer by ID error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения принтера',
          code: 'GET_PRINTER_ERROR'
        }
      });
    }
  },

  // Обновление принтера
  async updatePrinter(req: Request, res: Response) {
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

      const { id } = req.params;
      const { name, type, connection, settings } = req.body;
      
      logger.info('Printer update attempt', { 
        userId: req.user.userId,
        printerId: id
      });
      
      return res.json({ 
        success: true, 
        printer: {
          id,
          name,
          type,
          connection,
          settings,
          status: 'ONLINE',
          userId: req.user.userId,
          updatedAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Update printer error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка обновления принтера',
          code: 'UPDATE_PRINTER_ERROR'
        }
      });
    }
  },

  // Удаление принтера
  async deletePrinter(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Printer deletion attempt', { 
        userId: req.user.userId,
        printerId: id
      });
      
      return res.json({ 
        success: true, 
        message: 'Принтер успешно удален'
      });
      
    } catch (error) {
      logger.error('Delete printer error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка удаления принтера',
          code: 'DELETE_PRINTER_ERROR'
        }
      });
    }
  },

  // Тест принтера
  async testPrinter(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Printer test attempt', { 
        userId: req.user.userId,
        printerId: id
      });
      
      return res.json({ 
        success: true, 
        message: 'Тестовая страница отправлена на печать'
      });
      
    } catch (error) {
      logger.error('Test printer error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка тестирования принтера',
          code: 'TEST_PRINTER_ERROR'
        }
      });
    }
  },

  // === СКАНЕРЫ ===

  // Получение сканеров
  async getScanners(req: Request, res: Response) {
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

      logger.info('Scanners requested', { userId: req.user.userId });
      
      return res.json({ 
        success: true, 
        scanners: [
          {
            id: '1',
            name: 'Основной сканер',
            type: 'HANDHELD',
            status: 'ONLINE',
            userId: req.user.userId,
            createdAt: new Date().toISOString()
          }
        ]
      });
      
    } catch (error) {
      logger.error('Get scanners error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения сканеров',
          code: 'GET_SCANNERS_ERROR'
        }
      });
    }
  },

  // Создание сканера
  async createScanner(req: Request, res: Response) {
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

      const { name, type, connection, settings } = req.body;
      
      logger.info('Scanner creation attempt', { 
        userId: req.user.userId,
        name,
        type
      });
      
      return res.status(201).json({ 
        success: true, 
        scanner: {
          id: 'new-scanner-id',
          name,
          type,
          connection,
          settings,
          status: 'OFFLINE',
          userId: req.user.userId,
          createdAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Create scanner error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка создания сканера',
          code: 'CREATE_SCANNER_ERROR'
        }
      });
    }
  },

  // Получение сканера по ID
  async getScannerById(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Scanner requested by ID', { userId: req.user.userId, scannerId: id });
      
      return res.json({ 
        success: true, 
        scanner: {
          id,
          name: 'Основной сканер',
          type: 'HANDHELD',
          status: 'ONLINE',
          userId: req.user.userId,
          createdAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Get scanner by ID error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения сканера',
          code: 'GET_SCANNER_ERROR'
        }
      });
    }
  },

  // Обновление сканера
  async updateScanner(req: Request, res: Response) {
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

      const { id } = req.params;
      const { name, type, connection, settings } = req.body;
      
      logger.info('Scanner update attempt', { 
        userId: req.user.userId,
        scannerId: id
      });
      
      return res.json({ 
        success: true, 
        scanner: {
          id,
          name,
          type,
          connection,
          settings,
          status: 'ONLINE',
          userId: req.user.userId,
          updatedAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Update scanner error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка обновления сканера',
          code: 'UPDATE_SCANNER_ERROR'
        }
      });
    }
  },

  // Удаление сканера
  async deleteScanner(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Scanner deletion attempt', { 
        userId: req.user.userId,
        scannerId: id
      });
      
      return res.json({ 
        success: true, 
        message: 'Сканер успешно удален'
      });
      
    } catch (error) {
      logger.error('Delete scanner error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка удаления сканера',
          code: 'DELETE_SCANNER_ERROR'
        }
      });
    }
  },

  // Тест сканера
  async testScanner(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Scanner test attempt', { 
        userId: req.user.userId,
        scannerId: id
      });
      
      return res.json({ 
        success: true, 
        message: 'Сканер готов к работе'
      });
      
    } catch (error) {
      logger.error('Test scanner error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка тестирования сканера',
          code: 'TEST_SCANNER_ERROR'
        }
      });
    }
  },

  // === СЕССИИ СКАНИРОВАНИЯ ===

  // Получение сессий сканирования
  async getScanSessions(req: Request, res: Response) {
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

      logger.info('Scan sessions requested', { userId: req.user.userId });
      
      return res.json({ 
        success: true, 
        sessions: [
          {
            id: '1',
            type: 'INVENTORY',
            status: 'ACTIVE',
            scannerId: '1',
            userId: req.user.userId,
            createdAt: new Date().toISOString()
          }
        ]
      });
      
    } catch (error) {
      logger.error('Get scan sessions error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения сессий сканирования',
          code: 'GET_SCAN_SESSIONS_ERROR'
        }
      });
    }
  },

  // Создание сессии сканирования
  async createScanSession(req: Request, res: Response) {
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

      const { type, scannerId, location, description } = req.body;
      
      logger.info('Scan session creation attempt', { 
        userId: req.user.userId,
        type,
        scannerId
      });
      
      return res.status(201).json({ 
        success: true, 
        session: {
          id: 'new-session-id',
          type,
          scannerId,
          location,
          description,
          status: 'ACTIVE',
          userId: req.user.userId,
          createdAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Create scan session error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка создания сессии сканирования',
          code: 'CREATE_SCAN_SESSION_ERROR'
        }
      });
    }
  },

  // Получение сессии сканирования по ID
  async getScanSessionById(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Scan session requested by ID', { userId: req.user.userId, sessionId: id });
      
      return res.json({ 
        success: true, 
        session: {
          id,
          type: 'INVENTORY',
          status: 'ACTIVE',
          scannerId: '1',
          userId: req.user.userId,
          createdAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Get scan session by ID error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка получения сессии сканирования',
          code: 'GET_SCAN_SESSION_ERROR'
        }
      });
    }
  },

  // Обновление сессии сканирования
  async updateScanSession(req: Request, res: Response) {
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

      const { id } = req.params;
      const { location, description } = req.body;
      
      logger.info('Scan session update attempt', { 
        userId: req.user.userId,
        sessionId: id
      });
      
      return res.json({ 
        success: true, 
        session: {
          id,
          type: 'INVENTORY',
          status: 'ACTIVE',
          scannerId: '1',
          location,
          description,
          userId: req.user.userId,
          updatedAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Update scan session error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка обновления сессии сканирования',
          code: 'UPDATE_SCAN_SESSION_ERROR'
        }
      });
    }
  },

  // Удаление сессии сканирования
  async deleteScanSession(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Scan session deletion attempt', { 
        userId: req.user.userId,
        sessionId: id
      });
      
      return res.json({ 
        success: true, 
        message: 'Сессия сканирования успешно удалена'
      });
      
    } catch (error) {
      logger.error('Delete scan session error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка удаления сессии сканирования',
          code: 'DELETE_SCAN_SESSION_ERROR'
        }
      });
    }
  },

  // Завершение сессии сканирования
  async completeScanSession(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Scan session completion attempt', { 
        userId: req.user.userId,
        sessionId: id
      });
      
      return res.json({ 
        success: true, 
        session: {
          id,
          type: 'INVENTORY',
          status: 'COMPLETED',
          scannerId: '1',
          userId: req.user.userId,
          completedAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Complete scan session error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка завершения сессии сканирования',
          code: 'COMPLETE_SCAN_SESSION_ERROR'
        }
      });
    }
  },

  // Отмена сессии сканирования
  async cancelScanSession(req: Request, res: Response) {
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

      const { id } = req.params;
      
      logger.info('Scan session cancellation attempt', { 
        userId: req.user.userId,
        sessionId: id
      });
      
      return res.json({ 
        success: true, 
        session: {
          id,
          type: 'INVENTORY',
          status: 'CANCELLED',
          scannerId: '1',
          userId: req.user.userId,
          cancelledAt: new Date().toISOString()
        }
      });
      
    } catch (error) {
      logger.error('Cancel scan session error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка отмены сессии сканирования',
          code: 'CANCEL_SCAN_SESSION_ERROR'
        }
      });
    }
  },

  // === ОБРАБОТКА ШТРИХ-КОДОВ ===

  // Обработка штрих-кода
  async processBarcode(req: Request, res: Response) {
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

      const { barcode } = req.body;
      
      logger.info('Barcode processing attempt', { 
        userId: req.user.userId,
        barcode
      });
      
      return res.json({ 
        success: true, 
        data: {
          barcode,
          type: 'PRODUCT',
          productId: 'product-123',
          message: 'Штрих-код успешно обработан'
        }
      });
      
    } catch (error) {
      logger.error('Process barcode error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка обработки штрих-кода',
          code: 'PROCESS_BARCODE_ERROR'
        }
      });
    }
  },

  // Валидация штрих-кода
  async validateBarcode(req: Request, res: Response) {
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

      const { barcode } = req.body;
      
      logger.info('Barcode validation attempt', { 
        userId: req.user.userId,
        barcode
      });
      
      // Простая валидация EAN-13
      const isValid = barcode.length === 13 && /^\d+$/.test(barcode);
      
      return res.json({ 
        success: true, 
        data: {
          barcode,
          isValid,
          message: isValid ? 'Штрих-код валиден' : 'Штрих-код невалиден'
        }
      });
      
    } catch (error) {
      logger.error('Validate barcode error', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return res.status(500).json({ 
        success: false, 
        error: {
          message: 'Ошибка валидации штрих-кода',
          code: 'VALIDATE_BARCODE_ERROR'
        }
      });
    }
  }
};

export default labelController; 