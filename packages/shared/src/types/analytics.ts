import { z } from 'zod';

// Enums
export enum ForecastPeriod {
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
  QUARTER = 'quarter',
  YEAR = 'year'
}

export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum TrendDirection {
  UP = 'up',
  DOWN = 'down',
  STABLE = 'stable'
}

export enum ForecastAlgorithm {
  LINEAR = 'linear',
  EXPONENTIAL = 'exponential',
  MOVING_AVERAGE = 'moving_average',
  ARIMA = 'arima',
  NEURAL_NETWORK = 'neural_network'
}

export enum MetricTrend {
  INCREASING = 'increasing',
  DECREASING = 'decreasing',
  STABLE = 'stable',
  FLUCTUATING = 'fluctuating'
}

// Zod Schemas
export const SalesForecastSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string(),
  period: z.nativeEnum(ForecastPeriod),
  startDate: z.string(),
  endDate: z.string(),
  predictedSales: z.number().positive(),
  confidence: z.number().min(0).max(100),
  factors: z.array(z.string()),
  createdAt: z.string(),
  companyId: z.string().uuid()
});

export const InventoryPredictionSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string(),
  warehouseId: z.string().uuid(),
  warehouseName: z.string(),
  predictedDate: z.string(),
  predictedStock: z.number().int().min(0),
  reorderPoint: z.number().int().min(0),
  suggestedOrderQuantity: z.number().int().min(0),
  riskLevel: z.nativeEnum(RiskLevel),
  factors: z.array(z.string()),
  createdAt: z.string(),
  companyId: z.string().uuid()
});

export const CustomerSegmentationSchema = z.object({
  id: z.string().uuid(),
  segmentName: z.string().min(1, 'Название сегмента обязательно'),
  description: z.string(),
  criteria: z.record(z.unknown()),
  customerCount: z.number().int().min(0),
  totalRevenue: z.number().min(0),
  averageOrderValue: z.number().min(0),
  retentionRate: z.number().min(0).max(100),
  lifetimeValue: z.number().min(0),
  tags: z.array(z.string()),
  createdAt: z.string(),
  companyId: z.string().uuid()
});

export const MarketTrendSchema = z.object({
  id: z.string().uuid(),
  category: z.string(),
  trend: z.nativeEnum(TrendDirection),
  strength: z.number().min(0).max(100),
  duration: z.number().int().min(0),
  affectedProducts: z.array(z.string()),
  recommendations: z.array(z.string()),
  createdAt: z.string(),
  companyId: z.string().uuid()
});

export const PerformanceMetricSchema = z.object({
  id: z.string().uuid(),
  metricName: z.string().min(1, 'Название метрики обязательно'),
  value: z.number(),
  unit: z.string(),
  target: z.number(),
  previousValue: z.number(),
  change: z.number(),
  trend: z.nativeEnum(MetricTrend),
  period: z.string(),
  category: z.string(),
  createdAt: z.string(),
  companyId: z.string().uuid()
});

// Request Schemas
export const CreateForecastRequestSchema = z.object({
  productIds: z.array(z.string().uuid()),
  period: z.nativeEnum(ForecastPeriod),
  startDate: z.string(),
  endDate: z.string(),
  algorithm: z.nativeEnum(ForecastAlgorithm)
});

export const CreateSegmentationRequestSchema = z.object({
  segmentName: z.string().min(1, 'Название сегмента обязательно'),
  description: z.string(),
  criteria: z.record(z.unknown()),
  tags: z.array(z.string()).optional()
});

export const CreateMetricRequestSchema = z.object({
  metricName: z.string().min(1, 'Название метрики обязательно'),
  value: z.number(),
  unit: z.string(),
  target: z.number(),
  category: z.string()
});

// Filter Schemas
export const AnalyticsFilterSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  productIds: z.array(z.string().uuid()).optional(),
  warehouseIds: z.array(z.string().uuid()).optional(),
  categories: z.array(z.string()).optional(),
  period: z.nativeEnum(ForecastPeriod).optional(),
  riskLevel: z.nativeEnum(RiskLevel).optional(),
  trend: z.nativeEnum(TrendDirection).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional()
});

// TypeScript Types
export type SalesForecast = z.infer<typeof SalesForecastSchema>;
export type InventoryPrediction = z.infer<typeof InventoryPredictionSchema>;
export type CustomerSegmentation = z.infer<typeof CustomerSegmentationSchema>;
export type MarketTrend = z.infer<typeof MarketTrendSchema>;
export type PerformanceMetric = z.infer<typeof PerformanceMetricSchema>;

export type CreateForecastRequest = z.infer<typeof CreateForecastRequestSchema>;
export type CreateSegmentationRequest = z.infer<typeof CreateSegmentationRequestSchema>;
export type CreateMetricRequest = z.infer<typeof CreateMetricRequestSchema>;
export type AnalyticsFilter = z.infer<typeof AnalyticsFilterSchema>; 