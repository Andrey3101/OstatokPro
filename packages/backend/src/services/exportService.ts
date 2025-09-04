import { PrismaClient } from '@prisma/client';
import ExcelJS from 'exceljs';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export interface ExportOptions {
  format: 'excel' | 'csv';
  includeCalculations?: boolean;
  includeInventory?: boolean;
  includeHistory?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export class ExportService {
  /**
   * Экспорт остатков товаров
   */
  static async exportInventory(userId: string, options: ExportOptions): Promise<Buffer> {
    try {
      const products = await prisma.product.findMany({
        where: { userId },
        include: {
          inventory: true
        }
      });

      if (options.format === 'excel') {
        return this.exportToExcel(products, 'inventory', options);
      } else {
        return this.exportToCSV(products, 'inventory', options);
      }
    } catch (error) {
      logger.error('Error exporting inventory:', error);
      throw new Error('Ошибка экспорта остатков');
    }
  }

  /**
   * Экспорт для закупки
   */
  static async exportForProcurement(userId: string, options: ExportOptions): Promise<Buffer> {
    try {
      const products = await prisma.product.findMany({
        where: { 
          userId,
          inventory: {
            some: {
              quantity: { lte: 10 } // Товары с низким остатком
            }
          }
        },
        include: {
          inventory: true
        }
      });

      if (options.format === 'excel') {
        return this.exportToExcel(products, 'procurement', options);
      } else {
        return this.exportToCSV(products, 'procurement', options);
      }
    } catch (error) {
      logger.error('Error exporting for procurement:', error);
      throw new Error('Ошибка экспорта для закупки');
    }
  }

  /**
   * Экспорт для отгрузки
   */
  static async exportForShipment(userId: string, options: ExportOptions): Promise<Buffer> {
    try {
      const products = await prisma.product.findMany({
        where: { 
          userId,
          inventory: {
            some: {
              quantity: { gt: 0 }
            }
          }
        },
        include: {
          inventory: true
        }
      });

      if (options.format === 'excel') {
        return this.exportToExcel(products, 'shipment', options);
      } else {
        return this.exportToCSV(products, 'shipment', options);
      }
    } catch (error) {
      logger.error('Error exporting for shipment:', error);
      throw new Error('Ошибка экспорта для отгрузки');
    }
  }

  /**
   * Экспорт для учета прибыли
   */
  static async exportForProfit(userId: string, options: ExportOptions): Promise<Buffer> {
    try {
      const products = await prisma.product.findMany({
        where: { 
          userId,
          costPrice: { not: null }
        },
        include: {
          inventory: true
        }
      });

      if (options.format === 'excel') {
        return this.exportToExcel(products, 'profit', options);
      } else {
        return this.exportToCSV(products, 'profit', options);
      }
    } catch (error) {
      logger.error('Error exporting for profit:', error);
      throw new Error('Ошибка экспорта для учета прибыли');
    }
  }

  /**
   * Экспорт в Excel
   */
  private static async exportToExcel(products: any[], type: string, options: ExportOptions): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Товары');

    // Заголовки в зависимости от типа экспорта
    const headers = this.getHeadersForType(type, options);
    worksheet.addRow(headers);

    // Стили для заголовков
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Добавление данных
    for (const product of products) {
      const rowData = this.getRowDataForType(product, type, options);
      worksheet.addRow(rowData);
    }

    // Автоматическая ширина колонок
    worksheet.columns.forEach(column => {
      column.width = Math.max(
        column.header?.length || 10,
        ...column.values?.map(v => String(v).length) || []
      ) + 2;
    });

    // Сохранение в буфер
    const data = await workbook.xlsx.writeBuffer();
    const nodeBuffer = data instanceof Buffer ? data : Buffer.from(data as ArrayBuffer);
    return nodeBuffer;
  }

  /**
   * Экспорт в CSV
   */
  private static exportToCSV(products: any[], type: string, options: ExportOptions): Buffer {
    const headers = this.getHeadersForType(type, options);
    const csvRows = [headers.join(',')];

    for (const product of products) {
      const rowData = this.getRowDataForType(product, type, options);
      const csvRow = rowData.map(value => {
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value}"`;
        }
        return value;
      });
      csvRows.push(csvRow.join(','));
    }

    return Buffer.from(csvRows.join('\n'), 'utf-8');
  }

  /**
   * Получение заголовков в зависимости от типа экспорта
   */
  private static getHeadersForType(_type: string, _options: ExportOptions): string[] {
    // TODO: Implement headers for different export types
    return [];
  }

  /**
   * Получение данных строки в зависимости от типа экспорта
   */
  private static getRowDataForType(_product: any, _type: string, _options: ExportOptions): any[] {
    // TODO: Implement row data for different export types
    return [];
  }

  /**
   * Создание шаблона для закупки
   */
  static async createProcurementTemplate(_userId: string): Promise<Buffer> {
    // TODO: Implement procurement template
    return Buffer.from('');
  }

  /**
   * Создание шаблона для отгрузки
   */
  static async createShipmentTemplate(_userId: string): Promise<Buffer> {
    // TODO: Implement shipment template
    return Buffer.from('');
  }

  /**
   * Создание шаблона для учета прибыли
   */
  static async createProfitTemplate(_userId: string): Promise<Buffer> {
    // TODO: Implement profit template
    return Buffer.from('');
  }
} 