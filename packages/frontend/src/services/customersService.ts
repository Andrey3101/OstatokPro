import { apiClient } from './apiClient';
import { 
  Customer,
  CreateCustomerRequest,
  UpdateCustomerRequest,
  ApiResponse
} from '@ostatokpro/shared';

export const customersService = {
  // Получение списка клиентов
  async getCustomers(): Promise<ApiResponse<{ customers: Customer[]; total: number }>> {
    const response = await apiClient.get('/api/customers');
    return response.data;
  },

  // Получение клиента по ID
  async getCustomerById(id: string): Promise<ApiResponse<{ customer: Customer }>> {
    const response = await apiClient.get(`/api/customers/${id}`);
    return response.data;
  },

  // Создание нового клиента
  async createCustomer(data: CreateCustomerRequest): Promise<ApiResponse<{ customer: Customer }>> {
    const response = await apiClient.post('/api/customers', data);
    return response.data;
  },

  // Обновление клиента
  async updateCustomer(id: string, data: UpdateCustomerRequest): Promise<ApiResponse<{ customer: Customer }>> {
    const response = await apiClient.put(`/api/customers/${id}`, data);
    return response.data;
  },

  // Удаление клиента
  async deleteCustomer(id: string): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.delete(`/api/customers/${id}`);
    return response.data;
  },

  // Получение заказов клиента
  async getCustomerOrders(id: string): Promise<ApiResponse<{ orders: any[] }>> {
    const response = await apiClient.get(`/api/customers/${id}/orders`);
    return response.data;
  },

  // Получение статистики клиента
  async getCustomerStats(id: string): Promise<ApiResponse<{ stats: any }>> {
    const response = await apiClient.get(`/api/customers/${id}/stats`);
    return response.data;
  },

  // Поиск клиентов
  async searchCustomers(query: string): Promise<ApiResponse<{ results: any[] }>> {
    const response = await apiClient.get(`/api/customers/search/${encodeURIComponent(query)}`);
    return response.data;
  },

  // Массовый импорт клиентов
  async bulkImportCustomers(customers: CreateCustomerRequest[]): Promise<ApiResponse<{ imported: number }>> {
    const response = await apiClient.post('/api/customers/bulk-import', { customers });
    return response.data;
  },

  // Массовый экспорт клиентов
  async bulkExportCustomers(): Promise<ApiResponse<{ exportId: string }>> {
    const response = await apiClient.post('/api/customers/bulk-export');
    return response.data;
  }
}; 