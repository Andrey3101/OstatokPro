import { apiClient } from './apiClient';
import { 
  InventoryItem,
  UpdateInventoryRequest,
  ReserveStockRequest
} from '@ostatokpro/shared';

// Типы для API ответов
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code: string;
  };
}

export const inventoryService = {
  // Получение списка остатков
  async getInventory(): Promise<ApiResponse<{ inventory: InventoryItem[]; total: number }>> {
    const response = await apiClient.get('/inventory');
    return response.data;
  },

  // Получение остатка по ID
  async getInventoryItem(id: string): Promise<ApiResponse<{ item: InventoryItem }>> {
    const response = await apiClient.get(`/inventory/${id}`);
    return response.data;
  },

  // Обновление остатка
  async updateInventoryItem(id: string, data: UpdateInventoryRequest): Promise<ApiResponse<{ item: InventoryItem }>> {
    const response = await apiClient.put(`/inventory/${id}`, data);
    return response.data;
  },

  // Резервирование товара
  async reserveStock(id: string, data: ReserveStockRequest): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.post(`/inventory/${id}/reserve`, data);
    return response.data;
  },

  // Снятие резерва
  async unreserveStock(id: string, data: ReserveStockRequest): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.post(`/inventory/${id}/unreserve`, data);
    return response.data;
  },

  // Массовое обновление остатков
  async bulkUpdateInventory(updates: Array<{ id: string; data: UpdateInventoryRequest }>): Promise<ApiResponse<{ updated: number }>> {
    const response = await apiClient.post('/inventory/bulk-update', { updates });
    return response.data;
  },

  // Получение статистики по остаткам
  async getInventoryStats(): Promise<ApiResponse<{ stats: any }>> {
    const response = await apiClient.get('/inventory/stats/overview');
    return response.data;
  },

  // Получение товаров с низким остатком
  async getLowStockAlerts(): Promise<ApiResponse<{ alerts: any[] }>> {
    const response = await apiClient.get('/inventory/alerts/low-stock');
    return response.data;
  },

  // Получение товаров без остатков
  async getOutOfStockAlerts(): Promise<ApiResponse<{ alerts: any[] }>> {
    const response = await apiClient.get('/inventory/alerts/out-of-stock');
    return response.data;
  }
}; 