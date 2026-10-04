import { apiClient, ApiResponse } from './apiClient';

export interface Product {
  id: string;
  sku: string;
  name: string;
  barcode: string | null;
  description: string | null;
  status: string;
  costPrice: number | null;
  sellingPrice: number | null;
  marketplaceCommission: number | null;
  packagingCost: number | null;
  shippingCost: number | null;
  totalCost: number | null;
  recommendedPrice: number | null;
  profitMargin: number | null;
  netProfit: number | null;
  leadTimeDays: number | null;
  inventory: { quantity: number; availableQuantity: number; reservedQuantity: number; lastUpdated: string } | null;
  marketplaces: Array<{ integrationId: string; offerId: string; lastPushedQty: number | null }>;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  sku: string;
  name: string;
  barcode?: string | null;
  description?: string | null;
  costPrice?: number | null;
  sellingPrice?: number | null;
  marketplaceCommission?: number | null;
  packagingCost?: number | null;
  shippingCost?: number | null;
  leadTimeDays?: number | null;
  initialQuantity?: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
}

export const productService = {
  async list(params: { page?: number; limit?: number; search?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' } = {}): Promise<Paginated<Product>> {
    const { data } = await apiClient.get<ApiResponse<Paginated<Product>>>('/products', { params });
    return data.data;
  },
  async get(id: string): Promise<Product> {
    const { data } = await apiClient.get<ApiResponse<{ product: Product }>>(`/products/${id}`);
    return data.data.product;
  },
  async create(input: ProductInput): Promise<Product> {
    const { data } = await apiClient.post<ApiResponse<{ product: Product }>>('/products', input);
    return data.data.product;
  },
  async update(id: string, input: Partial<ProductInput>): Promise<Product> {
    const { data } = await apiClient.put<ApiResponse<{ product: Product }>>(`/products/${id}`, input);
    return data.data.product;
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },
  async bulkRemove(ids: string[]): Promise<number> {
    const { data } = await apiClient.post<ApiResponse<{ deleted: number }>>('/products/bulk-delete', { ids });
    return data.data.deleted;
  },
  /** Пересчёт себестоимости, прибыли и рекомендованной цены по налоговым настройкам компании. */
  async recalculate(id: string, targetMarginPercent = 20): Promise<Product> {
    const { data } = await apiClient.post<ApiResponse<{ product: Product }>>(`/products/${id}/calculations`, { targetMarginPercent });
    return data.data.product;
  },
  async stats(): Promise<{ total: number; active: number; withoutCost: number; linkedToMarketplaces: number }> {
    const { data } = await apiClient.get('/products/stats/overview');
    return data.data;
  },
  async findByBarcode(barcode: string): Promise<Product> {
    const { data } = await apiClient.get<ApiResponse<Product>>('/products/search', { params: { barcode } });
    return data.data;
  },
};
