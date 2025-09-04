import apiClient from './apiClient';
import {
  SalesForecast,
  InventoryPrediction,
  CustomerSegmentation,
  MarketTrend,
  PerformanceMetric,
  CreateForecastRequest,
  CreateSegmentationRequest,
  CreateMetricRequest,
  AnalyticsFilter,
  ApiResponse
} from '@ostatokpro/shared';

// Response types using shared ApiResponse
export type ForecastsResponse = ApiResponse<SalesForecast[]>;
export type ForecastResponse = ApiResponse<SalesForecast>;
export type PredictionsResponse = ApiResponse<InventoryPrediction[]>;
export type PredictionResponse = ApiResponse<InventoryPrediction>;
export type SegmentationsResponse = ApiResponse<CustomerSegmentation[]>;
export type SegmentationResponse = ApiResponse<CustomerSegmentation>;
export type TrendsResponse = ApiResponse<MarketTrend[]>;
export type TrendResponse = ApiResponse<MarketTrend>;
export type MetricsResponse = ApiResponse<PerformanceMetric[]>;
export type MetricResponse = ApiResponse<PerformanceMetric>;

export const advancedAnalyticsService = {
  // Sales Forecasting
  async createSalesForecast(data: CreateForecastRequest): Promise<ForecastResponse> {
    const response = await apiClient.post<ForecastResponse>('/analytics/forecasts', data);
    return response.data;
  },

  async getSalesForecasts(filters?: AnalyticsFilter): Promise<ForecastsResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    const response = await apiClient.get<ForecastsResponse>(`/analytics/forecasts?${params}`);
    return response.data;
  },

  async getSalesForecast(id: string): Promise<ForecastResponse> {
    const response = await apiClient.get<ForecastResponse>(`/analytics/forecasts/${id}`);
    return response.data;
  },

  async updateSalesForecast(id: string, data: Partial<CreateForecastRequest>): Promise<ForecastResponse> {
    const response = await apiClient.put<ForecastResponse>(`/analytics/forecasts/${id}`, data);
    return response.data;
  },

  async deleteSalesForecast(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/analytics/forecasts/${id}`);
    return response.data;
  },

  // Inventory Predictions
  async createInventoryPrediction(data: CreateForecastRequest): Promise<PredictionResponse> {
    const response = await apiClient.post<PredictionResponse>('/analytics/predictions', data);
    return response.data;
  },

  async getInventoryPredictions(filters?: AnalyticsFilter): Promise<PredictionsResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    const response = await apiClient.get<PredictionsResponse>(`/analytics/predictions?${params}`);
    return response.data;
  },

  async getInventoryPrediction(id: string): Promise<PredictionResponse> {
    const response = await apiClient.get<PredictionResponse>(`/analytics/predictions/${id}`);
    return response.data;
  },

  async updateInventoryPrediction(id: string, data: Partial<CreateForecastRequest>): Promise<PredictionResponse> {
    const response = await apiClient.put<PredictionResponse>(`/analytics/predictions/${id}`, data);
    return response.data;
  },

  async deleteInventoryPrediction(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/analytics/predictions/${id}`);
    return response.data;
  },

  // Customer Segmentation
  async createCustomerSegmentation(data: CreateSegmentationRequest): Promise<SegmentationResponse> {
    const response = await apiClient.post<SegmentationResponse>('/analytics/segmentations', data);
    return response.data;
  },

  async getCustomerSegmentations(filters?: AnalyticsFilter): Promise<SegmentationsResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    const response = await apiClient.get<SegmentationsResponse>(`/analytics/segmentations?${params}`);
    return response.data;
  },

  async getCustomerSegmentation(id: string): Promise<SegmentationResponse> {
    const response = await apiClient.get<SegmentationResponse>(`/analytics/segmentations/${id}`);
    return response.data;
  },

  async updateCustomerSegmentation(id: string, data: Partial<CreateSegmentationRequest>): Promise<SegmentationResponse> {
    const response = await apiClient.put<SegmentationResponse>(`/analytics/segmentations/${id}`, data);
    return response.data;
  },

  async deleteCustomerSegmentation(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/analytics/segmentations/${id}`);
    return response.data;
  },

  // Market Trends
  async getMarketTrends(filters?: AnalyticsFilter): Promise<TrendsResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    const response = await apiClient.get<TrendsResponse>(`/analytics/trends?${params}`);
    return response.data;
  },

  async getMarketTrend(id: string): Promise<TrendResponse> {
    const response = await apiClient.get<TrendResponse>(`/analytics/trends/${id}`);
    return response.data;
  },

  // Performance Metrics
  async createPerformanceMetric(data: CreateMetricRequest): Promise<MetricResponse> {
    const response = await apiClient.post<MetricResponse>('/analytics/metrics', data);
    return response.data;
  },

  async getPerformanceMetrics(filters?: AnalyticsFilter): Promise<MetricsResponse> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    const response = await apiClient.get<MetricsResponse>(`/analytics/metrics?${params}`);
    return response.data;
  },

  async getPerformanceMetric(id: string): Promise<MetricResponse> {
    const response = await apiClient.get<MetricResponse>(`/analytics/metrics/${id}`);
    return response.data;
  },

  async updatePerformanceMetric(id: string, data: Partial<CreateMetricRequest>): Promise<MetricResponse> {
    const response = await apiClient.put<MetricResponse>(`/analytics/metrics/${id}`, data);
    return response.data;
  },

  async deletePerformanceMetric(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/analytics/metrics/${id}`);
    return response.data;
  },

  // Dashboard Analytics
  async getDashboardAnalytics(period: string): Promise<ApiResponse<{
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    topProducts: Array<{
      id: string;
      name: string;
      revenue: number;
      quantity: number;
    }>;
    topCategories: Array<{
      name: string;
      revenue: number;
      percentage: number;
    }>;
    revenueTrend: Array<{
      date: string;
      revenue: number;
    }>;
  }>> {
    const response = await apiClient.get<ApiResponse<{
      totalRevenue: number;
      totalOrders: number;
      averageOrderValue: number;
      topProducts: Array<{
        id: string;
        name: string;
        revenue: number;
        quantity: number;
      }>;
      topCategories: Array<{
        name: string;
        revenue: number;
        percentage: number;
      }>;
      revenueTrend: Array<{
        date: string;
        revenue: number;
      }>;
    }>>(`/analytics/dashboard?period=${period}`);
    return response.data;
  },

  // Export Analytics
  async exportAnalyticsReport(type: string, filters: AnalyticsFilter, format: 'csv' | 'excel' | 'pdf'): Promise<ApiResponse<{
    downloadUrl: string;
    fileName: string;
  }>> {
    const response = await apiClient.post<ApiResponse<{
      downloadUrl: string;
      fileName: string;
    }>>('/analytics/export', {
      type,
      filters,
      format
    });
    return response.data;
  }
}; 