import { z } from 'zod';

// Enum для типов AI рекомендаций
export enum AIRecommendationType {
  PURCHASE = 'purchase',
  PRICING = 'pricing',
  INVENTORY = 'inventory',
  MARKETING = 'marketing',
  OPTIMIZATION = 'optimization'
}

// Enum для уровней уверенности
export enum AIConfidenceLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

// Enum для приоритетов рекомендаций
export enum AIPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Схема для AI рекомендации по закупкам
export const PurchaseRecommendationSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string(),
  currentStock: z.number().int().min(0),
  recommendedQuantity: z.number().int().min(0),
  reason: z.string(),
  confidence: z.nativeEnum(AIConfidenceLevel),
  priority: z.nativeEnum(AIPriority),
  expectedROI: z.number().min(0),
  estimatedCost: z.number().min(0),
  estimatedRevenue: z.number().min(0),
  riskFactors: z.array(z.string()),
  alternatives: z.array(z.string()),
  createdAt: z.date(),
  validUntil: z.date()
});

// Схема для AI рекомендации по ценообразованию
export const PricingRecommendationSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string(),
  currentPrice: z.number().min(0),
  recommendedPrice: z.number().min(0),
  priceChange: z.number(), // процент изменения
  reason: z.string(),
  confidence: z.nativeEnum(AIConfidenceLevel),
  priority: z.nativeEnum(AIPriority),
  marketAnalysis: z.object({
    competitorPrices: z.array(z.object({
      marketplace: z.string(),
      price: z.number(),
      seller: z.string()
    })),
    averageMarketPrice: z.number(),
    pricePosition: z.enum(['below', 'average', 'above'])
  }),
  demandForecast: z.object({
    expectedSalesChange: z.number(), // процент
    elasticity: z.number()
  }),
  createdAt: z.date(),
  validUntil: z.date()
});

// Схема для AI рекомендации по управлению запасами
export const InventoryRecommendationSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string(),
  recommendationType: z.enum(['restock', 'reduce', 'liquidate', 'relocate']),
  currentStock: z.number().int().min(0),
  recommendedAction: z.string(),
  reason: z.string(),
  confidence: z.nativeEnum(AIConfidenceLevel),
  priority: z.nativeEnum(AIPriority),
  impact: z.object({
    costSavings: z.number().min(0),
    revenueImpact: z.number(),
    storageOptimization: z.number().min(0)
  }),
  timeline: z.object({
    immediate: z.boolean(),
    suggestedDate: z.date().optional(),
    deadline: z.date().optional()
  }),
  createdAt: z.date(),
  validUntil: z.date()
});

// Схема для AI анализа продаж
export const SalesAnalysisSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string(),
  analysisType: z.enum(['trend', 'seasonality', 'anomaly', 'forecast']),
  period: z.object({
    start: z.date(),
    end: z.date()
  }),
  insights: z.array(z.string()),
  recommendations: z.array(z.string()),
  confidence: z.nativeEnum(AIConfidenceLevel),
  dataPoints: z.array(z.object({
    date: z.date(),
    value: z.number(),
    context: z.string().optional()
  })),
  createdAt: z.date()
});

// Схема для AI чата
export const AIChatMessageSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  timestamp: z.date(),
  metadata: z.object({
    tokensUsed: z.number().optional(),
    processingTime: z.number().optional(),
    model: z.string().optional()
  }).optional()
});

// Схема для AI сессии
export const AIChatSessionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  title: z.string(),
  context: z.object({
    currentPage: z.string().optional(),
    selectedProduct: z.string().optional(),
    selectedInventory: z.string().optional(),
    userRole: z.string().optional()
  }),
  messages: z.array(AIChatMessageSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
  isActive: z.boolean()
});

// Схема для AI конфигурации
export const AIConfigSchema = z.object({
  model: z.string().default('deepseek-chat'),
  temperature: z.number().min(0).max(2).default(0.7),
  maxTokens: z.number().int().min(1).max(4000).default(2000),
  systemPrompt: z.string(),
  enableContext: z.boolean().default(true),
  enableRecommendations: z.boolean().default(true),
  enableChat: z.boolean().default(true)
});

// Схема для AI запроса
export const AIRequestSchema = z.object({
  type: z.nativeEnum(AIRecommendationType),
  context: z.object({
    userId: z.string().uuid(),
    companyId: z.string().uuid(),
    data: z.record(z.any()) // дополнительные данные контекста
  }),
  prompt: z.string(),
  config: AIConfigSchema.optional()
});

// Схема для AI ответа
export const AIResponseSchema = z.object({
  success: z.boolean(),
  data: z.union([
    PurchaseRecommendationSchema,
    PricingRecommendationSchema,
    InventoryRecommendationSchema,
    SalesAnalysisSchema,
    z.object({
      type: z.literal('chat'),
      message: z.string(),
      suggestions: z.array(z.string()).optional()
    })
  ]),
  metadata: z.object({
    model: z.string(),
    tokensUsed: z.number(),
    processingTime: z.number(),
    confidence: z.nativeEnum(AIConfidenceLevel),
    timestamp: z.date()
  }),
  error: z.string().optional()
});

// Типы для экспорта
export type PurchaseRecommendation = z.infer<typeof PurchaseRecommendationSchema>;
export type PricingRecommendation = z.infer<typeof PricingRecommendationSchema>;
export type InventoryRecommendation = z.infer<typeof InventoryRecommendationSchema>;
export type SalesAnalysis = z.infer<typeof SalesAnalysisSchema>;
export type AIChatMessage = z.infer<typeof AIChatMessageSchema>;
export type AIChatSession = z.infer<typeof AIChatSessionSchema>;
export type AIConfig = z.infer<typeof AIConfigSchema>;
export type AIRequest = z.infer<typeof AIRequestSchema>;
export type AIResponse = z.infer<typeof AIResponseSchema>;

// Интерфейсы для удобства
export interface AIRecommendationBase {
  id: string;
  productId: string;
  productName: string;
  reason: string;
  confidence: AIConfidenceLevel;
  priority: AIPriority;
  createdAt: Date;
  validUntil: Date;
}

export interface AIContext {
  userId: string;
  companyId: string;
  currentPage?: string;
  selectedProduct?: string;
  selectedInventory?: string;
  userRole?: string;
  additionalData?: Record<string, any>;
}

export interface AIInsight {
  type: 'trend' | 'anomaly' | 'opportunity' | 'risk';
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  actionable: boolean;
  recommendations: string[];
}

