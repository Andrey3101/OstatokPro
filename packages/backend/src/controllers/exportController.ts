import { Request, Response } from 'express';
import { ExportService, ExportOptions } from '../services/exportService';
import { logger } from '../utils/logger';

export const exportController = {
  // Экспорт остатков
  exportInventory: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const companyId = (req as any).user?.companyId;
      const { format = 'excel', includeCalculations = true } = req.query;

      if (!userId || !companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const options: ExportOptions = {
        format: format as 'excel' | 'csv',
        includeCalculations: includeCalculations === 'true'
      };

      logger.info('Exporting inventory', { userId, companyId, options });

      const buffer = await ExportService.exportInventory(userId, companyId, options);
      
      const filename = `inventory_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'csv'}`;
      const contentType = format === 'excel' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      return res.send(buffer);

    } catch (error) {
      logger.error('Export inventory error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при экспорте остатков' }
      });
    }
  },

  // Экспорт товаров
  exportProducts: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const companyId = (req as any).user?.companyId;
      const { format = 'excel', includeCalculations = true } = req.query;

      if (!userId || !companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const options: ExportOptions = {
        format: format as 'excel' | 'csv',
        includeCalculations: includeCalculations === 'true'
      };

      logger.info('Exporting products', { userId, companyId, options });

      const buffer = await ExportService.exportProducts(userId, companyId, options);
      
      const filename = `products_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'csv'}`;
      const contentType = format === 'excel' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      return res.send(buffer);

    } catch (error) {
      logger.error('Export products error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при экспорте товаров' }
      });
    }
  },

  // Экспорт заказов
  exportOrders: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const companyId = (req as any).user?.companyId;
      const { format = 'excel', startDate, endDate } = req.query;

      if (!userId || !companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const options: ExportOptions = {
        format: format as 'excel' | 'csv',
        dateRange: startDate && endDate ? {
          start: new Date(startDate as string),
          end: new Date(endDate as string)
        } : undefined
      };

      logger.info('Exporting orders', { userId, companyId, options });

      const buffer = await ExportService.exportOrders(userId, companyId, options);
      
      const filename = `orders_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'csv'}`;
      const contentType = format === 'excel' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'text/csv';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      return res.send(buffer);

    } catch (error) {
      logger.error('Export orders error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при экспорте заказов' }
      });
    }
  },

  // Создание шаблона для закупки
  createPurchaseTemplate: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const companyId = (req as any).user?.companyId;
      const { lowStockOnly = true } = req.query;

      if (!userId || !companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      logger.info('Creating purchase template', { userId, companyId, lowStockOnly });

      const buffer = await ExportService.createPurchaseTemplate(
        userId, 
        companyId, 
        lowStockOnly === 'true'
      );
      
      const filename = `purchase_template_${new Date().toISOString().split('T')[0]}.xlsx`;
      const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      return res.send(buffer);

    } catch (error) {
      logger.error('Create purchase template error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при создании шаблона закупки' }
      });
    }
  },

  // Создание шаблона для отгрузки
  createShipmentTemplate: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const companyId = (req as any).user?.companyId;
      const { orderIds } = req.body;

      if (!userId || !companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      logger.info('Creating shipment template', { userId, companyId, orderIds });

      const buffer = await ExportService.createShipmentTemplate(
        userId, 
        companyId, 
        orderIds
      );
      
      const filename = `shipment_template_${new Date().toISOString().split('T')[0]}.xlsx`;
      const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      return res.send(buffer);

    } catch (error) {
      logger.error('Create shipment template error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при создании шаблона отгрузки' }
      });
    }
  },

  // Создание шаблона для учёта прибыли
  createProfitTemplate: async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user?.userId;
      const companyId = (req as any).user?.companyId;
      const { startDate, endDate } = req.query;

      if (!userId || !companyId) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const dateRange = startDate && endDate ? {
        start: new Date(startDate as string),
        end: new Date(endDate as string)
      } : undefined;

      logger.info('Creating profit template', { userId, companyId, dateRange });

      const buffer = await ExportService.createProfitTemplate(
        userId, 
        companyId, 
        dateRange
      );
      
      const filename = `profit_template_${new Date().toISOString().split('T')[0]}.xlsx`;
      const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      return res.send(buffer);

    } catch (error) {
      logger.error('Create profit template error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при создании шаблона учёта прибыли' }
      });
    }
  },

  // Получение доступных форматов экспорта
  getExportFormats: async (_req: Request, res: Response) => {
    try {
      return res.status(200).json({
        success: true,
        data: {
          formats: [
            {
              id: 'excel',
              name: 'Excel (.xlsx)',
              description: 'Файл Excel с форматированием и формулами',
              mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            },
            {
              id: 'csv',
              name: 'CSV (.csv)',
              description: 'Простой текстовый файл с разделителями',
              mimeType: 'text/csv'
            }
          ],
          templates: [
            {
              id: 'purchase',
              name: 'Шаблон закупки',
              description: 'Список товаров для закупки с расчётами',
              fields: ['Название товара', 'Артикул', 'Текущий остаток', 'Минимальный остаток', 'Рекомендуемая закупка', 'Закупочная цена', 'Сумма к закупке', 'Приоритет']
            },
            {
              id: 'shipment',
              name: 'Шаблон отгрузки',
              description: 'Список заказов к отгрузке',
              fields: ['Номер заказа', 'Клиент', 'Товар', 'Артикул', 'Количество', 'Адрес доставки', 'Статус']
            },
            {
              id: 'profit',
              name: 'Шаблон учёта прибыли',
              description: 'Детальный анализ прибыльности по заказам',
              fields: ['Дата заказа', 'Номер заказа', 'Товар', 'Количество', 'Цена продажи', 'Закупочная цена', 'Чистая прибыль', 'Маржа (%)']
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Get export formats error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при получении форматов экспорта' }
      });
    }
  }
};
