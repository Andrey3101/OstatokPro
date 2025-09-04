import { apiClient } from './apiClient';
import { 
  Order,
  OrderItem,
  CreateOrderRequest,
  UpdateOrderRequest,
  ApiResponse,
  ListResponse
} from '@ostatokpro/shared';

// Response types using unified ApiResponse
export interface OrderResponse extends ApiResponse<Order> {}
export interface OrdersResponse extends ListResponse<Order> {}
export interface CreateOrderResponse extends ApiResponse<Order> {}
export interface UpdateOrderResponse extends ApiResponse<Order> {}
export interface DeleteOrderResponse extends ApiResponse<{ message: string }> {}

export const orderService = {
  // Получение списка заказов
  async getOrders(): Promise<OrdersResponse> {
    const response = await apiClient.get('/api/orders');
    return response.data;
  },

  // Получение заказа по ID
  async getOrderById(id: string): Promise<OrderResponse> {
    const response = await apiClient.get(`/api/orders/${id}`);
    return response.data;
  },

  // Создание нового заказа
  async createOrder(data: CreateOrderRequest): Promise<CreateOrderResponse> {
    const response = await apiClient.post('/api/orders', data);
    return response.data;
  },

  // Обновление заказа
  async updateOrder(id: string, data: UpdateOrderRequest): Promise<UpdateOrderResponse> {
    const response = await apiClient.put(`/api/orders/${id}`, data);
    return response.data;
  },

  // Удаление заказа
  async deleteOrder(id: string): Promise<DeleteOrderResponse> {
    const response = await apiClient.delete(`/api/orders/${id}`);
    return response.data;
  },

  // Массовое удаление заказов
  async bulkDeleteOrders(orderIds: string[]): Promise<DeleteOrderResponse> {
    const response = await apiClient.delete('/api/orders/bulk', {
      data: { orderIds }
    });
    return response.data;
  }
}; 