import ExcelJS from 'exceljs';
import { logger } from '../utils/logger';

import { prisma } from '../database/connection';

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
  static async exportOrders(userId: string, _companyId: string, options: ExportOptions): Promise<Buffer> {
    logger.info('Starting orders export', { userId, options });
    const orders = await prisma.order.findMany({
      where: {
        userId,
        ...(options.dateRange ? { orderedAt: { gte: options.dateRange.start, lte: options.dateRange.end } } : {}),
      },
      orderBy: { orderedAt: 'desc' },
      take: 50_000,
    });
    const exportData = orders.map((o) => ({
      orderNumber: o.externalId ?? o.id,
      marketplace: o.marketplace ?? '',
      scheme: o.scheme ?? '',
      status: o.status,
      totalAmount: o.totalAmount ?? 0,
      currency: o.currency,
      items: Array.isArray(o.items)
        ? (o.items as Array<{ offerId?: string; quantity?: number }>).map((i) => `${i.offerId ?? '?'} × ${i.quantity ?? 1}`).join(', ')
        : '',
      orderedAt: o.orderedAt ?? o.createdAt,
    }));
    return options.format === 'excel' ? this.exportToExcel(exportData, 'Заказы') : this.exportToCSV(exportData, 'orders');
  }

  // Экспорт в Excel (exceljs; пакет xlsx@0.18 с npm не обновляется и содержит уязвимости)
  private static async exportToExcel(data: any[], sheetName: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(sheetName.slice(0, 31));
    const keys = data.length ? Object.keys(data[0]) : [];
    sheet.columns = keys.map((key) => ({ header: key, key, width: Math.min(Math.max(key.length + 2, 12), 50) }));
    data.forEach((row) => sheet.addRow(row));
    const header = sheet.getRow(1);
    header.font = { bold: true };
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6E6FA' } };
    header.alignment = { horizontal: 'center' };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  // Экспорт в CSV (разделитель «;», BOM — корректно открывается в Excel; защита от CSV-инъекций)
  private static exportToCSV(data: any[], _filename: string): Buffer {
    if (data.length === 0) return Buffer.from('\uFEFF', 'utf-8');
    const keys = Object.keys(data[0]);
    const cell = (value: unknown): string => {
      if (value === null || value === undefined) return '';
      let str = value instanceof Date ? value.toISOString() : String(value);
      if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
      return /[";\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const lines = [keys.map((k) => cell(this.getFieldTitle(k))).join(';'), ...data.map((row) => keys.map((k) => cell(row[k])).join(';'))];
    return Buffer.from('\uFEFF' + lines.join('\r\n'), 'utf-8');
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