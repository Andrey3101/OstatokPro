import apiClient from './apiClient';
import { 
  Warehouse, 
  Location,
  ApiResponse,
  CreateWarehouseRequest,
  UpdateWarehouseRequest,
  CreateLocationRequest,
  UpdateLocationRequest
} from '@ostatokpro/shared';

// API ответы с типизацией
export type WarehousesResponse = ApiResponse<Warehouse[]>;
export type WarehouseResponse = ApiResponse<Warehouse>;
export type LocationsResponse = ApiResponse<Location[]>;
export type LocationResponse = ApiResponse<Location>;

// Сервис для работы со складами
export const warehouseService = {
  /**
   * Получить все склады компании
   */
  getWarehouses: async (): Promise<WarehousesResponse> => {
    const response = await apiClient.get('/warehouses');
    return response.data;
  },

  /**
   * Получить склад по ID
   */
  getWarehouseById: async (id: string): Promise<WarehouseResponse> => {
    const response = await apiClient.get(`/warehouses/${id}`);
    return response.data;
  },

  /**
   * Создать новый склад
   */
  createWarehouse: async (data: CreateWarehouseRequest): Promise<WarehouseResponse> => {
    const response = await apiClient.post('/warehouses', data);
    return response.data;
  },

  /**
   * Обновить склад
   */
  updateWarehouse: async (id: string, data: UpdateWarehouseRequest): Promise<WarehouseResponse> => {
    const response = await apiClient.put(`/warehouses/${id}`, data);
    return response.data;
  },

  /**
   * Удалить склад
   */
  deleteWarehouse: async (id: string): Promise<ApiResponse> => {
    const response = await apiClient.delete(`/warehouses/${id}`);
    return response.data;
  },

  /**
   * Получить статистику склада
   */
  getWarehouseStats: async (id: string): Promise<ApiResponse<any>> => {
    const response = await apiClient.get(`/warehouses/${id}/stats`);
    return response.data;
  },

  /**
   * Получить все локации склада
   */
  getWarehouseLocations: async (warehouseId: string): Promise<LocationsResponse> => {
    const response = await apiClient.get(`/warehouses/${warehouseId}/locations`);
    return response.data;
  },

  /**
   * Получить локацию по ID
   */
  getLocationById: async (id: string): Promise<LocationResponse> => {
    const response = await apiClient.get(`/locations/${id}`);
    return response.data;
  },

  /**
   * Создать новую локацию
   */
  createLocation: async (data: CreateLocationRequest): Promise<LocationResponse> => {
    const response = await apiClient.post('/locations', data);
    return response.data;
  },

  /**
   * Обновить локацию
   */
  updateLocation: async (id: string, data: UpdateLocationRequest): Promise<LocationResponse> => {
    const response = await apiClient.put(`/locations/${id}`, data);
    return response.data;
  },

  /**
   * Удалить локацию
   */
  deleteLocation: async (id: string): Promise<ApiResponse> => {
    const response = await apiClient.delete(`/locations/${id}`);
    return response.data;
  },

  /**
   * Получить доступные типы складов
   */
  getWarehouseTypes: async (): Promise<ApiResponse<string[]>> => {
    const response = await apiClient.get('/warehouses/types');
    return response.data;
  },

  /**
   * Получить доступные типы локаций
   */
  getLocationTypes: async (): Promise<ApiResponse<string[]>> => {
    const response = await apiClient.get('/locations/types');
    return response.data;
  },

  /**
   * Поиск складов по параметрам
   */
  searchWarehouses: async (params: {
    name?: string;
    warehouseType?: string;
    isActive?: boolean;
  }): Promise<WarehousesResponse> => {
    const response = await apiClient.get('/warehouses/search', { params });
    return response.data;
  },

  /**
   * Поиск локаций по параметрам
   */
  searchLocations: async (params: {
    warehouseId?: string;
    name?: string;
    locationType?: string;
    isActive?: boolean;
  }): Promise<LocationsResponse> => {
    const response = await apiClient.get('/locations/search', { params });
    return response.data;
  },

  /**
   * Активировать/деактивировать склад
   */
  toggleWarehouseStatus: async (id: string, isActive: boolean): Promise<WarehouseResponse> => {
    const response = await apiClient.patch(`/warehouses/${id}/status`, { isActive });
    return response.data;
  },

  /**
   * Активировать/деактивировать локацию
   */
  toggleLocationStatus: async (id: string, isActive: boolean): Promise<LocationResponse> => {
    const response = await apiClient.patch(`/locations/${id}/status`, { isActive });
    return response.data;
  },

  /**
   * Получить общую статистику по складам
   */
  getWarehousesOverview: async (): Promise<ApiResponse<{
    totalWarehouses: number;
    activeWarehouses: number;
    totalCapacity: number;
    usedCapacity: number;
    warehouseTypes: Record<string, number>;
  }>> => {
    const response = await apiClient.get('/warehouses/overview');
    return response.data;
  }
};

export default warehouseService; 