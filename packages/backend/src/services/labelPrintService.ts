import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

// Интерфейс для задачи печати (упрощенная версия)
interface PrintJob {
  id: string;
  labelId: string;
  templateId: string;
  printerId: string;
  status: 'PENDING' | 'PRINTING' | 'COMPLETED' | 'FAILED';
  quantity: number;
  data: Record<string, any>;
  userId: string;
  companyId: string;
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  errorMessage?: string;
}

export class LabelPrintService {
  /**
   * Создает задачу печати этикетки
   */
  async createPrintJob(data: {
    labelId: string;
    templateId: string;
    printerId: string;
    quantity: number;
    data: Record<string, any>;
    userId: string;
    companyId: string;
  }): Promise<PrintJob> {
    try {
      // Проверяем, что принтер существует и активен
      const printer = await (prisma as any).printer.findFirst({
        where: {
          id: data.printerId,
          status: 'ACTIVE',
          userId: data.userId
        }
      });

      if (!printer) {
        throw new Error('Принтер не найден или неактивен');
      }

      // Создаем упрощенную задачу печати (без сохранения в БД)
      const printJob: PrintJob = {
        id: `print_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        labelId: data.labelId,
        templateId: data.templateId,
        printerId: data.printerId,
        status: 'PENDING',
        quantity: data.quantity,
        data: data.data,
        userId: data.userId,
        companyId: data.companyId,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      logger.info('Print job created', {
        printJobId: printJob.id,
        userId: data.userId,
        printerId: data.printerId,
        printerName: printer.name
      });

      return printJob;
    } catch (error) {
      logger.error('Create print job error:', error);
      throw error;
    }
  }

  /**
   * Выполняет печать этикетки
   */
  async executePrintJob(printJobId: string): Promise<PrintJob> {
    try {
      // Симулируем процесс печати
      await this.simulatePrinting(printJobId);

      // Создаем завершенную задачу печати
      const completedJob: PrintJob = {
        id: printJobId,
        labelId: 'product-label',
        templateId: 'default',
        printerId: 'default',
        status: 'COMPLETED',
        quantity: 1,
        data: {},
        userId: 'user',
        companyId: 'company',
        createdAt: new Date(),
        updatedAt: new Date(),
        startedAt: new Date(),
        completedAt: new Date()
      };

      logger.info('Print job completed', {
        printJobId,
        status: 'COMPLETED'
      });

      return completedJob;
    } catch (error) {
      logger.error('Print job failed:', error);
      throw error;
    }
  }

  /**
   * Симулирует процесс печати (для демонстрации)
   */
  private async simulatePrinting(printJobId: string): Promise<void> {
    // Симулируем задержку печати
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    logger.info('Simulated printing completed', { printJobId });
  }

  /**
   * Создает этикетку для товара
   */
  async createProductLabel(data: {
    productId: string;
    userId: string;
    companyId: string;
    templateId?: string;
  }): Promise<PrintJob> {
    try {
      // Получаем информацию о товаре
      const product = await (prisma.product as any).findFirst({
        where: {
          id: data.productId,
          user: {
            companyId: data.companyId
          }
        },
        include: {
          inventory: true
        }
      });

      if (!product) {
        throw new Error('Товар не найден');
      }

      // Создаем данные для этикетки
      const labelData = {
        productName: product.name,
        sku: product.sku,
        barcode: product.barcode,
        costPrice: (product as any).costPrice,
        quantity: (product as any).inventory?.quantity || 0,
        availableQuantity: (product as any).inventory?.availableQuantity || 0
      };

      // Получаем принтер по умолчанию для пользователя
      const printer = await (prisma as any).printer.findFirst({
        where: {
          userId: data.userId,
          status: 'ACTIVE'
        }
      });

      if (!printer) {
        throw new Error('Принтер не найден. Пожалуйста, добавьте принтер в настройках.');
      }

      // Создаем задачу печати
      return await this.createPrintJob({
        labelId: 'product-label',
        templateId: data.templateId || 'default',
        printerId: printer.id,
        quantity: 1,
        data: labelData,
        userId: data.userId,
        companyId: data.companyId
      });
    } catch (error) {
      logger.error('Create product label error:', error);
      throw error;
    }
  }
} 