import { Request, Response } from 'express';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';

export class SystemController {
  // Получить общий статус системы
  async getSystemHealth(__req: Request, res: Response): Promise<void> {
    try {
      const companyId = __req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      // Получаем статус всех сервисов
      const services = await this.fetchServicesStatus(companyId);
      const performance = await this.getSystemPerformance();
      const warnings = await this.getSystemWarnings(companyId);

      // Определяем общий статус
      const overallStatus = this.calculateOverallStatus(services);

      const systemStatus = {
        id: `system-${companyId}`,
        overallStatus,
        services,
        performance,
        warnings,
        lastCheck: new Date().toISOString(),
        companyId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const response: ApiResponse = {
        success: true,
        data: systemStatus
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting system health:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить детальный статус системы
  async getDetailedSystemStatus(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const detailedStatus = {
        id: `detailed-${companyId}`,
        activeProcesses: await this.getActiveProcesses(companyId),
        database: await this.getDatabaseStatus(companyId),
        externalApis: await this.getExternalApisStatus(companyId),
        logs: await this.getLogStatus(companyId),
        companyId,
        lastCheck: new Date().toISOString()
      };

      const response: ApiResponse = {
        success: true,
        data: detailedStatus
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting detailed system status:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить метрики производительности
  async getPerformanceMetrics(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const filter = _req.query as any;
      const metrics = await this.getSystemMetrics(companyId, filter);

      const response: ApiResponse = {
        success: true,
        data: metrics
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting performance metrics:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить статус сервисов
  async getServicesStatus(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const servicesStatus = {
        webServices: await this.getWebServicesStatus(companyId),
        databases: await this.getDatabasesStatus(companyId),
        externalApis: await this.getExternalApisServiceStatus(companyId),
        mobileServices: await this.getMobileServicesStatus(companyId),
        companyId
      };

      const response: ApiResponse = {
        success: true,
        data: servicesStatus
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting services status:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить активные алерты
  async getActiveAlerts(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const alerts = await this.getSystemAlerts(companyId);

      const response: ApiResponse = {
        success: true,
        data: alerts
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting active alerts:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить статистику времени работы
  async getUptimeStats(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const uptimeStats = await this.getSystemUptime(companyId);

      const response: ApiResponse = {
        success: true,
        data: uptimeStats
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting uptime stats:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить недавние ошибки
  async getRecentErrors(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const errors = await this.getSystemErrors(companyId);

      const response: ApiResponse = {
        success: true,
        data: errors
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting recent errors:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Запустить синхронизацию
  async startSync(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const syncRequest = _req.body as any;
      const syncResult = await this.initiateSync(companyId, syncRequest);

      const response: ApiResponse = {
        success: true,
        data: syncResult
      };

      res.json(response);
    } catch (error) {
      logger.error('Error starting sync:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Остановить синхронизацию
  async stopSync(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      await this.cancelSync(companyId);

      const response: ApiResponse = {
        success: true,
        data: null
      };

      res.json(response);
    } catch (error) {
      logger.error('Error stopping sync:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить статус синхронизации
  async getSyncStatus(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const syncStatus = await this.getCurrentSyncStatus(companyId);

      const response: ApiResponse = {
        success: true,
        data: syncStatus
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting sync status:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить ошибки синхронизации
  async getSyncErrors(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const syncErrors = await this.getSyncErrorLogs(companyId);

      const response: ApiResponse = {
        success: true,
        data: syncErrors
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting sync errors:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Принудительная синхронизация
  async forceSync(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const syncRequest = _req.body as any;
      const syncResult = await this.forceSyncExecution(companyId, syncRequest);

      const response: ApiResponse = {
        success: true,
        data: syncResult
      };

      res.json(response);
    } catch (error) {
      logger.error('Error forcing sync:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Получить расписание синхронизации
  async getSyncSchedule(_req: Request, res: Response): Promise<void> {
    try {
      const companyId = _req.user?.companyId;
      if (!companyId) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const schedule = await this.getSyncScheduleConfig(companyId);

      const response: ApiResponse = {
        success: true,
        data: schedule
      };

      res.json(response);
    } catch (error) {
      logger.error('Error getting sync schedule:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  // Private helper methods
  private async fetchServicesStatus(companyId: string) {
    try {
      // Проверяем статус API сервера
      const apiStatus = await this.checkApiServerStatus();
      
      // Проверяем статус базы данных
      const dbStatus = await this.checkDatabaseStatus();
      
      return [
        {
          id: `api-${companyId}`,
          name: 'API Server',
          status: apiStatus.status,
          responseTime: apiStatus.responseTime,
          lastCheck: new Date().toISOString(),
          version: process.env['APP_VERSION'] || '1.0.0',
          url: process.env['API_URL'] || 'http://localhost:3000',
          errorsPerHour: apiStatus.errorsPerHour || 0,
          companyId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: `db-${companyId}`,
          name: 'Database',
          status: dbStatus.status,
          responseTime: dbStatus.responseTime,
          lastCheck: new Date().toISOString(),
          errorsPerHour: dbStatus.errorsPerHour || 0,
          companyId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ];
    } catch (error) {
      logger.error('Error fetching services status:', error);
      return [];
    }
  }

  private async getSystemPerformance() {
    try {
      // Получаем реальные метрики производительности
      return {
        cpu: this.getCpuUsage(),
        memory: this.getMemoryUsage(),
        disk: await this.getDiskUsage(),
        network: this.getNetworkUsage()
      };
    } catch (error) {
      logger.error('Error getting system performance:', error);
      return {
        cpu: 0,
        memory: 0,
        disk: 0,
        network: 0
      };
    }
  }

  private async getSystemWarnings(_companyId: string) {
    // TODO: Implement system warnings
    return [];
  }

  private calculateOverallStatus(services: any[]): 'HEALTHY' | 'DEGRADED' | 'UNHEALTHY' {
    const hasDownServices = services.some(s => s.status === 'DOWN');
    const hasDegradedServices = services.some(s => s.status === 'DEGRADED');
    
    if (hasDownServices) return 'UNHEALTHY';
    if (hasDegradedServices) return 'DEGRADED';
    return 'HEALTHY';
  }

  private async getActiveProcesses(_companyId: string) {
    // TODO: Implement active processes
    return [];
  }

  private async getDatabaseStatus(companyId: string) {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      // Проверяем подключение к базе данных
      const startTime = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      const responseTime = Date.now() - startTime;
      
      await prisma.$disconnect();
      
      return {
        status: 'UP',
        connections: 1, // Prisma управляет пулом соединений
        maxConnections: 100,
        size: 0, // Размер БД можно получить через отдельный запрос
        avgQueryTime: responseTime,
        companyId
      };
    } catch (error) {
      logger.error('Database status check failed:', error);
      return {
        status: 'DOWN',
        connections: 0,
        maxConnections: 100,
        size: 0,
        avgQueryTime: 0,
        companyId
      };
    }
  }

  private async getExternalApisStatus(_companyId: string) {
    // TODO: Implement external APIs status
    return {};
  }

  private async getLogStatus(companyId: string) {
    // Mock implementation
    return {
      size: 150,
      newEntries: 1250,
      level: 'INFO',
      rotationEnabled: true,
      companyId
    };
  }

  private async getSystemMetrics(_companyId: string, _filter: any) {
    // TODO: Implement system metrics
    return {};
  }

  private async getWebServicesStatus(_companyId: string) {
    // TODO: Implement web services status
    return {};
  }

  private async getDatabasesStatus(_companyId: string) {
    // TODO: Implement databases status
    return {};
  }

  private async getExternalApisServiceStatus(_companyId: string) {
    // TODO: Implement external APIs service status
    return {};
  }

  private async getMobileServicesStatus(_companyId: string) {
    // TODO: Implement mobile services status
    return {};
  }

  private async getSystemAlerts(_companyId: string) {
    // TODO: Implement system alerts
    return [];
  }

  private async getSystemUptime(companyId: string) {
    // Mock implementation
    return {
      id: `uptime-${companyId}`,
      totalUptime: '99.9%',
      availability: 99.9,
      lastRestart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      currentUptime: '7 days',
      services: [],
      last24Hours: 100,
      last7Days: 99.9,
      last30Days: 99.8,
      companyId
    };
  }

  private async getSystemErrors(_companyId: string) {
    // TODO: Implement system errors
    return [];
  }

  private async initiateSync(companyId: string, request: any): Promise<any> {
    // Mock implementation
    return {
      id: `sync-${Date.now()}`,
      type: request.type,
      marketplace: request.marketplace,
      status: 'RUNNING',
      progress: 0,
      processedItems: 0,
      totalItems: 1000,
      taskId: `task-${Date.now()}`,
      startTime: new Date().toISOString(),
      errors: [],
      companyId
    };
  }

  private async cancelSync(_companyId: string) {
    // TODO: Implement cancel sync
    return true;
  }

  private async getCurrentSyncStatus(_companyId: string) {
    // TODO: Implement current sync status
    return {};
  }

  private async getSyncErrorLogs(_companyId: string) {
    // TODO: Implement sync error logs
    return [];
  }

  private async forceSyncExecution(companyId: string, request: any): Promise<any> {
    // Mock implementation
    return this.initiateSync(companyId, request);
  }

  private async getSyncScheduleConfig(_companyId: string) {
    // TODO: Implement sync schedule config
    return {};
  }

  // Методы для получения реальных метрик системы
  private getCpuUsage(): number {
    try {
      const os = require('os');
      const cpus = os.cpus();
      let totalIdle = 0;
      let totalTick = 0;
      
      cpus.forEach((cpu: any) => {
        for (const type in cpu.times) {
          totalTick += cpu.times[type as keyof typeof cpu.times];
        }
        totalIdle += cpu.times.idle;
      });
      
      return Math.round(100 - (100 * totalIdle / totalTick));
    } catch (error) {
      logger.error('Error getting CPU usage:', error);
      return 0;
    }
  }

  private getMemoryUsage(): number {
    try {
      const os = require('os');
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      return Math.round(((totalMem - freeMem) / totalMem) * 100);
    } catch (error) {
      logger.error('Error getting memory usage:', error);
      return 0;
    }
  }

  private async getDiskUsage(): Promise<number> {
    try {
      const fs = require('fs').promises;
      const stats = await fs.statfs('/');
      const total = stats.bavail + stats.bfree;
      const used = stats.blocks - total;
      return Math.round((used / stats.blocks) * 100);
    } catch (error) {
      logger.error('Error getting disk usage:', error);
      return 0;
    }
  }

  private getNetworkUsage(): number {
    try {
      const os = require('os');
      const networkInterfaces = os.networkInterfaces();
      let totalBytes = 0;
      
      Object.values(networkInterfaces).forEach((interfaces: any) => {
        interfaces?.forEach((iface: any) => {
          if (iface.internal === false) {
            totalBytes += iface.bytes || 0;
          }
        });
      });
      
      return Math.min(Math.round(totalBytes / 1024 / 1024), 100); // MB
    } catch (error) {
      logger.error('Error getting network usage:', error);
      return 0;
    }
  }

  private async checkApiServerStatus() {
    try {
      const startTime = Date.now();
      // Простая проверка - можно расширить
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'UP',
        responseTime,
        errorsPerHour: 0
      };
    } catch (error) {
      return {
        status: 'DOWN',
        responseTime: 0,
        errorsPerHour: 1
      };
    }
  }

  private async checkDatabaseStatus() {
    try {
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const startTime = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      const responseTime = Date.now() - startTime;
      
      await prisma.$disconnect();
      
      return {
        status: 'UP',
        responseTime,
        errorsPerHour: 0
      };
    } catch (error) {
      return {
        status: 'DOWN',
        responseTime: 0,
        errorsPerHour: 1
      };
    }
  }
}

export const systemController = new SystemController();
