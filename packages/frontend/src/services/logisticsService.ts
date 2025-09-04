import apiClient from './apiClient';
import {
  LogisticsProvider,
  Shipment,
  Route,
  CreateProviderRequest,
  UpdateProviderRequest,
  CreateShipmentRequest,
  UpdateShipmentRequest,
  CreateRouteRequest,
  UpdateRouteRequest,
  LogisticsFilter,
  ApiResponse
} from '@ostatokpro/shared';

// Response types using shared ApiResponse
export type ProvidersResponse = ApiResponse<LogisticsProvider[]>;
export type ProviderResponse = ApiResponse<LogisticsProvider>;
export type ShipmentsResponse = ApiResponse<Shipment[]>;
export type ShipmentResponse = ApiResponse<Shipment>;
export type RoutesResponse = ApiResponse<Route[]>;
export type RouteResponse = ApiResponse<Route>;

export const logisticsService = {
  // Logistics Providers
  async getProviders(filters?: LogisticsFilter): Promise<ProvidersResponse> {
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
    const response = await apiClient.get<ProvidersResponse>(`/logistics/providers?${params}`);
    return response.data;
  },

  async getProvider(id: string): Promise<ProviderResponse> {
    const response = await apiClient.get<ProviderResponse>(`/logistics/providers/${id}`);
    return response.data;
  },

  async createProvider(data: CreateProviderRequest): Promise<ProviderResponse> {
    const response = await apiClient.post<ProviderResponse>('/logistics/providers', data);
    return response.data;
  },

  async updateProvider(id: string, data: UpdateProviderRequest): Promise<ProviderResponse> {
    const response = await apiClient.put<ProviderResponse>(`/logistics/providers/${id}`, data);
    return response.data;
  },

  async deleteProvider(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/logistics/providers/${id}`);
    return response.data;
  },

  // Shipments
  async getShipments(filters?: LogisticsFilter): Promise<ShipmentsResponse> {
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
    const response = await apiClient.get<ShipmentsResponse>(`/logistics/shipments?${params}`);
    return response.data;
  },

  async getShipment(id: string): Promise<ShipmentResponse> {
    const response = await apiClient.get<ShipmentResponse>(`/logistics/shipments/${id}`);
    return response.data;
  },

  async createShipment(data: CreateShipmentRequest): Promise<ShipmentResponse> {
    const response = await apiClient.post<ShipmentResponse>('/logistics/shipments', data);
    return response.data;
  },

  async updateShipment(id: string, data: UpdateShipmentRequest): Promise<ShipmentResponse> {
    const response = await apiClient.put<ShipmentResponse>(`/logistics/shipments/${id}`, data);
    return response.data;
  },

  async deleteShipment(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/logistics/shipments/${id}`);
    return response.data;
  },

  async trackShipment(trackingNumber: string): Promise<ApiResponse<{
    status: string;
    location: string;
    estimatedDelivery: string;
    updates: Array<{
      timestamp: string;
      status: string;
      location: string;
      description: string;
    }>;
  }>> {
    const response = await apiClient.get<ApiResponse<{
      status: string;
      location: string;
      estimatedDelivery: string;
      updates: Array<{
        timestamp: string;
        status: string;
        location: string;
        description: string;
      }>;
    }>>(`/logistics/shipments/track/${trackingNumber}`);
    return response.data;
  },

  // Routes
  async getRoutes(filters?: LogisticsFilter): Promise<RoutesResponse> {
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
    const response = await apiClient.get<RoutesResponse>(`/logistics/routes?${params}`);
    return response.data;
  },

  async getRoute(id: string): Promise<RouteResponse> {
    const response = await apiClient.get<RouteResponse>(`/logistics/routes/${id}`);
    return response.data;
  },

  async createRoute(data: CreateRouteRequest): Promise<RouteResponse> {
    const response = await apiClient.post<RouteResponse>('/logistics/routes', data);
    return response.data;
  },

  async updateRoute(id: string, data: UpdateRouteRequest): Promise<RouteResponse> {
    const response = await apiClient.put<RouteResponse>(`/logistics/routes/${id}`, data);
    return response.data;
  },

  async deleteRoute(id: string): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/logistics/routes/${id}`);
    return response.data;
  },

  // Logistics Dashboard
  async getLogisticsDashboard(): Promise<ApiResponse<{
    totalShipments: number;
    activeShipments: number;
    deliveredShipments: number;
    totalProviders: number;
    activeProviders: number;
    totalRoutes: number;
    activeRoutes: number;
    recentShipments: Array<{
      id: string;
      trackingNumber: string;
      status: string;
      recipientName: string;
      estimatedDelivery: string;
    }>;
    topProviders: Array<{
      id: string;
      name: string;
      shipments: number;
      rating: number;
    }>;
    shipmentStatusDistribution: Array<{
      status: string;
      count: number;
      percentage: number;
    }>;
  }>> {
    const response = await apiClient.get<ApiResponse<{
      totalShipments: number;
      activeShipments: number;
      deliveredShipments: number;
      totalProviders: number;
      activeProviders: number;
      totalRoutes: number;
      activeRoutes: number;
      recentShipments: Array<{
        id: string;
        trackingNumber: string;
        status: string;
        recipientName: string;
        estimatedDelivery: string;
      }>;
      topProviders: Array<{
        id: string;
        name: string;
        shipments: number;
        rating: number;
      }>;
      shipmentStatusDistribution: Array<{
        status: string;
        count: number;
        percentage: number;
      }>;
    }>>('/logistics/dashboard');
    return response.data;
  },

  // Cost Analysis
  async getCostAnalysis(period: string): Promise<ApiResponse<{
    totalShippingCost: number;
    averageShippingCost: number;
    costByProvider: Array<{
      providerId: string;
      providerName: string;
      totalCost: number;
      shipmentCount: number;
      averageCost: number;
    }>;
    costByRoute: Array<{
      routeId: string;
      routeName: string;
      totalCost: number;
      shipmentCount: number;
      averageCost: number;
    }>;
    costTrend: Array<{
      date: string;
      totalCost: number;
      shipmentCount: number;
    }>;
  }>> {
    const response = await apiClient.get<ApiResponse<{
      totalShippingCost: number;
      averageShippingCost: number;
      costByProvider: Array<{
        providerId: string;
        providerName: string;
        totalCost: number;
        shipmentCount: number;
        averageCost: number;
      }>;
      costByRoute: Array<{
        routeId: string;
        routeName: string;
        totalCost: number;
        shipmentCount: number;
        averageCost: number;
      }>;
      costTrend: Array<{
        date: string;
        totalCost: number;
        shipmentCount: number;
      }>;
    }>>(`/logistics/cost-analysis?period=${period}`);
    return response.data;
  },

  // Performance Metrics
  async getPerformanceMetrics(): Promise<ApiResponse<{
    onTimeDeliveryRate: number;
    averageDeliveryTime: number;
    providerPerformance: Array<{
      providerId: string;
      providerName: string;
      onTimeRate: number;
      averageDeliveryTime: number;
      totalShipments: number;
    }>;
    routePerformance: Array<{
      routeId: string;
      routeName: string;
      onTimeRate: number;
      averageDeliveryTime: number;
      totalShipments: number;
    }>;
  }>> {
    const response = await apiClient.get<ApiResponse<{
      onTimeDeliveryRate: number;
      averageDeliveryTime: number;
      providerPerformance: Array<{
        providerId: string;
        providerName: string;
        onTimeRate: number;
        averageDeliveryTime: number;
        totalShipments: number;
      }>;
      routePerformance: Array<{
        routeId: string;
        routeName: string;
        onTimeRate: number;
        averageDeliveryTime: number;
        totalShipments: number;
      }>;
    }>>('/logistics/performance');
    return response.data;
  }
};