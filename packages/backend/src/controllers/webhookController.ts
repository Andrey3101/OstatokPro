import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const webhookController = {
  // ��������� webhook �� Ozon
  ozonWebhook: async (req: Request, res: Response) => {
    try {
      logger.info('Ozon webhook received', { body: req.body });

      const { type, data } = req.body;

      switch (type) {
        case 'order_created':
          await handleOzonOrderCreated(data);
          break;
        case 'order_status_changed':
          await handleOzonOrderStatusChanged(data);
          break;
        case 'stock_updated':
          await handleOzonStockUpdated(data);
          break;
        default:
          logger.warn('Unknown Ozon webhook type', { type });
      }

      res.status(200).json({ success: true });
    } catch (error) {
      logger.error('Error processing Ozon webhook:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  },

  // ��������� webhook �� Wildberries
  wildberriesWebhook: async (req: Request, res: Response) => {
    try {
      logger.info('Wildberries webhook received', { body: req.body });

      const { type, data } = req.body;

      switch (type) {
        case 'order_created':
          await handleWildberriesOrderCreated(data);
          break;
        case 'order_status_changed':
          await handleWildberriesOrderStatusChanged(data);
          break;
        case 'stock_updated':
          await handleWildberriesStockUpdated(data);
          break;
        default:
          logger.warn('Unknown Wildberries webhook type', { type });
      }

      res.status(200).json({ success: true });
    } catch (error) {
      logger.error('Error processing Wildberries webhook:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  },

  // ��������� webhook �� ������.������
  yandexMarketWebhook: async (req: Request, res: Response) => {
    try {
      logger.info('Yandex Market webhook received', { body: req.body });

      const { type, data } = req.body;

      switch (type) {
        case 'order_created':
          await handleYandexMarketOrderCreated(data);
          break;
        case 'order_status_changed':
          await handleYandexMarketOrderStatusChanged(data);
          break;
        case 'stock_updated':
          await handleYandexMarketStockUpdated(data);
          break;
        default:
          logger.warn('Unknown Yandex Market webhook type', { type });
      }

      res.status(200).json({ success: true });
    } catch (error) {
      logger.error('Error processing Yandex Market webhook:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
      });
    }
  }
};

// ����������� ��� Ozon
async function handleOzonOrderCreated(data: any) {
  logger.info('Processing Ozon order created', { orderId: data.order_id });
  
  await prisma.order.create({
    data: {
      userId: 'default-user-id', // Временно используем дефолтный ID
      externalId: data.order_id,
      marketplace: 'OZON',
      status: 'NEW',
      totalAmount: data.total_amount,
      currency: data.currency || 'RUB',
      customerInfo: data.customer_info,
      items: data.items,
      createdAt: new Date()
    }
  });
}

async function handleOzonOrderStatusChanged(data: any) {
  logger.info('Processing Ozon order status changed', { 
    orderId: data.order_id, 
    status: data.status 
  });
  
  await prisma.order.updateMany({
    where: { externalId: data.order_id },
    data: { 
      status: data.status,
      updatedAt: new Date()
    }
  });
}

async function handleOzonStockUpdated(data: any) {
  logger.info('Processing Ozon stock updated', { 
    sku: data.sku, 
    stock: data.stock 
  });
  
  const product = await prisma.product.findFirst({
    where: { sku: data.sku }
  });
  
  if (product) {
    await prisma.inventory.updateMany({
      where: { productId: product.id },
      data: { 
        quantity: data.stock,
        lastUpdated: new Date()
      }
    });
  }
}

// ����������� ��� Wildberries
async function handleWildberriesOrderCreated(data: any) {
  logger.info('Processing Wildberries order created', { orderId: data.order_id });
  
  await prisma.order.create({
    data: {
      userId: 'default-user-id', // Временно используем дефолтный ID
      externalId: data.order_id,
      marketplace: 'WILDBERRIES',
      status: 'NEW',
      totalAmount: data.total_amount,
      currency: 'RUB',
      customerInfo: data.customer_info,
      items: data.items,
      createdAt: new Date()
    }
  });
}

async function handleWildberriesOrderStatusChanged(data: any) {
  logger.info('Processing Wildberries order status changed', { 
    orderId: data.order_id, 
    status: data.status 
  });
  
  await prisma.order.updateMany({
    where: { externalId: data.order_id },
    data: { 
      status: data.status,
      updatedAt: new Date()
    }
  });
}

async function handleWildberriesStockUpdated(data: any) {
  logger.info('Processing Wildberries stock updated', { 
    barcode: data.barcode, 
    stock: data.stock 
  });
  
  const product = await prisma.product.findFirst({
    where: { barcode: data.barcode }
  });
  
  if (product) {
    await prisma.inventory.updateMany({
      where: { productId: product.id },
      data: { 
        quantity: data.stock,
        lastUpdated: new Date()
      }
    });
  }
}

// ����������� ��� ������.������
async function handleYandexMarketOrderCreated(data: any) {
  logger.info('Processing Yandex Market order created', { orderId: data.order_id });
  
  await prisma.order.create({
    data: {
      userId: 'default-user-id', // Временно используем дефолтный ID
      externalId: data.order_id,
      marketplace: 'YANDEX_MARKET',
      status: 'NEW',
      totalAmount: data.total_amount,
      currency: 'RUB',
      customerInfo: data.customer_info,
      items: data.items,
      createdAt: new Date()
    }
  });
}

async function handleYandexMarketOrderStatusChanged(data: any) {
  logger.info('Processing Yandex Market order status changed', { 
    orderId: data.order_id, 
    status: data.status 
  });
  
  await prisma.order.updateMany({
    where: { externalId: data.order_id },
    data: { 
      status: data.status,
      updatedAt: new Date()
    }
  });
}

async function handleYandexMarketStockUpdated(data: any) {
  logger.info('Processing Yandex Market stock updated', { 
    sku: data.sku, 
    stock: data.stock 
  });
  
  const product = await prisma.product.findFirst({
    where: { sku: data.sku }
  });
  
  if (product) {
    await prisma.inventory.updateMany({
      where: { productId: product.id },
      data: { 
        quantity: data.stock,
        lastUpdated: new Date()
      }
    });
  }
}
