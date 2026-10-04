import { logger } from '../utils/logger';
import { config as appConfig } from '../config';
import { 
  AIRecommendationType, 
  AIConfidenceLevel, 
  AIPriority,
  AIContext,
  AIInsight
} from '@ostatokpro/shared';

import { prisma } from '../database/connection';

/** Ответ OpenAI-совместимого Chat Completions API (Yandex AI Studio, GigaChat-прокси, локальные LLM). */
interface ChatCompletionResponse {
  choices: Array<{
    message: {
      content: string;
    };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface AIResponse {
  success: boolean;
  data: any;
  metadata: {
    model: string;
    tokensUsed: number;
    processingTime: number;
    confidence: AIConfidenceLevel;
    timestamp: Date;
  };
  error?: string;
}

export class AIService {
  /**
   * Провайдер LLM настраивается через AI_BASE_URL / AI_API_KEY / AI_MODEL (OpenAI-совместимый API).
   * По умолчанию — Yandex AI Studio: данные обрабатываются в РФ (152-ФЗ, локализация ПДн).
   * В модель передаются только агрегированные товарные данные — без персональных данных покупателей.
   */
  private static async callLLM(
    messages: Array<{ role: string; content: string }>,
    options: { model?: string; temperature?: number; maxTokens?: number } = {}
  ): Promise<ChatCompletionResponse> {
    if (!appConfig.ai.enabled || !appConfig.ai.apiKey) {
      throw new Error('AI-ассистент отключён: задайте AI_ENABLED=true и AI_API_KEY');
    }
    const model = options.model || appConfig.ai.model;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${appConfig.ai.apiKey}`,
      'Content-Type': 'application/json',
    };
    if (appConfig.ai.folderId) headers['OpenAI-Project'] = appConfig.ai.folderId;

    const response = await fetch(`${appConfig.ai.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: appConfig.ai.folderId && !model.startsWith('gpt://') ? `gpt://${appConfig.ai.folderId}/${model}` : model,
        messages,
        temperature: options.temperature ?? appConfig.ai.temperature,
        max_tokens: options.maxTokens ?? appConfig.ai.maxTokens,
        stream: false,
      }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      logger.error('LLM API error', { status: response.status, body: errorText.slice(0, 500) });
      throw new Error(`LLM API error: ${response.status}`);
    }
    return (await response.json()) as ChatCompletionResponse;
  }

  // Генерация системного промпта для разных типов рекомендаций
  private static generateSystemPrompt(type: AIRecommendationType, context: AIContext): string {
    const basePrompt = `Ты - AI-ассистент для системы управления складом и продажами OstatokPro. 
Твоя задача - анализировать данные и давать умные рекомендации для оптимизации бизнеса.

Контекст:
- Пользователь: ${context.userId}
- Компания: ${context.companyId}
- Роль пользователя: ${context.userRole || 'менеджер'}

Ты должен отвечать на русском языке в формате JSON.`;

    switch (type) {
      case AIRecommendationType.PURCHASE:
        return `${basePrompt}

Анализируй данные о продажах, остатках и трендах для рекомендаций по закупкам.
Верни JSON с полями:
- recommendedQuantity: рекомендуемое количество для закупки
- reason: обоснование рекомендации
- confidence: уровень уверенности (low/medium/high)
- priority: приоритет (low/medium/high/critical)
- expectedROI: ожидаемая доходность
- estimatedCost: примерная стоимость закупки
- estimatedRevenue: ожидаемая выручка
- riskFactors: массив рисков
- alternatives: альтернативные варианты`;

      case AIRecommendationType.PRICING:
        return `${basePrompt}

Анализируй рыночные цены, спрос и конкурентов для рекомендаций по ценообразованию.
Верни JSON с полями:
- recommendedPrice: рекомендуемая цена
- priceChange: процент изменения цены
- reason: обоснование
- confidence: уровень уверенности
- priority: приоритет
- marketAnalysis: анализ рынка с ценами конкурентов
- demandForecast: прогноз спроса`;

      case AIRecommendationType.INVENTORY:
        return `${basePrompt}

Анализируй остатки, оборачиваемость и хранение для оптимизации запасов.
Верни JSON с полями:
- recommendationType: тип рекомендации (restock/reduce/liquidate/relocate)
- recommendedAction: рекомендуемое действие
- reason: обоснование
- confidence: уровень уверенности
- priority: приоритет
- impact: влияние на бизнес
- timeline: временные рамки`;

      case AIRecommendationType.MARKETING:
        return `${basePrompt}

Анализируй продажи и поведение клиентов для маркетинговых рекомендаций.
Верни JSON с полями:
- strategy: рекомендуемая стратегия
- channels: каналы продвижения
- budget: рекомендуемый бюджет
- expectedResults: ожидаемые результаты`;

      default:
        return basePrompt;
    }
  }

  // Получение данных для анализа
  private static async getAnalysisData(context: AIContext, productId?: string): Promise<any> {
    try {
      // Получаем данные о продуктах и продажах
      const products = await prisma.product.findMany({
        where: {
          user: {
            companyId: context.companyId
          }
        },
        include: {
          inventory: true
        },
        take: 100 // ограничиваем для производительности
      });

      // Получаем данные о заказах
      const orders = await prisma.order.findMany({
        where: {
          user: {
            companyId: context.companyId
          }
        },
        take: 1000,
        orderBy: {
          createdAt: 'desc'
        }
      });

      // Получаем данные о сессиях сканирования
      const scanSessions = await prisma.scanSession.findMany({
        where: {
          user: {
            companyId: context.companyId
          }
        },
        take: 500,
        orderBy: {
          createdAt: 'desc'
        }
      });

      return {
        products: products.map(p => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          barcode: p.barcode,
          costPrice: p.costPrice,
          sellingPrice: p.sellingPrice,
          inventory: p.inventory ? {
            quantity: p.inventory.quantity,
            availableQuantity: p.inventory.availableQuantity,
            reservedQuantity: p.inventory.reservedQuantity,
            lastUpdated: p.inventory.lastUpdated
          } : null,
          createdAt: p.createdAt
        })),
        orders: orders.map(o => ({
          id: o.id,
          status: o.status,
          totalAmount: o.totalAmount,
          marketplace: o.marketplace,
          createdAt: o.createdAt
        })),
        scanSessions: scanSessions.map(s => ({
          id: s.id,
          status: s.status,
          scannedItems: s.scannedItems,
          createdAt: s.createdAt
        })),
        productId,
        analysisDate: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Error getting analysis data:', error);
      throw error;
    }
  }

  // Основной метод для получения AI рекомендаций
  static async getRecommendation(
    type: AIRecommendationType,
    context: AIContext,
    productId?: string,
    customPrompt?: string
  ): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      logger.info(`Getting AI recommendation for type: ${type}`, { 
        userId: context.userId, 
        companyId: context.companyId,
        productId 
      });

      // Получаем данные для анализа
      const analysisData = await this.getAnalysisData(context, productId);
      
      // Генерируем системный промпт
      const systemPrompt = this.generateSystemPrompt(type, context);
      
      // Формируем пользовательский промпт
      const userPrompt = customPrompt || this.generateUserPrompt(type, analysisData, productId);
      
      // Вызываем LLM
      const response = await this.callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]);

      const aiContent = response.choices[0]?.message?.content;
      if (!aiContent) {
        throw new Error('Empty response from AI');
      }

      // Парсим JSON ответ
      let parsedResponse;
      try {
        parsedResponse = JSON.parse(aiContent);
      } catch (parseError) {
        logger.warn('Failed to parse AI response as JSON, using raw text:', aiContent);
        parsedResponse = {
          message: aiContent,
          confidence: AIConfidenceLevel.MEDIUM,
          priority: AIPriority.MEDIUM
        };
      }

      const processingTime = Date.now() - startTime;

      // Формируем ответ
      const aiResponse: AIResponse = {
        success: true,
        data: parsedResponse,
        metadata: {
          model: appConfig.ai.model,
          tokensUsed: response.usage?.total_tokens || 0,
          processingTime,
          confidence: parsedResponse.confidence || AIConfidenceLevel.MEDIUM,
          timestamp: new Date()
        }
      };

      // Сохраняем рекомендацию в базу данных
      await this.saveRecommendation(type, context, aiResponse, productId);

      return aiResponse;
    } catch (error) {
      logger.error('AI recommendation failed:', error);
      
      return {
        success: false,
        data: null as any,
        metadata: {
          model: appConfig.ai.model,
          tokensUsed: 0,
          processingTime: Date.now() - startTime,
          confidence: AIConfidenceLevel.LOW,
          timestamp: new Date()
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Генерация пользовательского промпта
  private static generateUserPrompt(_type: AIRecommendationType, data: any, productId?: string): string {
    const dataSummary = {
      totalProducts: data.products.length,
      totalOrders: data.orders.length,
      totalScanSessions: data.scanSessions.length,
      lowStockProducts: data.products.filter((p: any) => p.inventory?.quantity <= 10).length,
      topSellingProducts: data.products.slice(0, 5).map((p: any) => ({
        name: p.name,
        sku: p.sku,
        stock: p.inventory?.quantity || 0
      }))
    };

    let prompt = `Проанализируй следующие данные и дай рекомендацию:

Данные компании:
- Всего товаров: ${dataSummary.totalProducts}
- Всего заказов: ${dataSummary.totalOrders}
- Сессий сканирования: ${dataSummary.totalScanSessions}
- Товаров с низким остатком: ${dataSummary.lowStockProducts}

Топ товары:
${dataSummary.topSellingProducts.map((p: any) => `- ${p.name} (${p.sku}): ${p.stock} шт.`).join('\n')}`;

    if (productId) {
      const product = data.products.find((p: any) => p.id === productId);
      if (product) {
        prompt += `\n\nАнализируемый товар:
- Название: ${product.name}
- SKU: ${product.sku}
- Остаток: ${product.inventory?.quantity || 0} шт.
- Цена закупки: ${product.costPrice || 0} ₽
- Цена продажи: ${product.sellingPrice || 0} ₽`;
      }
    }

    prompt += `\n\nДай конкретную рекомендацию на основе этих данных.`;

    return prompt;
  }

  // Сохранение рекомендации в базу данных
  private static async saveRecommendation(
    type: AIRecommendationType,
    context: AIContext,
    response: AIResponse,
    productId?: string
  ): Promise<void> {
    try {
      // Здесь можно добавить сохранение в базу данных
      // Например, создать таблицу ai_recommendations
      logger.info('AI recommendation generated successfully', {
        type,
        userId: context.userId,
        companyId: context.companyId,
        productId,
        confidence: response.metadata.confidence
      });
    } catch (error) {
      logger.error('Failed to save AI recommendation:', error);
    }
  }

  // Получение рекомендаций по закупкам
  static async getPurchaseRecommendations(context: AIContext, productId?: string): Promise<AIResponse> {
    return this.getRecommendation(AIRecommendationType.PURCHASE, context, productId);
  }

  // Получение рекомендаций по ценообразованию
  static async getPricingRecommendations(context: AIContext, productId?: string): Promise<AIResponse> {
    return this.getRecommendation(AIRecommendationType.PRICING, context, productId);
  }

  // Получение рекомендаций по управлению запасами
  static async getInventoryRecommendations(context: AIContext, productId?: string): Promise<AIResponse> {
    return this.getRecommendation(AIRecommendationType.INVENTORY, context, productId);
  }

  // Получение маркетинговых рекомендаций
  static async getMarketingRecommendations(context: AIContext, productId?: string): Promise<AIResponse> {
    return this.getRecommendation(AIRecommendationType.MARKETING, context, productId);
  }

  // AI чат для общих вопросов
  static async chatWithAI(
    message: string,
    context: AIContext,
    _sessionId?: string
  ): Promise<AIResponse> {
    const startTime = Date.now();
    
    try {
      const systemPrompt = `Ты - AI-ассистент для системы управления складом OstatokPro. 
Помогай пользователям с вопросами по управлению складом, продажам, маркетплейсам и аналитике.
Отвечай на русском языке, будь полезным и конкретным.

Контекст пользователя:
- Роль: ${context.userRole || 'менеджер'}
- Компания: ${context.companyId}
- Текущая страница: ${context.currentPage || 'не указана'}`;

      const response = await this.callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ]);

      const aiContent = response.choices[0]?.message?.content;
      const processingTime = Date.now() - startTime;

      return {
        success: true,
        data: {
          type: 'chat',
          message: aiContent,
          suggestions: this.generateSuggestions(message)
        },
        metadata: {
          model: appConfig.ai.model,
          tokensUsed: response.usage?.total_tokens || 0,
          processingTime,
          confidence: AIConfidenceLevel.HIGH,
          timestamp: new Date()
        }
      };
    } catch (error) {
      logger.error('AI chat failed:', error);
      
      return {
        success: false,
        data: {
          type: 'chat',
          message: 'Извините, произошла ошибка при обработке вашего запроса.',
          suggestions: []
        },
        metadata: {
          model: appConfig.ai.model,
          tokensUsed: 0,
          processingTime: Date.now() - startTime,
          confidence: AIConfidenceLevel.LOW,
          timestamp: new Date()
        },
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Генерация предложений для чата
  private static generateSuggestions(message: string): string[] {
    const suggestions = [
      'Как оптимизировать остатки товаров?',
      'Какие товары нужно заказать?',
      'Как повысить прибыльность?',
      'Анализ продаж за месяц',
      'Рекомендации по ценообразованию'
    ];

    // Простая логика для релевантных предложений
    if (message.toLowerCase().includes('остатк')) {
      return ['Как рассчитать оптимальный остаток?', 'Какие товары заканчиваются?'];
    }
    if (message.toLowerCase().includes('цена')) {
      return ['Как установить конкурентную цену?', 'Анализ цен конкурентов'];
    }
    if (message.toLowerCase().includes('продаж')) {
      return ['Тренды продаж', 'Топ товары по продажам'];
    }

    return suggestions.slice(0, 3);
  }

  // Получение AI инсайтов для дашборда
  static async getAIInsights(context: AIContext): Promise<AIInsight[]> {
    try {
      const analysisData = await this.getAnalysisData(context);
      
      const insights: AIInsight[] = [];

      // Анализ низких остатков
      const lowStockProducts = analysisData.products.filter((p: any) => 
        p.inventory?.quantity <= 10 && p.inventory?.quantity > 0
      );
      
      if (lowStockProducts.length > 0) {
        insights.push({
          type: 'risk',
          title: 'Низкие остатки товаров',
          description: `У ${lowStockProducts.length} товаров остаток менее 10 штук`,
          impact: 'high',
          actionable: true,
          recommendations: [
            'Заказать товары с низким остатком',
            'Настроить автоматические уведомления',
            'Проанализировать скорость продаж'
          ]
        });
      }

      // Анализ неликвидных товаров
      const slowMovingProducts = analysisData.products.filter((p: any) => 
        p.inventory?.quantity > 50 && !analysisData.orders.some((o: any) => 
          o.createdAt > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        )
      );

      if (slowMovingProducts.length > 0) {
        insights.push({
          type: 'opportunity',
          title: 'Возможность оптимизации запасов',
          description: `У ${slowMovingProducts.length} товаров высокий остаток при низких продажах`,
          impact: 'medium',
          actionable: true,
          recommendations: [
            'Рассмотреть снижение цен',
            'Запустить маркетинговую кампанию',
            'Переместить товары в более доступное место'
          ]
        });
      }

      return insights;
    } catch (error) {
      logger.error('Failed to get AI insights:', error);
      return [];
    }
  }
}
