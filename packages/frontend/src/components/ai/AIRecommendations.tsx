import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  SparklesIcon,
  ShoppingCartIcon,
  CurrencyDollarIcon,
  CubeIcon,
  MegaphoneIcon,
  BoltIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { aiService } from '../../services/aiService';
import { AIRecommendationType, AIResponse } from '@ostatokpro/shared';

interface AIRecommendationsProps {
  productId?: string;
  context?: string;
  onRecommendationApply?: (recommendation: any) => void;
}

export const AIRecommendations: React.FC<AIRecommendationsProps> = ({
  productId,
  context,
  onRecommendationApply
}) => {
  const [selectedType, setSelectedType] = useState<AIRecommendationType>(AIRecommendationType.PURCHASE);
  const [customPrompt, setCustomPrompt] = useState('');
  const queryClient = useQueryClient();

  // Получение рекомендаций
  const { data: recommendation, isLoading, error, refetch } = useQuery({
    queryKey: ['ai-recommendation', selectedType, productId],
    queryFn: async () => {
      switch (selectedType) {
        case AIRecommendationType.PURCHASE:
          return aiService.getPurchaseRecommendations(productId);
        case AIRecommendationType.PRICING:
          return aiService.getPricingRecommendations(productId);
        case AIRecommendationType.INVENTORY:
          return aiService.getInventoryRecommendations(productId);
        case AIRecommendationType.MARKETING:
          return aiService.getMarketingRecommendations(productId);
        default:
          return aiService.getRecommendation({
            type: selectedType,
            productId,
            customPrompt
          });
      }
    },
    enabled: false, // Загружаем только по запросу
    retry: 1
  });

  // Мутация для применения рекомендации
  const applyMutation = useMutation({
    mutationFn: async (recommendation: any) => {
      // Здесь можно добавить логику применения рекомендации
      // Например, обновление цены, заказ товаров и т.д.
      return Promise.resolve();
    },
    onSuccess: () => {
      toast.success('Рекомендация применена');
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Ошибка при применении рекомендации');
    }
  });

  // Обработка получения рекомендации
  const handleGetRecommendation = () => {
    refetch();
  };

  // Обработка применения рекомендации
  const handleApplyRecommendation = (recommendation: any) => {
    applyMutation.mutate(recommendation);
    onRecommendationApply?.(recommendation);
  };

  // Получение иконки для типа рекомендации
  const getTypeIcon = (type: AIRecommendationType) => {
    switch (type) {
      case AIRecommendationType.PURCHASE:
        return <ShoppingCartIcon className="h-5 w-5" />;
      case AIRecommendationType.PRICING:
        return <CurrencyDollarIcon className="h-5 w-5" />;
      case AIRecommendationType.INVENTORY:
        return <CubeIcon className="h-5 w-5" />;
      case AIRecommendationType.MARKETING:
        return <MegaphoneIcon className="h-5 w-5" />;
      case AIRecommendationType.OPTIMIZATION:
        return <BoltIcon className="h-5 w-5" />;
      default:
        return <SparklesIcon className="h-5 w-5" />;
    }
  };

  // Получение цвета для уровня уверенности
  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Получение цвета для приоритета
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'high':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-green-600 bg-green-50 border-green-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const recommendationTypes = [
    { type: AIRecommendationType.PURCHASE, label: 'Закупки', icon: getTypeIcon(AIRecommendationType.PURCHASE) },
    { type: AIRecommendationType.PRICING, label: 'Ценообразование', icon: getTypeIcon(AIRecommendationType.PRICING) },
    { type: AIRecommendationType.INVENTORY, label: 'Запасы', icon: getTypeIcon(AIRecommendationType.INVENTORY) },
    { type: AIRecommendationType.MARKETING, label: 'Маркетинг', icon: getTypeIcon(AIRecommendationType.MARKETING) },
    { type: AIRecommendationType.OPTIMIZATION, label: 'Оптимизация', icon: getTypeIcon(AIRecommendationType.OPTIMIZATION) }
  ];

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Заголовок */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <SparklesIcon className="h-6 w-6 text-blue-600 mr-2" />
          <h2 className="text-xl font-semibold text-gray-900">AI Рекомендации</h2>
        </div>
        <div className="text-sm text-gray-500">
          {productId ? 'Для выбранного товара' : 'Общие рекомендации'}
        </div>
      </div>

      {/* Выбор типа рекомендации */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Тип рекомендации:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          {recommendationTypes.map(({ type, label, icon }) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`flex items-center justify-center p-3 rounded-lg border transition-colors ${
                selectedType === type
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              <div className="flex flex-col items-center">
                {icon}
                <span className="text-xs mt-1">{label}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Кастомный промпт */}
      {selectedType === AIRecommendationType.OPTIMIZATION && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Дополнительные требования:
          </label>
          <textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Опишите, что именно вы хотите оптимизировать..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            rows={3}
          />
        </div>
      )}

      {/* Кнопка получения рекомендации */}
      <div className="mb-6">
        <button
          onClick={handleGetRecommendation}
          disabled={isLoading}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Получение рекомендации...
            </>
          ) : (
            <>
              <SparklesIcon className="h-4 w-4 mr-2" />
              Получить рекомендацию
            </>
          )}
        </button>
      </div>

      {/* Ошибка */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-600 mr-2" />
            <span className="text-red-800">
              Ошибка при получении рекомендации: {(error as any)?.message || 'Неизвестная ошибка'}
            </span>
          </div>
        </div>
      )}

      {/* Результат рекомендации */}
      {recommendation && recommendation.success && (
        <div className="space-y-4">
          {/* Основная информация */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center">
                {getTypeIcon(selectedType)}
                <span className="ml-2 font-medium text-blue-900">
                  {aiService.getRecommendationTypeName(selectedType)}
                </span>
              </div>
              <div className="flex space-x-2">
                {/* Уровень уверенности */}
                <span className={`px-2 py-1 rounded text-xs border ${getConfidenceColor((recommendation.data as any)?.confidence || 'medium')}`}>
                  {aiService.getConfidenceText((recommendation.data as any)?.confidence || 'medium')}
                </span>
                {/* Приоритет */}
                <span className={`px-2 py-1 rounded text-xs border ${getPriorityColor((recommendation.data as any)?.priority || 'medium')}`}>
                  {(recommendation.data as any)?.priority || 'medium'}
                </span>
              </div>
            </div>

            {/* Описание рекомендации */}
            <div className="text-blue-800 mb-3">
              {aiService.formatRecommendation(recommendation.data, selectedType)}
            </div>

            {/* Дополнительные детали */}
            {(recommendation.data as any)?.expectedROI && (
              <div className="text-sm text-blue-700 mb-2">
                <strong>Ожидаемая доходность:</strong> {(recommendation.data as any).expectedROI}%
              </div>
            )}

            {(recommendation.data as any)?.estimatedCost && (
              <div className="text-sm text-blue-700 mb-2">
                <strong>Примерная стоимость:</strong> {(recommendation.data as any).estimatedCost} ₽
              </div>
            )}

            {/* Риски */}
            {(recommendation.data as any)?.riskFactors && (recommendation.data as any).riskFactors.length > 0 && (
              <div className="mt-3">
                <div className="text-sm font-medium text-blue-900 mb-1">Риски:</div>
                <ul className="text-sm text-blue-700 list-disc list-inside">
                  {(recommendation.data as any).riskFactors.map((risk: string, index: number) => (
                    <li key={index}>{risk}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Альтернативы */}
            {(recommendation.data as any)?.alternatives && (recommendation.data as any).alternatives.length > 0 && (
              <div className="mt-3">
                <div className="text-sm font-medium text-blue-900 mb-1">Альтернативы:</div>
                <ul className="text-sm text-blue-700 list-disc list-inside">
                  {(recommendation.data as any).alternatives.map((alternative: string, index: number) => (
                    <li key={index}>{alternative}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Метаданные */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center">
                <ClockIcon className="h-4 w-4 mr-1" />
                <span>Время обработки: {recommendation.metadata.processingTime}мс</span>
              </div>
              <div className="flex items-center">
                <CheckCircleIcon className="h-4 w-4 mr-1" />
                <span>Токенов использовано: {recommendation.metadata.tokensUsed}</span>
              </div>
            </div>
          </div>

          {/* Действия */}
          <div className="flex space-x-3">
            <button
              onClick={() => handleApplyRecommendation(recommendation.data)}
              disabled={applyMutation.isPending}
              className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {applyMutation.isPending ? 'Применение...' : 'Применить рекомендацию'}
            </button>
            <button
              onClick={() => aiService.saveToFavorites((recommendation.data as any)?.id || 'temp', selectedType, productId)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Сохранить
            </button>
          </div>
        </div>
      )}

      {/* Пустое состояние */}
      {!recommendation && !isLoading && !error && (
        <div className="text-center py-8 text-gray-500">
          <SparklesIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>Выберите тип рекомендации и нажмите "Получить рекомендацию"</p>
        </div>
      )}
    </div>
  );
};
