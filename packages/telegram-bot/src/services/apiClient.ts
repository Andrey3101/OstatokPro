import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';

// Создаем экземпляр axios
const apiClient: AxiosInstance = axios.create({
  baseURL: process.env.API_BASE_URL || 'http://localhost:3000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Интерцептор для логирования запросов
apiClient.interceptors.request.use(
  (config) => {
    logger.info(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    logger.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Интерцептор для обработки ответов
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    logger.info(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error: AxiosError) => {
    logger.error('API Response Error:', {
      status: error.response?.status,
      url: error.config?.url,
      message: error.message
    });
    return Promise.reject(error);
  }
);

// Сервис для работы с API
export const apiService = {
  // Аутентификация
  async authenticateUser(telegramId: string, email: string): Promise<ApiResponse<{ user: any; token: string }>> {
    try {
      const response = await apiClient.post('/auth/telegram', {
        telegramId,
        email
      });
      return response.data;
    } catch (error) {
      logger.error('Error authenticating user:', error);
      throw error;
    }
  },

  // Пользователи
  async getCurrentUser(): Promise<ApiResponse<{ user: any }>> {
    try {
      const response = await apiClient.get('/users/me');
      return response.data;
    } catch (error) {
      logger.error('Error getting current user:', error);
      throw error;
    }
  },

  // Продукты
  async getProducts(params?: any): Promise<ApiResponse<any[]>> {
    try {
      const response = await apiClient.get('/products', { params });
      return response.data;
    } catch (error) {
      logger.error('Error getting products:', error);
      throw error;
    }
  },

  async getProduct(id: string): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get(`/products/${id}`);
      return response.data;
    } catch (error) {
      logger.error('Error getting product:', error);
      throw error;
    }
  },

  async getProductBySku(sku: string): Promise<ApiResponse<any | null>> {
    try {
      const list = await this.getProducts({ sku });
      const product = Array.isArray(list.data) ? list.data.find((p: any) => p.sku === sku) : undefined;
      return { success: true, data: product ?? null } as ApiResponse<any | null>;
    } catch (error) {
      logger.error('Error getting product by SKU:', error);
      throw error;
    }
  },

  // Заказы
  async getOrders(params?: any): Promise<ApiResponse<any[]>> {
    try {
      const response = await apiClient.get('/orders', { params });
      return response.data;
    } catch (error) {
      logger.error('Error getting orders:', error);
      throw error;
    }
  },

  async getOrder(id: string): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get(`/orders/${id}`);
      return response.data;
    } catch (error) {
      logger.error('Error getting order:', error);
      throw error;
    }
  },

  // Инвентарь
  async getInventory(params?: any): Promise<ApiResponse<any[]>> {
    try {
      const response = await apiClient.get('/inventory', { params });
      return response.data;
    } catch (error) {
      logger.error('Error getting inventory:', error);
      throw error;
    }
  },

  async getProductInventory(productId: string): Promise<ApiResponse<any[]>> {
    try {
      const response = await this.getInventory({ productId });
      return response;
    } catch (error) {
      logger.error('Error getting product inventory:', error);
      throw error;
    }
  },

  // Склады
  async getWarehouses(): Promise<ApiResponse<any[]>> {
    try {
      const response = await apiClient.get('/warehouses');
      return response.data;
    } catch (error) {
      logger.error('Error getting warehouses:', error);
      throw error;
    }
  },

  // Клиенты
  async getCustomers(params?: any): Promise<ApiResponse<any[]>> {
    try {
      const response = await apiClient.get('/customers', { params });
      return response.data;
    } catch (error) {
      logger.error('Error getting customers:', error);
      throw error;
    }
  },

  // Аналитика
  async getDailyReport(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/analytics/daily');
      return response.data;
    } catch (error) {
      logger.error('Error getting daily report:', error);
      throw error;
    }
  },

  async getWeeklyReport(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/analytics/weekly');
      return response.data;
    } catch (error) {
      logger.error('Error getting weekly report:', error);
      throw error;
    }
  },

  async getMonthlyReport(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/analytics/monthly');
      return response.data;
    } catch (error) {
      logger.error('Error getting monthly report:', error);
      throw error;
    }
  },

  async getAnalytics(params?: any): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/analytics', { params });
      return response.data;
    } catch (error) {
      logger.error('Error getting analytics:', error);
      throw error;
    }
  },

  // Системный статус
  async getSystemHealth(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/health');
      return response.data;
    } catch (error) {
      logger.error('Error getting system health:', error);
      throw error;
    }
  },

  async getDetailedSystemStatus(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/detailed');
      return response.data;
    } catch (error) {
      logger.error('Error getting detailed system status:', error);
      throw error;
    }
  },

  async getPerformanceMetrics(): Promise<ApiResponse<any[]>> {
    try {
      const response = await apiClient.get('/system/performance');
      return response.data;
    } catch (error) {
      logger.error('Error getting performance metrics:', error);
      throw error;
    }
  },

  async getServicesStatus(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/services');
      return response.data;
    } catch (error) {
      logger.error('Error getting services status:', error);
      throw error;
    }
  },

  async getActiveAlerts(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/alerts');
      return response.data;
    } catch (error) {
      logger.error('Error getting active alerts:', error);
      throw error;
    }
  },

  async getUptimeStats(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/uptime');
      return response.data;
    } catch (error) {
      logger.error('Error getting uptime stats:', error);
      throw error;
    }
  },

  async getRecentErrors(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/errors');
      return response.data;
    } catch (error) {
      logger.error('Error getting recent errors:', error);
      throw error;
    }
  },

  // Синхронизация
  async getSyncStatus(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/sync/status');
      return response.data;
    } catch (error) {
      logger.error('Error getting sync status:', error);
      throw error;
    }
  },

  async startSync(request: any): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.post('/system/sync/start', request);
      return response.data;
    } catch (error) {
      logger.error('Error starting sync:', error);
      throw error;
    }
  },

  async stopSync(): Promise<ApiResponse<null>> {
    try {
      const response = await apiClient.post('/system/sync/stop');
      return response.data;
    } catch (error) {
      logger.error('Error stopping sync:', error);
      throw error;
    }
  },

  async forceSync(request: any): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.post('/system/sync/force', request);
      return response.data;
    } catch (error) {
      logger.error('Error forcing sync:', error);
      throw error;
    }
  },

  async getSyncErrors(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/sync/errors');
      return response.data;
    } catch (error) {
      logger.error('Error getting sync errors:', error);
      throw error;
    }
  },

  async getSyncSchedule(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/sync/schedule');
      return response.data;
    } catch (error) {
      logger.error('Error getting sync schedule:', error);
      throw error;
    }
  },

  // Поддержка
  async getSystemStatus(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/system/health');
      return response.data;
    } catch (error) {
      logger.error('Error getting system status:', error);
      throw error;
    }
  },

  async getBillingInfo(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/billing');
      return response.data;
    } catch (error) {
      logger.error('Error getting billing info:', error);
      throw error;
    }
  },

  async getFeatureRequests(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/support/features');
      return response.data;
    } catch (error) {
      logger.error('Error getting feature requests:', error);
      throw error;
    }
  },

  async getBugReports(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/support/bugs');
      return response.data;
    } catch (error) {
      logger.error('Error getting bug reports:', error);
      throw error;
    }
  },

  async getTicketStatus(ticketNumber: string): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get(`/support/tickets/${ticketNumber}`);
      return response.data;
    } catch (error) {
      logger.error('Error getting ticket status:', error);
      throw error;
    }
  },

  // Настройки
  async getNotificationSettings(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/notifications');
      return response.data;
    } catch (error) {
      logger.error('Error getting notification settings:', error);
      throw error;
    }
  },

  async getTelegramSettings(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/telegram');
      return response.data;
    } catch (error) {
      logger.error('Error getting telegram settings:', error);
      throw error;
    }
  },

  async getEmailSettings(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/email');
      return response.data;
    } catch (error) {
      logger.error('Error getting email settings:', error);
      throw error;
    }
  },

  async getReportSettings(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/reports');
      return response.data;
    } catch (error) {
      logger.error('Error getting report settings:', error);
      throw error;
    }
  },

  async getAlertSettings(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/alerts');
      return response.data;
    } catch (error) {
      logger.error('Error getting alert settings:', error);
      throw error;
    }
  },

  async getDashboardSettings(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/dashboard');
      return response.data;
    } catch (error) {
      logger.error('Error getting dashboard settings:', error);
      throw error;
    }
  },

  async getAccessSettings(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/access');
      return response.data;
    } catch (error) {
      logger.error('Error getting access settings:', error);
      throw error;
    }
  },

  // Подключение аккаунтов
  async sendLinkCode(data: { email: string; telegramId: string }): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.post('/auth/send-link-code', data);
      return response.data;
    } catch (error) {
      logger.error('Error sending link code:', error);
      throw error;
    }
  },

  async verifyLinkCode(data: { code: string; telegramId: string }): Promise<ApiResponse<{ user: any }>> {
    try {
      const response = await apiClient.post('/auth/verify-link-code', data);
      return response.data;
    } catch (error) {
      logger.error('Error verifying link code:', error);
      throw error;
    }
  },

  async linkByToken(data: { token: string; telegramId: string }): Promise<ApiResponse<{ user: any }>> {
    try {
      const response = await apiClient.post('/auth/link-by-token', data);
      return response.data;
    } catch (error) {
      logger.error('Error linking by token:', error);
      throw error;
    }
  },

  async disconnectTelegram(data: { telegramId: string }): Promise<ApiResponse<null>> {
    try {
      const response = await apiClient.post('/auth/disconnect-telegram', data);
      return response.data;
    } catch (error) {
      logger.error('Error disconnecting telegram:', error);
      throw error;
    }
  },

  async refreshTelegramToken(data: { telegramId: string }): Promise<ApiResponse<{ token: string; expiresAt: string }>> {
    try {
      const response = await apiClient.post('/auth/refresh-telegram-token', data);
      return response.data;
    } catch (error) {
      logger.error('Error refreshing telegram token:', error);
      throw error;
    }
  },

  // Статистика пользователя
  async getUserStats(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/users/stats');
      return response.data;
    } catch (error) {
      logger.error('Error getting user stats:', error);
      throw error;
    }
  },

  // Telegram уведомления
  async getTelegramNotificationSettings(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/telegram-notifications/settings');
      return response.data;
    } catch (error) {
      logger.error('Error getting telegram notification settings:', error);
      throw error;
    }
  },

  async getTelegramNotificationStats(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/telegram-notifications/stats');
      return response.data;
    } catch (error) {
      logger.error('Error getting telegram notification stats:', error);
      throw error;
    }
  },

  // Telegram уведомления - новые методы
  async createLinkRequest(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.post('/telegram-notifications/link');
      return response.data;
    } catch (error) {
      logger.error('Error creating link request:', error);
      throw error;
    }
  },

  async confirmLink(data: { token: string; telegramId: string }): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.post('/telegram-notifications/confirm', data);
      return response.data;
    } catch (error) {
      logger.error('Error confirming link:', error);
      throw error;
    }
  },

  async unlinkTelegram(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.post('/telegram-notifications/unlink');
      return response.data;
    } catch (error) {
      logger.error('Error unlinking telegram:', error);
      throw error;
    }
  },

  async toggleNotifications(enabled: boolean): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.post('/telegram-notifications/toggle', { enabled });
      return response.data;
    } catch (error) {
      logger.error('Error toggling notifications:', error);
      throw error;
    }
  },

  async getTelegramStatus(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/telegram-notifications/status');
      return response.data;
    } catch (error) {
      logger.error('Error getting telegram status:', error);
      throw error;
    }
  },

  async getLinkHistory(): Promise<ApiResponse<any>> {
    try {
      const response = await apiClient.get('/telegram-notifications/history');
      return response.data;
    } catch (error) {
      logger.error('Error getting link history:', error);
      throw error;
    }
  }
};

// Утилиты для форматирования
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB'
  }).format(amount);
};

export const formatDate = (date: string): string => {
  return new Date(date).toLocaleString('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const formatShortDate = (date: string): string => {
  return new Date(date).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

export const truncateText = (text: string, maxLength: number = 50): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

// Экспорт
export { apiClient };
export default apiService;
