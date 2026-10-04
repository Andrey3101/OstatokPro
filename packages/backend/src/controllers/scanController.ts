import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { BarcodeScanService } from '../services/barcodeScanService';
import { scanSchemas } from '../utils/validationSchemas';
import { AppError, ErrorFactory } from '../utils/errorTypes';
import { cache, CACHE_TTL } from '../utils/cache';
// import { ScanSession, Scanner } from '@prisma/client';

//type ScanSessionType = Awaited<ReturnType<PrismaClient['scanSession']['findMany']>>[0];
//type ScannerType = Awaited<ReturnType<PrismaClient['scanner']['findMany']>>[0];

import { prisma } from '../database/connection';

export const scanController = {
  // Создать новую сессию сканирования
  async createScanSession(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { name, description, warehouseId, type = 'RECEIVING' } = scanSchemas.createSession.parse(req.body);

      if (!name) {
        return res.status(400).json({
          success: false,
          error: { message: 'Session name is required' }
        });
      }

      const session = await prisma.scanSession.create({
        data: {
          companyId: req.user.companyId,
          userId: req.user.userId,
          warehouseId,
          type,
          status: 'ACTIVE',
          notes: description,
          scannedItems: [],
          startedAt: new Date()
        }
      });

      // Инвалидируем кеш сессий сканирования для этой компании
      await cache.invalidateScanCache(req.user.companyId);

      logger.info(`Scan session created: ${session.id}`, {
        userId: req.user.userId,
        sessionId: session.id,
        type,
        companyId: req.user.companyId
      });

      return res.status(201).json({
        success: true,
        data: {
          id: session.id,
          name: session.notes || name,
          type: session.type,
          status: session.status,
          startTime: session.startedAt,
          totalScans: 0,
          createdAt: session.createdAt
        }
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        return res.status(400).json({ success: false, error: { message: 'Некорректные параметры сессии', details: (error as any).issues } });
      }
      logger.error('Create scan session error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получить активные сессии сканирования
  async getScanSessions(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      // Генерируем ключ кеша
      const page = req.query['page'] || 1;
      const limit = req.query['limit'] || 50;
      const status = req.query['status'] || '';
      const cacheKey = `scan_sessions:${req.user.companyId}:${req.user.userId}:${page}:${limit}:${status}`;

      // Пытаемся получить данные из кеша
      const cachedSessions = await cache.get(cacheKey);
      if (cachedSessions) {
        logger.debug('Scan sessions cache hit', { 
          companyId: req.user.companyId, 
          userId: req.user.userId,
          page, 
          limit,
          cacheKey 
        });
        
        return res.status(200).json({
          success: true,
          data: cachedSessions,
          fromCache: true
        });
      }

      // Строим условие для фильтрации
      const where: any = {
        companyId: req.user.companyId,
        userId: req.user.userId
      };

      if (status) {
        where.status = status;
      }

      const sessions = await prisma.scanSession.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: (Number(page) - 1) * Number(limit)
      });

      const formattedSessions = sessions.map((session: any) => ({
        id: session.id,
        name: session.notes || 'Сессия сканирования',
        description: session.notes,
        type: session.type,
        status: session.status,
        startTime: session.startedAt,
        endTime: session.completedAt,
        totalScans: (session.scannedItems as any[]).length,
        createdAt: session.createdAt
      }));

      // Сохраняем в кеш
      await cache.set(cacheKey, formattedSessions, { ttl: CACHE_TTL.SCAN_SESSIONS });

      logger.info(`Retrieved ${formattedSessions.length} scan sessions for company ${req.user.companyId}`, {
        companyId: req.user.companyId,
        userId: req.user.userId,
        total: formattedSessions.length,
        cacheKey
      });

      return res.status(200).json({
        success: true,
        data: formattedSessions,
        fromCache: false
      });
    } catch (error) {
      logger.error('Get scan sessions error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Завершить сессию сканирования
  async completeScanSession(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { id } = req.params;

      const session = await prisma.scanSession.findFirst({
        where: {
          id,
          userId: req.user.userId,
          status: 'ACTIVE'
        }
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          error: { message: 'Active scan session not found' }
        });
      }

      // Инвентаризация: фактические количества становятся остатком
      if (session.type === 'INVENTORY') {
        await BarcodeScanService.completeInventorySession(session.id, req.user.userId);
      }

      const updatedSession = await prisma.scanSession.update({
        where: { id: session.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date()
        }
      });

      // Инвалидируем кеш сессий сканирования для этой компании
      await cache.invalidateScanCache(req.user.companyId, id);

      logger.info(`Scan session completed: ${id}`, {
        userId: req.user.userId,
        sessionId: id,
        companyId: req.user.companyId,
        totalScans: (updatedSession.scannedItems as any[]).length
      });

      return res.status(200).json({
        success: true,
        data: {
          id: updatedSession.id,
          status: updatedSession.status,
          completedAt: updatedSession.completedAt,
          totalScans: (updatedSession.scannedItems as any[]).length
        }
      });
    } catch (error) {
      logger.error('Complete scan session error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Добавить операцию сканирования
  async addScanOperation(req: Request, res: Response) {
    try {
      if (!req.user) {
        throw ErrorFactory.authenticationError('User not authenticated');
      }

      // Валидируем входные данные
      const validatedData = scanSchemas.addScan.parse(req.body);
      const { sessionId, barcode, quantity = 1, location } = validatedData;

      // Обрабатываем штрих-код
      const result = await BarcodeScanService.processScannedBarcode(
        barcode,
        sessionId,
        req.user.userId,
        location,
        quantity
      );

      if (!result.success) {
        return res.status(result.errorCode === 'SESSION_NOT_FOUND' || result.errorCode === 'PRODUCT_NOT_FOUND' ? 404 : 400).json({
          success: false,
          error: { message: result.message, code: result.errorCode }
        });
      }

      return res.status(201).json({
        success: true,
        data: {
          id: `scan_${Date.now()}`,
          scanData: barcode,
          scanType: 'barcode',
          productId: result.product.id,
          productName: result.product.name,
          quantity: result.quantity,
          quantityAfter: result.quantityAfter,
          isMarkingCode: result.isMarkingCode,
          sessionId,
          createdAt: new Date().toISOString()
        }
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.type === 'AUTHENTICATION_ERROR' ? 401 : 400).json({
          success: false,
          error: error.toJSON()
        });
      }

      if (error instanceof Error && error.name === 'ZodError') {
        const zodError = error as any;
        return res.status(400).json({
          success: false,
          error: {
            type: 'VALIDATION_ERROR',
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: zodError.errors
          }
        });
      }

      logger.error('Add scan operation error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Печать этикетки после сканирования
  async printLabelAfterScan(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { productId, templateId } = req.body;

      if (!productId) {
        return res.status(400).json({
          success: false,
          error: { message: 'Product ID is required' }
        });
      }

      logger.info('Print label after scan attempt', {
        userId: req.user.userId,
        productId,
        templateId
      });

      // Используем сервис сканирования для печати этикетки
      const result = await BarcodeScanService.printLabelForScannedProduct(
        productId,
        req.user.userId,
        req.user.companyId,
        templateId
      );

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: { message: result.message }
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Этикетка успешно напечатана',
        data: {
          printJob: result.printJob
        }
      });
    } catch (error) {
      logger.error('Print label after scan error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получить результаты сканирования
  async getScanResults(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const sessions = await prisma.scanSession.findMany({
        where: {
          companyId: req.user.companyId,
          userId: req.user.userId
        },
        orderBy: { createdAt: 'desc' },
        take: 100
      });

      const results: any[] = [];
      
      sessions.forEach((session: any) => {
        const items = session.scannedItems as any[];
        items.forEach((item, index) => {
          results.push({
            id: `${session.id}_${index}`,
            scanData: item.barcode,
            scanType: 'barcode',
            productId: item.productId,
            productName: item.productName || 'Неизвестный товар',
            quantity: item.quantity || 1,
            sessionId: session.id,
            createdAt: item.scannedAt || session.createdAt
          });
        });
      });

      return res.status(200).json({
        success: true,
        data: results
      });
    } catch (error) {
      logger.error('Get scan results error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получить операции сканирования для сессии
  async getScanSessionOperations(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { id } = req.params;

      const session = await prisma.scanSession.findFirst({
        where: {
          id,
          userId: req.user.userId
        }
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          error: { message: 'Scan session not found' }
        });
      }

      const operations = session.scannedItems as any[];

      return res.status(200).json({
        success: true,
        data: { operations }
      });
    } catch (error) {
      logger.error('Get scan session operations error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получить дашборд статистики сканирования
  async getScanDashboard(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      // Получаем статистику сессий
      const totalSessions = await prisma.scanSession.count({
        where: {
          companyId: req.user.companyId,
          userId: req.user.userId
        }
      });

      const activeSessions = await prisma.scanSession.count({
        where: {
          companyId: req.user.companyId,
          userId: req.user.userId,
          status: 'ACTIVE'
        }
      });

      // Получаем общее количество сканов
      const sessions = await prisma.scanSession.findMany({
        where: {
          companyId: req.user.companyId,
          userId: req.user.userId
        },
        select: { scannedItems: true }
      });

      const totalScans = sessions.reduce((total: number, session: any) => {
        return total + (session.scannedItems as any[]).length;
      }, 0);

      // Получаем количество сканеров
      const totalScanners = await prisma.scanner.count({
        where: { userId: req.user.userId }
      });

      return res.status(200).json({
        success: true,
        data: {
          totalSessions,
          activeSessions,
          completedSessions: totalSessions - activeSessions,
          totalScans,
          successfulScans: totalScans, // Пока считаем все успешными
          errorScans: 0,
          totalScanners,
          activeScanners: totalScanners
        }
      });
    } catch (error) {
      logger.error('Get scan dashboard error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получить статистику по сканированию
  async getScanStats(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const stats = await BarcodeScanService.getScanStatistics(req.user.userId);

      return res.status(200).json({
        success: true,
        data: { stats }
      });
    } catch (error) {
      logger.error('Get scan stats error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Удалить результат сканирования
  async deleteScanResult(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({
          success: false,
          error: { message: 'Scan result ID is required' }
        });
      }
      
      // Парсим ID результата (формат: sessionId_index)
      const [sessionId, indexStr] = id.split('_');
      const index = parseInt(indexStr || '0');
      
      if (!sessionId || isNaN(index)) {
        return res.status(400).json({
          success: false,
          error: { message: 'Invalid scan result ID format' }
        });
      }

      // Находим сессию
      const session = await prisma.scanSession.findFirst({
        where: {
          id: sessionId,
          userId: req.user.userId
        }
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          error: { message: 'Scan session not found' }
        });
      }

      // Получаем отсканированные элементы
      const scannedItems = session.scannedItems as any[];
      
      if (index < 0 || index >= scannedItems.length) {
        return res.status(404).json({
          success: false,
          error: { message: 'Scan result not found' }
        });
      }

      // Удаляем элемент из массива
      scannedItems.splice(index, 1);

      // Обновляем сессию
      await prisma.scanSession.update({
        where: { id: sessionId },
        data: { scannedItems }
      });

      logger.info(`Scan result deleted: ${id}`, {
        userId: req.user.userId,
        sessionId,
        index
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Scan result deleted successfully' }
      });
    } catch (error) {
      logger.error('Delete scan result error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Удалить сессию сканирования
  async deleteScanSession(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { id } = req.params;

      const session = await prisma.scanSession.findFirst({
        where: {
          id,
          userId: req.user.userId
        }
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          error: { message: 'Scan session not found' }
        });
      }

      await prisma.scanSession.delete({
        where: { id }
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Scan session deleted' }
      });
    } catch (error) {
      logger.error('Delete scan session error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получить список сканеров
  async getScanners(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const scanners = await prisma.scanner.findMany({
        where: { userId: req.user.userId },
        orderBy: { createdAt: 'desc' }
      });

      const formattedScanners = scanners.map((scanner: any) => ({
        id: scanner.id,
        name: scanner.name,
        type: scanner.type,
        model: scanner.model,
        isActive: scanner.isActive,
        notes: 'Сканер штрих-кодов',
        serialNumber: scanner.id.slice(-8),
        lastCalibration: scanner.updatedAt
      }));

      return res.status(200).json({
        success: true,
        data: formattedScanners
      });
    } catch (error) {
      logger.error('Get scanners error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Удалить сканер
  async deleteScanner(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { id } = req.params;

      const scanner = await prisma.scanner.findFirst({
        where: {
          id,
          userId: req.user.userId
        }
      });

      if (!scanner) {
        return res.status(404).json({
          success: false,
          error: { message: 'Scanner not found' }
        });
      }

      await prisma.scanner.delete({
        where: { id }
      });

      return res.status(200).json({
        success: true,
        data: { message: 'Scanner deleted' }
      });
    } catch (error) {
      logger.error('Delete scanner error:', error);
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

};