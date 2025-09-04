import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  User, 
  Product, 
  Inventory, 
  Warehouse, 
  Order, 
  OrderItem,
  Customer,
  ApiResponse,
  PaginatedResponse,
  LoginSchema,
  RegisterSchema
} from '@ostatokpro/shared';

// Типы для мобильного API клиента
export interface MobileApiConfig {
  baseURL: string;
  timeout: number;
  retryAttempts: number;
  retryDelay: number;
}

// Интерфейс для расширенного конфига с retry
interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
  _retryCount?: number;
}

// Конфигурация по умолчанию
const defaultConfig: MobileApiConfig = {
  baseURL: 'http://localhost:3000/api',
  timeout: 10000,
  retryAttempts: 3,
  retryDelay: 1000
};

// Создаем экземпляр axios
const apiClient: AxiosInstance = axios.create({
  baseURL: defaultConfig.baseURL,
  timeout: defaultConfig.timeout,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Утилита для задержки
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Интерцептор для добавления токена к запросам
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const tokens = await AsyncStorage.getItem('auth_tokens');
      if (tokens) {
        const { accessToken } = JSON.parse(tokens);
        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
      }
    } catch (error) {
      console.error('Error getting auth tokens:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Интерцептор для обработки ответов и ошибок
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as ExtendedAxiosRequestConfig;

    // Если ошибка 401 и это не повторный запрос
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Пытаемся обновить токены
        const tokens = await AsyncStorage.getItem('auth_tokens');
        if (tokens) {
          const { refreshToken } = JSON.parse(tokens);
          
          if (refreshToken) {
            const refreshResponse = await axios.post(
              `${defaultConfig.baseURL}/auth/refresh`,
              { refreshToken }
            );

            if (refreshResponse.data.success) {
              const { accessToken, refreshToken: newRefreshToken } = refreshResponse.data.data;
              
              // Обновляем токены в AsyncStorage
              await AsyncStorage.setItem('auth_tokens', JSON.stringify({
                accessToken,
                refreshToken: newRefreshToken
              }));

              // Повторяем оригинальный запрос с новым токеном
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              }
              return apiClient(originalRequest);
            }
          }
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
        // Удаляем недействительные токены
        await AsyncStorage.removeItem('auth_tokens');
      }
    }

    // Retry логика для сетевых ошибок
    const retryCount = originalRequest._retryCount || 0;
    if (error.code === 'NETWORK_ERROR' && retryCount < defaultConfig.retryAttempts) {
      originalRequest._retryCount = retryCount + 1;
      
      await delay(defaultConfig.retryDelay * originalRequest._retryCount);
      
      return apiClient(originalRequest);
    }

    return Promise.reject(error);
  }
);

// API сервисы
export const mobileApiService = {
  // Аутентификация
  async login(credentials: { email: string; password: string; companyId?: string }): Promise<ApiResponse<{ user: User; accessToken: string; refreshToken: string }>> {
    const response = await apiClient.post<ApiResponse<{ user: User; accessToken: string; refreshToken: string }>>('/auth/login', credentials);
    return response.data;
  },

  async register(userData: { email: string; password: string; firstName: string; lastName: string }): Promise<ApiResponse<{ user: User; accessToken: string; refreshToken: string }>> {
    const response = await apiClient.post<ApiResponse<{ user: User; accessToken: string; refreshToken: string }>>('/auth/register', userData);
    return response.data;
  },

  async getCurrentUser(): Promise<ApiResponse<{ user: User }>> {
    const response = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me');
    return response.data;
  },

  // Продукты
  async getProducts(filters?: { category?: string; search?: string; inStock?: boolean }): Promise<ApiResponse<Product[]>> {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.search) params.append('q', filters.search);
    if (filters?.inStock !== undefined) params.append('inStock', filters.inStock.toString());
    
    const response = await apiClient.get<ApiResponse<Product[]>>(`/products?${params.toString()}`);
    return response.data;
  },

  async getProductById(id: string): Promise<ApiResponse<Product>> {
    const response = await apiClient.get<ApiResponse<Product>>(`/products/${id}`);
    return response.data;
  },

  // Сканирование
  async scanBarcode(barcode: string, sessionId: string, location?: string, quantity: number = 1): Promise<ApiResponse<any>> {
    const response = await apiClient.post<ApiResponse<any>>('/scan/process', {
      barcode,
      sessionId,
      location,
      quantity
    });
    return response.data;
  },

  async createScanSession(type: 'RECEIVING' | 'SHIPPING' | 'INVENTORY'): Promise<ApiResponse<{ sessionId: string }>> {
    const response = await apiClient.post<ApiResponse<{ sessionId: string }>>('/scan/session', { type });
    return response.data;
  },

  // Склады
  async getWarehouses(): Promise<ApiResponse<Warehouse[]>> {
    const response = await apiClient.get<ApiResponse<Warehouse[]>>('/warehouses');
    return response.data;
  },

  async getWarehouseById(id: string): Promise<ApiResponse<Warehouse>> {
    const response = await apiClient.get<ApiResponse<Warehouse>>(`/warehouses/${id}`);
    return response.data;
  },

  // Остатки
  async getInventory(warehouseId?: string): Promise<ApiResponse<Inventory[]>> {
    const params = warehouseId ? `?warehouseId=${warehouseId}` : '';
    const response = await apiClient.get<ApiResponse<Inventory[]>>(`/inventory${params}`);
    return response.data;
  },

  async updateInventory(productId: string, quantity: number, warehouseId: string): Promise<ApiResponse<Inventory>> {
    const response = await apiClient.put<ApiResponse<Inventory>>(`/inventory/${productId}`, {
      quantity,
      warehouseId
    });
    return response.data;
  },

  // Заказы
  async getOrders(): Promise<ApiResponse<Order[]>> {
    const response = await apiClient.get<ApiResponse<Order[]>>('/orders');
    return response.data;
  },

  async getOrderById(id: string): Promise<ApiResponse<Order>> {
    const response = await apiClient.get<ApiResponse<Order>>(`/orders/${id}`);
    return response.data;
  },

  async createOrder(orderData: { customerName: string; items: OrderItem[]; totalAmount: number }): Promise<ApiResponse<Order>> {
    const response = await apiClient.post<ApiResponse<Order>>('/orders', orderData);
    return response.data;
  },

  // Утилиты
  async validateData<T>(schema: any, data: T): Promise<T> {
    return schema.parse(data);
  },

  async handleApiError(error: any): Promise<{ message: string; code: string }> {
    if (error.response?.data?.error) {
      return {
        message: error.response.data.error.message,
        code: error.response.data.error.code
      };
    }
    
    if (error.code === 'NETWORK_ERROR') {
      return {
        message: 'Ошибка сети. Проверьте подключение к интернету.',
        code: 'NETWORK_ERROR'
      };
    }
    
    return {
      message: 'Произошла неизвестная ошибка',
      code: 'UNKNOWN_ERROR'
    };
  }
};

export default apiClient; 