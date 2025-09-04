import { z } from 'zod';

// Enums
export enum HealthStatus {
  HEALTHY = 'healthy',
  DEGRADED = 'degraded',
  UNHEALTHY = 'unhealthy',
  UNKNOWN = 'unknown'
}

export enum ServiceStatus {
  UP = 'up',
  DOWN = 'down',
  DEGRADED = 'degraded',
  MAINTENANCE = 'maintenance',
  UNKNOWN = 'unknown'
}

export enum SyncStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export enum SyncType {
  FULL = 'full',
  INCREMENTAL = 'incremental',
  PRODUCTS = 'products',
  ORDERS = 'orders',
  INVENTORY = 'inventory'
}

export enum MarketplaceStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  ERROR = 'error',
  SYNCING = 'syncing'
}

// Interfaces
export interface PerformanceMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
  timestamp: string;
  service: string;
  category: string;
  companyId: string;
  createdAt: string;
}

export interface ServiceHealth {
  id: string;
  name: string;
  status: ServiceStatus;
  responseTime: number;
  lastCheck: string;
  version?: string;
  url?: string;
  endpoint?: string;
  errorsPerHour: number;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface SystemStatus {
  id: string;
  overallStatus: HealthStatus;
  services: ServiceHealth[];
  performance: {
    cpu: number;
    memory: number;
    disk: number;
    network: number;
  };
  warnings: SystemWarning[];
  lastCheck: string;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface SystemWarning {
  id: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  service: string;
  timestamp: string;
  resolved: boolean;
  companyId: string;
}

export interface SyncResult {
  id: string;
  type: SyncType;
  marketplace?: string;
  status: SyncStatus;
  progress: number;
  processedItems: number;
  totalItems: number;
  taskId: string;
  startTime: string;
  endTime?: string;
  errors: string[];
  companyId: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
    details?: any;
  };
  message?: string;
  timestamp?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ListResponse<T> extends ApiResponse<T[]> {
  total?: number;
  limit?: number;
  offset?: number;
}

// Zod Schemas
export const HealthStatusSchema = z.nativeEnum(HealthStatus);
export const ServiceStatusSchema = z.nativeEnum(ServiceStatus);
export const SyncStatusSchema = z.nativeEnum(SyncStatus);
export const SyncTypeSchema = z.nativeEnum(SyncType);
export const MarketplaceStatusSchema = z.nativeEnum(MarketplaceStatus);

export const PerformanceMetricSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название метрики обязательно'),
  value: z.number(),
  unit: z.string(),
  timestamp: z.string(),
  service: z.string(),
  category: z.string(),
  companyId: z.string().uuid(),
  createdAt: z.string()
});

export const ServiceHealthSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название сервиса обязательно'),
  status: ServiceStatusSchema,
  responseTime: z.number().min(0),
  lastCheck: z.string(),
  version: z.string().optional(),
  url: z.string().url().optional(),
  endpoint: z.string().optional(),
  errorsPerHour: z.number().min(0),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const SystemStatusSchema = z.object({
  id: z.string().uuid(),
  overallStatus: HealthStatusSchema,
  services: z.array(ServiceHealthSchema),
  performance: z.object({
    cpu: z.number().min(0).max(100),
    memory: z.number().min(0).max(100),
    disk: z.number().min(0).max(100),
    network: z.number().min(0).max(100)
  }),
  warnings: z.array(z.object({
    id: z.string().uuid(),
    message: z.string(),
    severity: z.enum(['low', 'medium', 'high', 'critical']),
    service: z.string(),
    timestamp: z.string(),
    resolved: z.boolean(),
    companyId: z.string().uuid()
  })),
  lastCheck: z.string(),
  companyId: z.string().uuid(),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const SyncResultSchema = z.object({
  id: z.string().uuid(),
  type: SyncTypeSchema,
  marketplace: z.string().optional(),
  status: SyncStatusSchema,
  progress: z.number().min(0).max(100),
  processedItems: z.number().min(0),
  totalItems: z.number().min(0),
  taskId: z.string(),
  startTime: z.string(),
  endTime: z.string().optional(),
  errors: z.array(z.string()),
  companyId: z.string().uuid()
});

// Request/Response Schemas
export const StartSyncRequestSchema = z.object({
  type: SyncTypeSchema,
  marketplace: z.string().optional()
});

export const SystemHealthFilterSchema = z.object({
  service: z.string().optional(),
  status: ServiceStatusSchema.optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0)
});

export const PerformanceMetricsFilterSchema = z.object({
  service: z.string().optional(),
  category: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0)
});

// Type exports using z.infer
export type HealthStatusType = z.infer<typeof HealthStatusSchema>;
export type ServiceStatusType = z.infer<typeof ServiceStatusSchema>;
export type SyncStatusType = z.infer<typeof SyncStatusSchema>;
export type SyncTypeType = z.infer<typeof SyncTypeSchema>;
export type MarketplaceStatusType = z.infer<typeof MarketplaceStatusSchema>;
export type PerformanceMetricType = z.infer<typeof PerformanceMetricSchema>;
export type ServiceHealthType = z.infer<typeof ServiceHealthSchema>;
export type SystemStatusType = z.infer<typeof SystemStatusSchema>;
export type SyncResultType = z.infer<typeof SyncResultSchema>;
export type StartSyncRequest = z.infer<typeof StartSyncRequestSchema>;
export type SystemHealthFilter = z.infer<typeof SystemHealthFilterSchema>;
export type PerformanceMetricsFilter = z.infer<typeof PerformanceMetricsFilterSchema>; 