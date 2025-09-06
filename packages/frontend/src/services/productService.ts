import { apiClient } from './apiClient';
import { 
  Product,
  CreateProductRequest,
  UpdateProductRequest,
  ProductFilters,
  ApiResponse,
  ListResponse
} from '@ostatokpro/shared';

// Response types using unified ApiResponse
export interface ProductResponse extends ApiResponse<Product> {}
export interface ProductsResponse extends ListResponse<Product> {}
export interface CreateProductResponse extends ApiResponse<Product> {}
export interface UpdateProductResponse extends ApiResponse<Product> {}
export interface DeleteProductResponse extends ApiResponse<{ message: string }> {}

export const productService = {
  // Получить все продукты с фильтрацией
  async getProducts(filters?: ProductFilters): Promise<ProductsResponse> {
    const params = new URLSearchParams();
    
    if (filters) {
      if (filters.category) params.append('category', filters.category);
      if (filters.brand) params.append('brand', filters.brand);
      if (filters.priceMin) params.append('priceMin', filters.priceMin.toString());
      if (filters.priceMax) params.append('priceMax', filters.priceMax.toString());
      if (filters.inStock !== undefined) params.append('inStock', filters.inStock.toString());
      if (filters.search) params.append('search', filters.search);
      if (filters.limit) params.append('limit', filters.limit.toString());
      if (filters.offset) params.append('offset', filters.offset.toString());
    }

    const response = await apiClient.get<ProductsResponse>(`/products?${params.toString()}`);
    return response.data;
  },

  // Получить продукт по ID
  async getProduct(id: string): Promise<ProductResponse> {
    const response = await apiClient.get<ProductResponse>(`/products/${id}`);
    return response.data;
  },

  // Создать новый продукт
  async createProduct(data: CreateProductRequest): Promise<CreateProductResponse> {
    const response = await apiClient.post<CreateProductResponse>('/products', data);
    return response.data;
  },

  // Обновить продукт
  async updateProduct(id: string, data: UpdateProductRequest): Promise<UpdateProductResponse> {
    const response = await apiClient.put<UpdateProductResponse>(`/products/${id}`, data);
    return response.data;
  },

  // Удаление продукта
  async deleteProduct(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },

  // Обновление расчетов прибыльности
  async updateCalculations(productId: string): Promise<void> {
    await apiClient.post(`/products/${productId}/calculations`);
  },

  // Массовое обновление продуктов
  async bulkUpdateProducts(updates: Array<{ id: string; data: Partial<CreateProductRequest> }>): Promise<Product[]> {
    const response = await apiClient.patch('/products/bulk', { updates });
    return response.data.products || response.data;
  },

  // Массовое удаление продуктов
  async bulkDeleteProducts(productIds: string[]): Promise<void> {
    await apiClient.delete('/products/bulk', { data: { productIds } });
  },

  // Загрузка изображений
  async uploadImages(productId: string, files: File[]): Promise<string[]> {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });

    const response = await apiClient.post(`/products/${productId}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    return response.data.images || response.data;
  },

  // Удаление изображения
  async deleteImage(productId: string, imageId: string): Promise<void> {
    await apiClient.delete(`/products/${productId}/images/${imageId}`);
  },

  // Экспорт продуктов
  async exportProducts(options: {
    format: 'excel' | 'csv';
    type?: 'inventory' | 'procurement' | 'shipment' | 'profit';
    includeCalculations?: boolean;
  }): Promise<Blob> {
    const params = new URLSearchParams();
    params.append('format', options.format);
    if (options.type) params.append('type', options.type);
    if (options.includeCalculations) params.append('includeCalculations', 'true');

    const response = await apiClient.get(`/products/export?${params.toString()}`, {
      responseType: 'blob'
    });

    return response.data;
  },

  // Импорт продуктов
  async importProducts(file: File): Promise<{ success: number; errors: string[] }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post('/products/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    return response.data;
  },

  // Получение статистики
  async getStats(): Promise<any> {
    const response = await apiClient.get('/products/stats/overview');
    return response.data;
  },

  // Получение товаров с низким остатком
  async getLowStockProducts(threshold: number = 10): Promise<Product[]> {
    const response = await apiClient.get(`/products/low-stock?threshold=${threshold}`);
    return response.data.products || response.data;
  },

  // Получение популярных товаров
  async getPopularProducts(limit: number = 10): Promise<Product[]> {
    const response = await apiClient.get(`/products/popular?limit=${limit}`);
    return response.data.products || response.data;
  },

  // Получение категорий
  async getCategories(): Promise<string[]> {
    const response = await apiClient.get('/products/categories');
    return response.data.categories || response.data;
  },

  // Получение брендов
  async getBrands(): Promise<string[]> {
    const response = await apiClient.get('/products/brands');
    return response.data.brands || response.data;
  },

  // Поиск товара по штрих-коду
  async searchProductByBarcode(barcode: string): Promise<ProductResponse> {
    const response = await apiClient.get<ProductResponse>(`/products/search?barcode=${barcode}`);
    return response.data;
  }
}; 