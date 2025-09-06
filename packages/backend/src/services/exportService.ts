import * as XLSX from 'xlsx';
import * as csvWriter from 'csv-writer';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export interface ExportOptions {
  format: 'excel' | 'csv';
  includeImages?: boolean;
  includeCalculations?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface InventoryExportData {
  id: string;
  productName: string;
  sku: string;
  barcode?: string;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  minStock: number;
  maxStock?: number;
  location?: string;
  unit: string;
  costPrice?: number;
  sellingPrice?: number;
  profitMargin?: number;
  netProfit?: number;
  lastUpdated: string;
}

export interface ProductExportData {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  description?: string;
  category?: string;
  brand?: string;
  costPrice?: number;
  sellingPrice?: number;
  marketplaceCommission?: number;
  packagingCost?: number;
  shippingCost?: number;
  totalCost?: number;
  recommendedPrice?: number;
  profitMargin?: number;
  netProfit?: number;
  status: string;
  createdAt: string;
}

export interface OrderExportData {
  id: string;
  orderNumber: string;
  customerName?: string;
  customerEmail?: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  shippingAddress?: string;
  items: Array<{
    productName: string;
    sku: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  createdAt: string;
}

export class ExportService {
  // Экспорт остатков
  static async exportInventory(
    userId: string,
    companyId: string,
    options: ExportOptions
  ): Promise<Buffer> {
    try {
      logger.info('Starting inventory export', { userId, companyId, options });

      // Получаем данные остатков
      const inventory = await (prisma.inventory as any).findMany({
        where: { 
          userId: {
            in: await (prisma.user as any).findMany({
              where: { companyId },
              select: { id: true }
            }).then((users: any) => users.map((u: any) => u.id))
          }
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              barcode: true,
              costPrice: true,
              sellingPrice: true,
              marketplaceCommission: true,
              packagingCost: true,
              shippingCost: true
            }
          }
        },
        orderBy: {
          lastUpdated: 'desc'
        }
      });

      // Форматируем данные для экспорта
      const exportData: InventoryExportData[] = inventory.map((item: any) => {
        const product = item.product;
        const costPrice = product?.costPrice || 0;
        const sellingPrice = product?.sellingPrice || 0;
        const commission = product?.marketplaceCommission || 0;
        const packagingCost = product?.packagingCost || 0;
        const shippingCost = product?.shippingCost || 0;
        
        const totalCost = costPrice + packagingCost + shippingCost;
        const profitMargin = sellingPrice > 0 ? ((sellingPrice - totalCost) / sellingPrice) * 100 : 0;
        const netProfit = sellingPrice - totalCost - (sellingPrice * commission / 100);

        return {
          id: item.id,
          productName: product?.name || 'Неизвестный товар',
          sku: product?.sku || '',
          barcode: product?.barcode || '',
          currentStock: item.quantity || 0,
          reservedStock: item.reservedQuantity || 0,
          availableStock: (item.quantity || 0) - (item.reservedQuantity || 0),
          minStock: item.minQuantity || 0,
          maxStock: item.maxQuantity || null,
          location: item.location || '',
          unit: item.unit || 'шт',
          costPrice,
          sellingPrice,
          profitMargin: Math.round(profitMargin * 100) / 100,
          netProfit: Math.round(netProfit * 100) / 100,
          lastUpdated: item.lastUpdated?.toISOString() || new Date().toISOString()
        };
      });

      if (options.format === 'excel') {
        return this.exportToExcel(exportData, 'Остатки товаров');
      } else {
        return this.exportToCSV(exportData, 'inventory');
      }

    } catch (error) {
      logger.error('Inventory export error:', error);
      throw new Error('Ошибка при экспорте остатков');
    }
  }

  // Экспорт товаров
  static async exportProducts(
    userId: string,
    companyId: string,
    options: ExportOptions
  ): Promise<Buffer> {
    try {
      logger.info('Starting products export', { userId, companyId, options });

      const products = await (prisma.product as any).findMany({
        where: { 
          companyId
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      const exportData: ProductExportData[] = products.map((product: any) => {
        const costPrice = product.costPrice || 0;
        const sellingPrice = product.sellingPrice || 0;
        const commission = product.marketplaceCommission || 0;
        const packagingCost = product.packagingCost || 0;
        const shippingCost = product.shippingCost || 0;
        
        const totalCost = costPrice + packagingCost + shippingCost;
        const profitMargin = sellingPrice > 0 ? ((sellingPrice - totalCost) / sellingPrice) * 100 : 0;
        const netProfit = sellingPrice - totalCost - (sellingPrice * commission / 100);
        const recommendedPrice = this.calculateRecommendedPrice(costPrice, commission, packagingCost, shippingCost);

        return {
          id: product.id,
          name: product.name || '',
          sku: product.sku || '',
          barcode: product.barcode || '',
          description: product.description || '',
          category: product.category || '',
          brand: product.brand || '',
          costPrice,
          sellingPrice,
          marketplaceCommission: commission,
          packagingCost,
          shippingCost,
          totalCost,
          recommendedPrice,
          profitMargin: Math.round(profitMargin * 100) / 100,
          netProfit: Math.round(netProfit * 100) / 100,
          status: product.status || 'ACTIVE',
          createdAt: product.createdAt?.toISOString() || new Date().toISOString()
        };
      });

      if (options.format === 'excel') {
        return this.exportToExcel(exportData, 'Товары');
      } else {
        return this.exportToCSV(exportData, 'products');
      }

    } catch (error) {
      logger.error('Products export error:', error);
      throw new Error('Ошибка при экспорте товаров');
    }
  }

  // Экспорт заказов
  static async exportOrders(
    userId: string,
    companyId: string,
    options: ExportOptions
  ): Promise<Buffer> {
    try {
      logger.info('Starting orders export', { userId, companyId, options });

      const whereClause: any = {
        companyId
      };

      if (options.dateRange) {
        whereClause.createdAt = {
          gte: options.dateRange.start,
          lte: options.dateRange.end
        };
      }

      const orders = await (prisma.order as any).findMany({
        where: whereClause,
        include: {
          customer: {
            select: {
              name: true,
              email: true
            }
          },
          items: {
        include: {
              product: {
                select: {
                  name: true,
                  sku: true
                }
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      const exportData: OrderExportData[] = orders.map((order: any) => ({
        id: order.id,
        orderNumber: order.orderNumber || '',
        customerName: order.customer?.name || '',
        customerEmail: order.customer?.email || '',
        totalAmount: order.totalAmount || 0,
        status: order.status || '',
        paymentStatus: order.paymentStatus || '',
        shippingAddress: order.shippingAddress || '',
        items: order.items?.map((item: any) => ({
          productName: item.product?.name || '',
          sku: item.product?.sku || '',
          quantity: item.quantity || 0,
          price: item.price || 0,
          total: (item.quantity || 0) * (item.price || 0)
        })) || [],
        createdAt: order.createdAt?.toISOString() || new Date().toISOString()
      }));

      if (options.format === 'excel') {
        return this.exportToExcel(exportData, 'Заказы');
      } else {
        return this.exportToCSV(exportData, 'orders');
      }

    } catch (error) {
      logger.error('Orders export error:', error);
      throw new Error('Ошибка при экспорте заказов');
    }
  }

  // Экспорт в Excel
  private static exportToExcel(data: any[], sheetName: string): Buffer {
    try {
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
      
      // Добавляем форматирование
      const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
      
      // Форматируем заголовки
      for (let col = range.s.c; col <= range.e.c; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
        if (worksheet[cellAddress]) {
          worksheet[cellAddress].s = {
            font: { bold: true },
            fill: { fgColor: { rgb: 'E6E6FA' } },
            alignment: { horizontal: 'center' }
          };
        }
      }

      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      return Buffer.from(buffer);
    } catch (error) {
      logger.error('Excel export error:', error);
      throw new Error('Ошибка при создании Excel файла');
    }
  }

  // Экспорт в CSV
  private static exportToCSV(data: any[], _filename: string): Buffer {
    try {
      if (data.length === 0) {
        return Buffer.from('');
      }

      const headers = Object.keys(data[0]).map(key => ({
        id: key,
        title: this.getFieldTitle(key)
      }));

      // Создаем CSV writer (не используется, но нужен для типов)
      void csvWriter.createObjectCsvWriter({
        path: 'temp.csv',
        header: headers
      });

      // Создаем CSV строку вручную
      let csvContent = headers.map(h => h.title).join(',') + '\n';
      
      data.forEach(row => {
        const values = headers.map(header => {
          const value = row[header.id];
          if (value === null || value === undefined) return '';
        if (typeof value === 'string' && value.includes(',')) {
            return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      });
        csvContent += values.join(',') + '\n';
      });

      return Buffer.from(csvContent, 'utf-8');
    } catch (error) {
      logger.error('CSV export error:', error);
      throw new Error('Ошибка при создании CSV файла');
    }
  }

  // Получение заголовков полей
  private static getFieldTitle(field: string): string {
    const titles: Record<string, string> = {
      id: 'ID',
      productName: 'Название товара',
      sku: 'Артикул',
      barcode: 'Штрих-код',
      currentStock: 'Текущий остаток',
      reservedStock: 'Резерв',
      availableStock: 'Доступный остаток',
      minStock: 'Минимальный остаток',
      maxStock: 'Максимальный остаток',
      location: 'Местоположение',
      unit: 'Единица измерения',
      costPrice: 'Закупочная цена',
      sellingPrice: 'Цена продажи',
      profitMargin: 'Маржа (%)',
      netProfit: 'Чистая прибыль',
      lastUpdated: 'Последнее обновление',
      name: 'Название',
      description: 'Описание',
      category: 'Категория',
      brand: 'Бренд',
      marketplaceCommission: 'Комиссия маркетплейса (%)',
      packagingCost: 'Стоимость упаковки',
      shippingCost: 'Стоимость доставки',
      totalCost: 'Общая себестоимость',
      recommendedPrice: 'Рекомендуемая цена',
      status: 'Статус',
      createdAt: 'Дата создания',
      orderNumber: 'Номер заказа',
      customerName: 'Имя клиента',
      customerEmail: 'Email клиента',
      totalAmount: 'Общая сумма',
      paymentStatus: 'Статус оплаты',
      shippingAddress: 'Адрес доставки'
    };

    return titles[field] || field;
  }

  // Расчёт рекомендуемой цены
  private static calculateRecommendedPrice(
    costPrice: number,
    commission: number,
    packagingCost: number,
    shippingCost: number,
    targetMargin: number = 30
  ): number {
    const totalCost = costPrice + packagingCost + shippingCost;
    const recommendedPrice = totalCost / (1 - (commission / 100) - (targetMargin / 100));
    return Math.round(recommendedPrice * 100) / 100;
  }

  // Создание шаблона для закупки
  static async createPurchaseTemplate(
    userId: string,
    companyId: string,
    lowStockOnly: boolean = true
  ): Promise<Buffer> {
    try {
      logger.info('Creating purchase template', { userId, companyId, lowStockOnly });

      const whereClause: any = {
        userId: {
          in: await (prisma.user as any).findMany({
            where: { companyId },
            select: { id: true }
          }).then((users: any) => users.map((u: any) => u.id))
        }
      };

      if (lowStockOnly) {
        whereClause.quantity = {
          lte: await (prisma.inventory as any).findMany({
            where: whereClause,
            select: { minQuantity: true }
          }).then((items: any) => Math.min(...items.map((item: any) => item.minQuantity || 0)))
        };
      }

      const inventory = await (prisma.inventory as any).findMany({
        where: whereClause,
        include: {
          product: {
            select: {
              name: true,
              sku: true,
              costPrice: true,
              minQuantity: true
            }
          }
        }
      });

      const templateData = inventory.map((item: any) => ({
        'Название товара': item.product?.name || '',
        'Артикул': item.product?.sku || '',
        'Текущий остаток': item.quantity || 0,
        'Минимальный остаток': item.product?.minQuantity || 0,
        'Рекомендуемая закупка': Math.max(0, (item.product?.minQuantity || 0) - (item.quantity || 0)),
        'Закупочная цена': item.product?.costPrice || 0,
        'Сумма к закупке': Math.max(0, (item.product?.minQuantity || 0) - (item.quantity || 0)) * (item.product?.costPrice || 0),
        'Приоритет': (item.quantity || 0) <= (item.product?.minQuantity || 0) ? 'Высокий' : 'Средний'
      }));

      return this.exportToExcel(templateData, 'Шаблон закупки');
    } catch (error) {
      logger.error('Purchase template creation error:', error);
      throw new Error('Ошибка при создании шаблона закупки');
    }
  }

  // Создание шаблона для отгрузки
  static async createShipmentTemplate(
    userId: string,
    companyId: string,
    orderIds?: string[]
  ): Promise<Buffer> {
    try {
      logger.info('Creating shipment template', { userId, companyId, orderIds });

      const whereClause: any = {
        companyId,
        status: 'PENDING_SHIPMENT'
      };

      if (orderIds && orderIds.length > 0) {
        whereClause.id = { in: orderIds };
      }

      const orders = await (prisma.order as any).findMany({
        where: whereClause,
        include: {
          customer: {
            select: {
              name: true,
              email: true,
              phone: true
            }
          },
          items: {
            include: {
              product: {
                select: {
                  name: true,
                  sku: true,
                  barcode: true
                }
              }
            }
          }
        }
      });

      const templateData = orders.flatMap((order: any) => 
        order.items?.map((item: any) => ({
          'Номер заказа': order.orderNumber || '',
          'Клиент': order.customer?.name || '',
          'Email': order.customer?.email || '',
          'Телефон': order.customer?.phone || '',
          'Товар': item.product?.name || '',
          'Артикул': item.product?.sku || '',
          'Штрих-код': item.product?.barcode || '',
          'Количество': item.quantity || 0,
          'Адрес доставки': order.shippingAddress || '',
          'Статус': 'К отгрузке',
          'Дата заказа': order.createdAt?.toISOString().split('T')[0] || ''
        })) || []
      );

      return this.exportToExcel(templateData, 'Шаблон отгрузки');
    } catch (error) {
      logger.error('Shipment template creation error:', error);
      throw new Error('Ошибка при создании шаблона отгрузки');
    }
  }

  // Создание шаблона для учёта прибыли
  static async createProfitTemplate(
    userId: string,
    companyId: string,
    dateRange?: { start: Date; end: Date }
  ): Promise<Buffer> {
    try {
      logger.info('Creating profit template', { userId, companyId, dateRange });

      const whereClause: any = {
        companyId
      };

      if (dateRange) {
        whereClause.createdAt = {
          gte: dateRange.start,
          lte: dateRange.end
        };
      }

      const orders = await (prisma.order as any).findMany({
        where: whereClause,
        include: {
          items: {
            include: {
              product: {
                select: {
                  name: true,
                  sku: true,
                  costPrice: true,
                  marketplaceCommission: true,
                  packagingCost: true,
                  shippingCost: true
                }
              }
            }
          }
        }
      });

      const profitData = orders.flatMap((order: any) =>
        order.items?.map((item: any) => {
          const product = item.product;
          const costPrice = product?.costPrice || 0;
          const sellingPrice = item.price || 0;
          const commission = product?.marketplaceCommission || 0;
          const packagingCost = product?.packagingCost || 0;
          const shippingCost = product?.shippingCost || 0;
          
          const totalCost = costPrice + packagingCost + shippingCost;
          const commissionAmount = sellingPrice * (commission / 100);
          const grossProfit = sellingPrice - totalCost;
          const netProfit = grossProfit - commissionAmount;
          const profitMargin = sellingPrice > 0 ? (netProfit / sellingPrice) * 100 : 0;

          return {
            'Дата заказа': order.createdAt?.toISOString().split('T')[0] || '',
            'Номер заказа': order.orderNumber || '',
            'Товар': product?.name || '',
            'Артикул': product?.sku || '',
            'Количество': item.quantity || 0,
            'Цена продажи': sellingPrice,
            'Закупочная цена': costPrice,
            'Упаковка': packagingCost,
            'Доставка': shippingCost,
            'Общая себестоимость': totalCost,
            'Комиссия маркетплейса': commissionAmount,
            'Валовая прибыль': grossProfit,
            'Чистая прибыль': netProfit,
            'Маржа (%)': Math.round(profitMargin * 100) / 100
          };
        }) || []
      );

      return this.exportToExcel(profitData, 'Учёт прибыли');
    } catch (error) {
      logger.error('Profit template creation error:', error);
      throw new Error('Ошибка при создании шаблона учёта прибыли');
    }
  }
} 