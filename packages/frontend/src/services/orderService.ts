import { apiClient } from './apiClient';

export interface OrderItem {
  offerId?: string;
  externalProductId?: string;
  chrtId?: string;
  name?: string;
  quantity: number;
  price?: number;
}

export interface Order {
  id: string;
  externalId: string | null;
  marketplace: string | null;
  scheme: string | null;
  status: string;
  totalAmount: number | null;
  currency: string;
  items: OrderItem[] | null;
  orderedAt: string | null;
  stockApplied: boolean;
  createdAt: string;
}

export interface OrderFilters {
  page?: number;
  limit?: number;
  marketplace?: 'WILDBERRIES' | 'OZON' | 'YANDEX_MARKET';
  status?: string;
  search?: string;
  from?: string;
  to?: string;
}

export const orderService = {
  async list(filters: OrderFilters = {}): Promise<{ items: Order[]; pagination: { page: number; limit: number; total: number; pages: number } }> {
    const { data } = await apiClient.get('/orders', { params: filters });
    return { items: data.data, pagination: data.pagination };
  },
  async get(id: string): Promise<Order> {
    const { data } = await apiClient.get(`/orders/${id}`);
    return data.data;
  },
};
