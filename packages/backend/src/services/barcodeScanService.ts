import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export class BarcodeScanService {
  // Обработка отсканированного штрих-кода
  static async processScannedBarcode(
    barcode: string, 
    sessionId: string, 
    userId: string,
    location?: string,
    quantity: number = 1
  ): Promise<any> {
    try {
      logger.info(`Processing scanned barcode: ${barcode} for session: ${sessionId}`);
      
      // Поиск товара по штрих-коду
      const product = await prisma.product.findFirst({
        where: { userId, barcode }
      });
      
      // Если товар не найден, возвращаем ошибку
      if (!product) {
        logger.warn(`Product not found for barcode: ${barcode}`);
        return {
          success: false,
          barcode,
          message: 'Товар не найден в системе. Создайте товар вручную перед сканированием.',
          product: null,
          errorCode: 'PRODUCT_NOT_FOUND'
        };
      }
      
      // Обновление количества товара в инвентаре
      await this.updateProductInventory(product.id, quantity, userId);
      
      // Обновление сессии сканирования
      const session = await prisma.scanSession.findUnique({
        where: { id: sessionId, userId }
      });
      
      if (session && session.status === 'ACTIVE') {
        const scannedItems = session.scannedItems as any[];
        const newItem = {
          barcode,
          productId: product.id,
          productName: product.name,
          quantity,
          scannedAt: new Date(),
          location
        };
        
        scannedItems.push(newItem);
        
        await prisma.scanSession.update({
          where: { id: sessionId },
          data: { scannedItems }
        });
        
        logger.info(`Added item to scan session: ${product.name} (${quantity})`);
      }
      
      // Обновление остатков (если это приемка)
      if (session?.type === 'RECEIVING') {
        await this.updateInventoryOnReceiving(product.id, quantity, userId);
      }
      
      // Синхронизируем с маркетплейсами для всех типов сканирования
      await this.syncWithMarketplaces(product.id);
      
      return {
        success: true,
        barcode,
        product,
        quantity,
        location,
        message: 'Штрих-код успешно обработан'
      };
      
    } catch (error) {
      logger.error('Error processing scanned barcode:', error);
      throw new Error('Ошибка обработки штрих-кода');
    }
  }
  
  // Обновление остатков при приемке
  private static async updateInventoryOnReceiving(productId: string, quantity: number, userId: string): Promise<void> {
    try {
      const inventory = await prisma.inventory.findUnique({
        where: { productId }
      });
      
      if (inventory) {
        await prisma.inventory.update({
          where: { productId },
          data: {
            quantity: inventory.quantity + quantity,
            availableQuantity: inventory.availableQuantity + quantity,
            lastUpdated: new Date()
          }
        });
      } else {
        await (prisma.inventory as any).create({
          data: {
            productId,
            userId,
            quantity,
            availableQuantity: quantity,
            reservedQuantity: 0
          }
        });
      }
      
      logger.info(`Updated inventory for product ${productId}: +${quantity}`);
    } catch (error) {
      logger.error('Error updating inventory:', error);
    }
  }
  
  // Валидация штрих-кода
  static validateBarcode(barcode: string): boolean {
    // Проверка формата штрих-кода
    if (!barcode || barcode.length < 3) {
      return false;
    }
    
    // Проверка на числовые штрих-коды (EAN, UPC)
    if (/^\d{8,13}$/.test(barcode)) {
      return this.validateEAN(barcode);
    }
    
    // Проверка на алфавитно-цифровые (Code 128, Code 39)
    if (/^[A-Z0-9\-_]{3,20}$/i.test(barcode)) {
      return true;
    }
    
    return false;
  }
  
  // Валидация EAN штрих-кода
  private static validateEAN(barcode: string): boolean {
    if (barcode.length !== 8 && barcode.length !== 13) {
      return false;
    }
    
    // Проверка контрольной суммы
    const digits = barcode.split('').map(Number);
    const checkDigit = digits.pop()!;
    
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
      const value = digits[i] ?? 0;
      sum += value * (i % 2 === 0 ? 1 : 3);
    }
    
    const calculatedCheckDigit = (10 - (sum % 10)) % 10;
    return checkDigit === calculatedCheckDigit;
  }
  
  // Получение статистики сканирования
  static async getScanStatistics(userId: string, period: string = 'today'): Promise<any> {
    try {
      const now = new Date();
      let startDate: Date;
      
      switch (period) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        default:
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      }
      
      const sessions = await prisma.scanSession.findMany({
        where: {
          userId,
          startedAt: { gte: startDate }
        }
      });
      
      let totalScanned = 0;
      let totalProducts = 0;
      const productsCount: Record<string, number> = {};
      
      sessions.forEach((session: any) => {
        const items = session.scannedItems as any[];
        totalScanned += items.length;
        
        items.forEach((item: any) => {
          if (item.productId) {
            productsCount[item.productId] = (productsCount[item.productId] || 0) + item.quantity;
          }
        });
      });
      
      totalProducts = Object.keys(productsCount).length;
      
      return {
        totalSessions: sessions.length,
        totalScanned,
        totalProducts,
        productsCount,
        period
      };
      
    } catch (error) {
      logger.error('Error getting scan statistics:', error);
      throw new Error('Ошибка получения статистики сканирования');
    }
  }
  
  // Экспорт данных сканирования
  static async exportScanData(userId: string, sessionId?: string): Promise<any> {
    try {
      const where: any = { userId };
      if (sessionId) {
        where.id = sessionId;
      }
      
      const sessions = await prisma.scanSession.findMany({
        where,
        include: {
          scanner: true
        },
        orderBy: { startedAt: 'desc' }
      });
      
      return sessions.map((session: any) => ({
        id: session.id,
        type: session.type,
        status: session.status,
        startedAt: session.startedAt,
        completedAt: session.completedAt,
        scanner: session.scanner?.name || 'Не указан',
        scannedItems: session.scannedItems,
        totalItems: (session.scannedItems as any[]).length
      }));
      
    } catch (error) {
      logger.error('Error exporting scan data:', error);
      throw new Error('Ошибка экспорта данных сканирования');
    }
  }

  // Синхронизация с маркетплейсами
  private static async syncWithMarketplaces(productId: string): Promise<void> {
    try {
      // Получаем информацию о товаре и его интеграциях
      const product = await prisma.product.findUnique({
        where: { id: productId },
        include: {
          user: {
            include: {
              marketplaceIntegrations: {
                where: { status: 'ACTIVE' }
              }
            }
          }
        }
      });

      if (!product || !product.user?.marketplaceIntegrations) {
        return;
      }

      // Получаем новые остатки
      const inventory = await prisma.inventory.findUnique({
        where: { productId }
      });

      if (!inventory) {
        return;
      }

      // Синхронизируем с каждым активным маркетплейсом
      for (const integration of product.user.marketplaceIntegrations) {
        try {
          if (integration.apiKey && integration.apiSecret && (product.sku || product.barcode)) {
            await this.updateMarketplaceStock(
              integration.type,
              integration.apiKey,
              integration.apiSecret,
              product.sku || product.barcode || '',
              inventory.quantity,
              (integration as any).campaignId // Передаем campaignId для Yandex.Market
            );
          }

          logger.info(`Stock synced with ${integration.type}`, {
            productId,
            sku: product.sku,
            newQuantity: inventory.quantity
          });
        } catch (error) {
          logger.error(`Failed to sync with ${integration.type}:`, error);
        }
      }
    } catch (error) {
      logger.error('Error syncing with marketplaces:', error);
    }
  }

  // Обновление остатков на конкретном маркетплейсе
  private static async updateMarketplaceStock(
    marketplaceType: string,
    apiKey: string,
    apiSecret: string,
    sku: string,
    quantity: number,
    campaignId?: string
  ): Promise<void> {
    switch (marketplaceType) {
      case 'OZON':
        await this.updateOzonStock(apiKey, apiSecret, sku, quantity);
        break;
      case 'WILDBERRIES':
        await this.updateWildberriesStock(apiKey, apiSecret, sku, quantity);
        break;
      case 'YANDEX_MARKET':
        await this.updateYandexMarketStock(apiKey, apiSecret, sku, quantity, campaignId);
        break;
    }
  }

  // Обновление остатков на Ozon
  private static async updateOzonStock(
    apiKey: string,
    apiSecret: string,
    sku: string,
    quantity: number
  ): Promise<void> {
    if (!apiKey || !apiSecret) {
      throw new Error('Ozon API credentials are required');
    }

    try {
      const { OzonApiService } = await import('./ozonApiService');
      const ozonApi = new OzonApiService({
        clientId: apiKey,
        apiKey: apiSecret
      });

      await ozonApi.updateStocks([{
        offer_id: sku,
        stock: quantity
      }]);
    } catch (error) {
      logger.error('Error updating Ozon stock:', error);
      throw new Error(`Ozon API error: ${error}`);
    }
  }

  // Обновление остатков на Wildberries
  private static async updateWildberriesStock(
    apiKey: string,
    _apiSecret: string,
    sku: string,
    quantity: number
  ): Promise<void> {
    if (!apiKey) {
      throw new Error('Wildberries API key is required');
    }

    const response = await fetch('https://suppliers-api.wildberries.ru/api/v2/stocks', {
      method: 'PUT',
      headers: {
        'Authorization': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([{
        barcode: sku,
        stock: quantity
      }])
    });

    if (!response.ok) {
      throw new Error(`Wildberries API error: ${response.statusText}`);
    }
  }

  // Обновление остатков на Яндекс.Маркет
  private static async updateYandexMarketStock(
    apiKey: string,
    apiSecret: string,
    sku: string,
    quantity: number,
    campaignId?: string
  ): Promise<void> {
    if (!apiKey || !apiSecret) {
      throw new Error('Yandex Market API credentials are required');
    }

    if (!campaignId) {
      throw new Error('Campaign ID is required for Yandex Market stock update');
    }

    try {
      const { YandexMarketApiService } = await import('./yandexMarketApiService');
      const yandexApi = new YandexMarketApiService({
        clientId: apiKey,
        clientSecret: apiSecret
      }, campaignId);

      await yandexApi.updateStocks([{
        sku: sku,
        warehouseId: 1, // ID склада по умолчанию
        items: [{
          type: 'FIT',
          count: quantity
        }]
      }]);
    } catch (error) {
      logger.error('Yandex Market stock update error:', error);
      throw new Error(`Yandex Market API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Обновление количества товара в инвентаре
  private static async updateProductInventory(productId: string, quantity: number, userId: string): Promise<void> {
    try {
      // Проверяем, есть ли уже запись в инвентаре
      const existingInventory = await prisma.inventory.findUnique({
        where: { productId }
      });

      if (existingInventory) {
        // Обновляем существующую запись
        await prisma.inventory.update({
          where: { productId },
          data: {
            quantity: existingInventory.quantity + quantity,
            availableQuantity: existingInventory.availableQuantity + quantity,
            lastUpdated: new Date()
          }
        });
        
        logger.info(`Updated inventory for product ${productId}: +${quantity} units`);
      } else {
        // Создаем новую запись в инвентаре
        await (prisma.inventory as any).create({
          data: {
            productId,
            userId,
            quantity: quantity,
            availableQuantity: quantity,
            reservedQuantity: 0,
            lastUpdated: new Date()
          }
        });
        
        logger.info(`Created inventory for product ${productId}: ${quantity} units`);
      }
    } catch (error) {
      logger.error(`Error updating inventory for product ${productId}:`, error);
      throw error;
    }
  }


  // Печать этикетки для отсканированного товара
  static async printLabelForScannedProduct(
    productId: string,
    userId: string,
    companyId: string,
    templateId?: string
  ): Promise<any> {
    try {
      logger.info(`Printing label for product: ${productId}`);

      // Импортируем сервис печати
      const { LabelPrintService } = await import('./labelPrintService');
      const labelPrintService = new LabelPrintService();

      // Создаем этикетку для товара
      const printJob = await labelPrintService.createProductLabel({
        productId,
        userId,
        companyId,
        templateId
      });

      // Выполняем печать
      const completedJob = await labelPrintService.executePrintJob(printJob.id);

      logger.info(`Label printed successfully for product: ${productId}`, {
        printJobId: completedJob.id
      });

      return {
        success: true,
        message: 'Этикетка успешно напечатана',
        printJob: completedJob
      };
    } catch (error) {
      logger.error('Error printing label for scanned product:', error);
      return {
        success: false,
        message: 'Ошибка печати этикетки',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
} 
