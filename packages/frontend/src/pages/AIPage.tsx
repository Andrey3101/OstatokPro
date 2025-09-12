import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  SparklesIcon,
  LightBulbIcon,
  ChartBarIcon,
  CogIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline';
import { AIRecommendations } from '../components/ai/AIRecommendations';
import { aiService } from '../services/aiService';
import { AIInsight } from '@ostatokpro/shared';

const AIPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'recommendations' | 'insights' | 'chat' | 'settings'>('recommendations');

  // Получение инсайтов
  const { data: insights, isLoading: loadingInsights, refetch: refetchInsights } = useQuery({
    queryKey: ['ai-insights'],
    queryFn: () => aiService.getInsights(),
    refetchInterval: 5 * 60 * 1000, // 5 минут
  });

  // Получение статистики
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['ai-stats'],
    queryFn: () => aiService.getStats(),
    refetchInterval: 10 * 60 * 1000, // 10 минут
  });

  // Получение конфигурации
  const { data: config, isLoading: loadingConfig } = useQuery({
    queryKey: ['ai-config'],
    queryFn: () => aiService.getConfig(),
  });

  // Получение избранных рекомендаций
  const { data: favorites, isLoading: loadingFavorites } = useQuery({
    queryKey: ['ai-favorites'],
    queryFn: () => aiService.getFavorites(),
  });

  const tabs = [
    { id: 'recommendations', label: 'Рекомендации', icon: SparklesIcon },
    { id: 'insights', label: 'Инсайты', icon: LightBulbIcon },
    { id: 'chat', label: 'Чат', icon: ChartBarIcon },
    { id: 'settings', label: 'Настройки', icon: CogIcon }
  ];

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'trend':
        return '📈';
      case 'anomaly':
        return '⚠️';
      case 'opportunity':
        return '💡';
      case 'risk':
        return '🚨';
      default:
        return 'ℹ️';
    }
  };

  const getInsightColor = (impact: string) => {
    switch (impact) {
      case 'high':
        return 'border-red-200 bg-red-50';
      case 'medium':
        return 'border-yellow-200 bg-yellow-50';
      case 'low':
        return 'border-green-200 bg-green-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Заголовок */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">AI Ассистент</h1>
            <p className="text-gray-600">Умные рекомендации для оптимизации вашего бизнеса</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center text-sm text-gray-600">
              <CheckCircleIcon className="h-4 w-4 text-green-500 mr-1" />
              <span>AI онлайн</span>
            </div>
            <button
              onClick={() => refetchInsights()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Обновить данные
            </button>
          </div>
        </div>
      </div>

      {/* Статистика */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="flex items-center">
              <SparklesIcon className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Всего запросов</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalRequests}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="flex items-center">
              <ClockIcon className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Среднее время ответа</p>
                <p className="text-2xl font-bold text-gray-900">{stats.averageResponseTime}мс</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="flex items-center">
              <CheckCircleIcon className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Успешность</p>
                <p className="text-2xl font-bold text-gray-900">{stats.successRate}%</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="flex items-center">
              <CurrencyDollarIcon className="h-8 w-8 text-purple-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Токенов использовано</p>
                <p className="text-2xl font-bold text-gray-900">{stats.tokensUsed}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Навигация по вкладкам */}
      <div className="mb-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Контент вкладок */}
      <div className="space-y-6">
        {/* Рекомендации */}
        {activeTab === 'recommendations' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AIRecommendations />
            
            {/* Избранные рекомендации */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Избранные рекомендации</h3>
              {loadingFavorites ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : favorites && favorites.favorites.length > 0 ? (
                <div className="space-y-3">
                  {favorites.favorites.map((favorite: any, index: number) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{favorite.type}</p>
                          <p className="text-xs text-gray-600">{favorite.savedAt}</p>
                        </div>
                        <button className="text-red-600 hover:text-red-800">
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <SparklesIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Нет избранных рекомендаций</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Инсайты */}
        {activeTab === 'insights' && (
          <div className="space-y-6">
            {loadingInsights ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600">Загрузка инсайтов...</span>
              </div>
            ) : insights && insights.insights.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {insights.insights.map((insight: AIInsight, index: number) => (
                  <div key={index} className={`border rounded-lg p-6 ${getInsightColor(insight.impact)}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center">
                        <span className="text-2xl mr-2">{getInsightIcon(insight.type)}</span>
                        <h3 className="font-semibold text-gray-900">{insight.title}</h3>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs ${
                        insight.actionable ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {insight.actionable ? 'Действие' : 'Информация'}
                      </span>
                    </div>
                    
                    <p className="text-gray-700 mb-4">{insight.description}</p>
                    
                    {insight.recommendations && insight.recommendations.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 mb-2">Рекомендации:</h4>
                        <ul className="text-sm text-gray-700 list-disc list-inside space-y-1">
                          {insight.recommendations.map((rec: string, recIndex: number) => (
                            <li key={recIndex}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <LightBulbIcon className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <p className="text-lg">Нет доступных инсайтов</p>
                <p className="text-sm">AI анализирует ваши данные и скоро предоставит полезные инсайты</p>
              </div>
            )}
          </div>
        )}

        {/* Чат */}
        {activeTab === 'chat' && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Чат</h3>
            <div className="text-center py-12 text-gray-500">
              <ChartBarIcon className="h-16 w-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg">Чат с AI</p>
              <p className="text-sm">Используйте плавающую кнопку AI ассистента для общения</p>
            </div>
          </div>
        )}

        {/* Настройки */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Настройки AI</h3>
            {loadingConfig ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              </div>
            ) : config ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Модель AI
                    </label>
                    <input
                      type="text"
                      value={config.model}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Температура (креативность)
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={config.temperature}
                      disabled
                      className="w-full"
                    />
                    <div className="text-sm text-gray-600 mt-1">{config.temperature}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={config.enableContext}
                      disabled
                      className="mr-2"
                    />
                    <label className="text-sm text-gray-700">Использовать контекст</label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={config.enableRecommendations}
                      disabled
                      className="mr-2"
                    />
                    <label className="text-sm text-gray-700">Рекомендации</label>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={config.enableChat}
                      disabled
                      className="mr-2"
                    />
                    <label className="text-sm text-gray-700">Чат</label>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">Лимиты запросов</h4>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">В минуту:</span>
                      <span className="ml-2 font-medium">{config.rateLimits.requestsPerMinute}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">В час:</span>
                      <span className="ml-2 font-medium">{config.rateLimits.requestsPerHour}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">В день:</span>
                      <span className="ml-2 font-medium">{config.rateLimits.requestsPerDay}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <ExclamationTriangleIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Не удалось загрузить настройки</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIPage;

