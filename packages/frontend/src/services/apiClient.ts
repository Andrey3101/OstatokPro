import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import { networkErrorHandler, NetworkError } from '../utils/networkErrorHandler';

// Расширенный интерфейс для конфига с дополнительными свойствами
interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

// Типы для API ответов
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  message: string;
  code: string;
  details?: unknown;
}

// Создаем экземпляр axios
const apiClient: AxiosInstance = axios.create({
  baseURL: (import.meta as any).env?.VITE_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Интерцептор для добавления токена к запросам
apiClient.interceptors.request.use(
  (config) => {
    const tokens = localStorage.getItem('auth_tokens');
    if (tokens) {
      try {
        const { accessToken } = JSON.parse(tokens);
        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
      } catch (error) {
        console.error('Error parsing auth tokens:', error);
      }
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
    // Сбрасываем счетчик попыток для успешного запроса
    if (response.config.url) {
      networkErrorHandler.resetRetryCount(response.config.url);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as ExtendedAxiosRequestConfig;

    // Обрабатываем сетевую ошибку
    const networkError = networkErrorHandler.handleNetworkError(error, 'API Request');

    // Если ошибка 401 и это не повторный запрос
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Пытаемся обновить токены
        const tokens = localStorage.getItem('auth_tokens');
        if (tokens) {
          const { refreshToken } = JSON.parse(tokens);
          
          if (refreshToken) {
            const refreshResponse = await axios.post(
              `${apiClient.defaults.baseURL}/auth/refresh`,
              { refreshToken }
            );

            if (refreshResponse.data.success) {
              const { accessToken, refreshToken: newRefreshToken } = refreshResponse.data.data;
              
              // Обновляем токены в localStorage
              localStorage.setItem('auth_tokens', JSON.stringify({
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
        // Не удалось обновить токены, очищаем данные и перенаправляем на логин
        localStorage.removeItem('auth_tokens');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('auth_company');
        
        // Если мы в браузере, перенаправляем на страницу логина
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    // Проверяем, можно ли повторить запрос
    if (networkError.retryable && originalRequest.url && networkErrorHandler.canRetry(originalRequest.url)) {
      const retryDelay = networkErrorHandler.getRetryDelay(originalRequest.url);
      
      if (retryDelay > 0) {
        // Ждем перед повторной попыткой
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }

      // Регистрируем попытку
      networkErrorHandler.registerRetry(originalRequest.url);
      
      // Повторяем запрос
      return apiClient(originalRequest);
    }

    // Логируем ошибки для отладки
    if (error.response) {
      console.error('API Error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        url: error.config?.url,
        method: error.config?.method,
        data: error.response.data,
        networkError: networkError
      });
    }

    return Promise.reject(error);
  }
);

// Экспорт клиента
export { apiClient };
export default apiClient; 