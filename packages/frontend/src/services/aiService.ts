import { apiClient } from './apiClient';
import { 
  AIRecommendationType, 
  AIResponse, 
  AIInsight,
  AIContext 
} from '@ostatokpro/shared';

export interface AIRecommendationRequest {
  type: AIRecommendationType;
  productId?: string;
  customPrompt?: string;
}

export interface AIChatRequest {
  message: string;
  sessionId?: string;
}

export interface AIStats {
  totalRequests: number;
  requestsByType: Record<string, number>;
  averageResponseTime: number;
  successRate: number;
  tokensUsed: number;
  lastRequest: string | null;
}

export interface AIConfig {
  model: string;
  temperature: number;
  maxTokens: number;
  enableContext: boolean;
  enableRecommendations: boolean;
  enableChat: boolean;
  supportedTypes: string[];
  rateLimits: {
    requestsPerMinute: number;
    requestsPerHour: number;
    requestsPerDay: number;
  };
}

export const aiService = {
  // Получение рекомендаций по закупкам
  async getPurchaseRecommendations(productId?: string): Promise<AIResponse> {
    const params = productId ? { productId } : {};
    const response = await apiClient.get<AIResponse>('/ai/recommendations/purchase', { params });
    return response.data;
  },

  // Получение рекомендаций по ценообразованию
  async getPricingRecommendations(productId?: string): Promise<AIResponse> {
    const params = productId ? { productId } : {};
    const response = await apiClient.get<AIResponse>('/ai/recommendations/pricing', { params });
    return response.data;
  },

  // Получение рекомендаций по управлению запасами
  async getInventoryRecommendations(productId?: string): Promise<AIResponse> {
    const params = productId ? { productId } : {};
    const response = await apiClient.get<AIResponse>('/ai/recommendations/inventory', { params });
    return response.data;
  },

  // Получение маркетинговых рекомендаций
  async getMarketingRecommendations(productId?: string): Promise<AIResponse> {
    const params = productId ? { productId } : {};
    const response = await apiClient.get<AIResponse>('/ai/recommendations/marketing', { params });
    return response.data;
  },

  // Универсальный метод для получения рекомендаций
  async getRecommendation(request: AIRecommendationRequest): Promise<AIResponse> {
    const response = await apiClient.post<AIResponse>('/ai/recommendations', request);
    return response.data;
  },

  // Получение рекомендаций для конкретного товара
  async getProductRecommendations(productId: string, type: AIRecommendationType): Promise<AIResponse> {
    const response = await apiClient.get<AIResponse>(`/ai/recommendations/product/${productId}`, {
      params: { type }
    });
    return response.data;
  },

  // AI чат
  async chat(request: AIChatRequest): Promise<AIResponse> {
    const response = await apiClient.post<AIResponse>('/ai/chat', request);
    return response.data;
  },

  // Получение AI инсайтов для дашборда
  async getInsights(): Promise<{
    insights: AIInsight[];
    totalInsights: number;
    criticalInsights: number;
    actionableInsights: number;
  }> {
    const response = await apiClient.get('/ai/insights');
    return response.data.data;
  },

  // Получение статистики использования AI
  async getStats(): Promise<AIStats> {
    const response = await apiClient.get<{ data: AIStats }>('/ai/stats');
    return response.data.data;
  },

  // Тестирование подключения к AI
  async testConnection(): Promise<{
    connected: boolean;
    responseTime: number;
    model: string;
    tokensUsed: number;
    message: string;
  }> {
    const response = await apiClient.get('/ai/test');
    return response.data.data;
  },

  // Получение истории AI запросов
  async getHistory(): Promise<{
    history: any[];
    totalRequests: number;
    lastRequest: string | null;
  }> {
    const response = await apiClient.get('/ai/history');
    return response.data.data;
  },

  // Сохранение избранной рекомендации
  async saveToFavorites(recommendationId: string, type: string, productId?: string): Promise<void> {
    await apiClient.post('/ai/favorites', {
      recommendationId,
      type,
      productId
    });
  },

  // Получение избранных рекомендаций
  async getFavorites(): Promise<{
    favorites: any[];
    total: number;
  }> {
    const response = await apiClient.get('/ai/favorites');
    return response.data.data;
  },

  // Удаление избранной рекомендации
  async removeFromFavorites(id: string): Promise<void> {
    await apiClient.delete(`/ai/favorites/${id}`);
  },

  // Получение конфигурации AI
  async getConfig(): Promise<AIConfig> {
    const response = await apiClient.get<{ data: AIConfig }>('/ai/config');
    return response.data.data;
  },

  // Обновление конфигурации AI (только для админов)
  async updateConfig(config: Partial<AIConfig>): Promise<AIConfig> {
    const response = await apiClient.put<{ data: AIConfig }>('/ai/config', config);
    return response.data.data;
  },

  // Вспомогательные методы для работы с AI

  // Форматирование рекомендации для отображения
  formatRecommendation(recommendation: any, type: AIRecommendationType): string {
    switch (type) {
      case AIRecommendationType.PURCHASE:
        return `Рекомендуется закупить ${recommendation.recommendedQuantity || 'N/A'} единиц товара "${recommendation.productName || 'Неизвестный товар'}". Причина: ${recommendation.reason || 'Не указана'}`;
      
      case AIRecommendationType.PRICING:
        return `Рекомендуется установить цену ${recommendation.recommendedPrice || 'N/A'} ₽ (изменение на ${recommendation.priceChange || 0}%). Причина: ${recommendation.reason || 'Не указана'}`;
      
      case AIRecommendationType.INVENTORY:
        return `Рекомендация по запасам: ${recommendation.recommendedAction || 'Не указано'}. Причина: ${recommendation.reason || 'Не указана'}`;
      
      case AIRecommendationType.MARKETING:
        return `Маркетинговая стратегия: ${recommendation.strategy || 'Не указана'}. Каналы: ${recommendation.channels?.join(', ') || 'Не указаны'}`;
      
      default:
        return recommendation.reason || 'Рекомендация получена';
    }
  },

  // Получение уровня уверенности в текстовом виде
  getConfidenceText(confidence: string): string {
    switch (confidence) {
      case 'high':
        return 'Высокая уверенность';
      case 'medium':
        return 'Средняя уверенность';
      case 'low':
        return 'Низкая уверенность';
      default:
        return 'Неизвестно';
    }
  },

  // Получение цвета для уровня уверенности
  getConfidenceColor(confidence: string): string {
    switch (confidence) {
      case 'high':
        return 'text-green-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  },

  // Получение иконки для типа рекомендации
  getRecommendationIcon(type: AIRecommendationType): string {
    switch (type) {
      case AIRecommendationType.PURCHASE:
        return '🛒';
      case AIRecommendationType.PRICING:
        return '💰';
      case AIRecommendationType.INVENTORY:
        return '📦';
      case AIRecommendationType.MARKETING:
        return '📢';
      case AIRecommendationType.OPTIMIZATION:
        return '⚡';
      default:
        return '🤖';
    }
  },

  // Получение названия типа рекомендации
  getRecommendationTypeName(type: AIRecommendationType): string {
    switch (type) {
      case AIRecommendationType.PURCHASE:
        return 'Закупки';
      case AIRecommendationType.PRICING:
        return 'Ценообразование';
      case AIRecommendationType.INVENTORY:
        return 'Управление запасами';
      case AIRecommendationType.MARKETING:
        return 'Маркетинг';
      case AIRecommendationType.OPTIMIZATION:
        return 'Оптимизация';
      default:
        return 'Общие рекомендации';
    }
  },

  // Проверка доступности AI функций
  async checkAvailability(): Promise<boolean> {
    try {
      const response = await this.testConnection();
      return response.connected;
    } catch (error) {
      console.error('AI availability check failed:', error);
      return false;
    }
  },

  // Получение предложений для чата
  getChatSuggestions(context?: string): string[] {
    const baseSuggestions = [
      'Как оптимизировать остатки товаров?',
      'Какие товары нужно заказать?',
      'Как повысить прибыльность?',
      'Анализ продаж за месяц',
      'Рекомендации по ценообразованию'
    ];

    if (context) {
      const contextualSuggestions: Record<string, string[]> = {
        'products': [
          'Какие товары продаются лучше всего?',
          'Какие товары нужно заказать?',
          'Анализ прибыльности товаров'
        ],
        'inventory': [
          'Как рассчитать оптимальный остаток?',
          'Какие товары заканчиваются?',
          'Оптимизация складских запасов'
        ],
        'analytics': [
          'Тренды продаж',
          'Анализ эффективности маркетплейсов',
          'Прогноз продаж'
        ],
        'marketplace': [
          'Как повысить рейтинг товаров?',
          'Оптимизация цен на маркетплейсах',
          'Анализ конкурентов'
        ]
      };

      return contextualSuggestions[context] || baseSuggestions;
    }

    return baseSuggestions;
  }
};
