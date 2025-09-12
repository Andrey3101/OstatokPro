import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { 
  SparklesIcon, 
  ChatBubbleLeftRightIcon,
  LightBulbIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { aiService } from '../../services/aiService';
import { AIRecommendationType, AIInsight } from '@ostatokpro/shared';

interface AIAssistantProps {
  context?: string;
  productId?: string;
  onRecommendationClick?: (recommendation: any) => void;
}

export const AIAssistant: React.FC<AIAssistantProps> = ({
  context,
  productId,
  onRecommendationClick
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const queryClient = useQueryClient();

  // Проверка доступности AI
  const { data: isAvailable, isLoading: checkingAvailability } = useQuery({
    queryKey: ['ai-availability'],
    queryFn: () => aiService.checkAvailability(),
    staleTime: 5 * 60 * 1000, // 5 минут
    retry: 1
  });

  // Получение инсайтов
  const { data: insights, isLoading: loadingInsights } = useQuery({
    queryKey: ['ai-insights'],
    queryFn: () => aiService.getInsights(),
    enabled: isAvailable,
    refetchInterval: 10 * 60 * 1000, // 10 минут
  });

  // AI чат мутация
  const chatMutation = useMutation({
    mutationFn: (message: string) => aiService.chat({ message }),
    onSuccess: (response) => {
      if (response.success) {
        toast.success('AI ответил на ваш вопрос');
      } else {
        toast.error('Ошибка при получении ответа от AI');
      }
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Ошибка при обращении к AI');
    }
  });

  // Обработка отправки сообщения
  const handleSendMessage = async () => {
    if (!message.trim()) return;

    setIsTyping(true);
    try {
      await chatMutation.mutateAsync(message);
      setMessage('');
    } finally {
      setIsTyping(false);
    }
  };

  // Обработка нажатия Enter
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Получение предложений для чата
  const suggestions = aiService.getChatSuggestions(context);

  if (checkingAvailability) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Проверка доступности AI...</span>
      </div>
    );
  }

  if (!isAvailable) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-center">
          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mr-2" />
          <span className="text-yellow-800">AI-ассистент временно недоступен</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Кнопка открытия AI ассистента */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-lg transition-all duration-200 z-50"
        title="AI Ассистент"
      >
        <SparklesIcon className="h-6 w-6" />
      </button>

      {/* Панель AI ассистента */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50">
          {/* Заголовок */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center">
              <SparklesIcon className="h-5 w-5 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">AI Ассистент</h3>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>

          {/* Инсайты */}
          {insights && insights.insights.length > 0 && (
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center mb-2">
                <LightBulbIcon className="h-4 w-4 text-yellow-500 mr-1" />
                <span className="text-sm font-medium text-gray-700">AI Инсайты</span>
              </div>
              <div className="space-y-2">
                {insights.insights.slice(0, 2).map((insight, index) => (
                  <div
                    key={index}
                    className={`p-2 rounded text-xs ${
                      insight.impact === 'high' 
                        ? 'bg-red-50 text-red-800 border border-red-200'
                        : insight.impact === 'medium'
                        ? 'bg-yellow-50 text-yellow-800 border border-yellow-200'
                        : 'bg-green-50 text-green-800 border border-green-200'
                    }`}
                  >
                    <div className="font-medium">{insight.title}</div>
                    <div className="mt-1">{insight.description}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Чат */}
          <div className="p-4">
            <div className="space-y-3">
              {/* Предложения */}
              <div>
                <span className="text-sm text-gray-600 mb-2 block">Быстрые вопросы:</span>
                <div className="flex flex-wrap gap-2">
                  {suggestions.slice(0, 3).map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => setMessage(suggestion)}
                      className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {/* Поле ввода */}
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Задайте вопрос AI..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  disabled={isTyping}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!message.trim() || isTyping}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {isTyping ? '...' : '→'}
                </button>
              </div>

              {/* Статус */}
              {chatMutation.isPending && (
                <div className="flex items-center text-sm text-gray-600">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                  AI думает...
                </div>
              )}

              {/* Ответ AI */}
              {chatMutation.data && chatMutation.data.success && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-start">
                    <ChatBubbleLeftRightIcon className="h-4 w-4 text-blue-600 mr-2 mt-0.5" />
                    <div className="text-sm text-blue-800">
                      {(chatMutation.data.data as any)?.type === 'chat' && (chatMutation.data.data as any)?.message}
                    </div>
                  </div>
                  
                  {/* Предложения из ответа */}
                  {(chatMutation.data.data as any)?.type === 'chat' && (chatMutation.data.data as any)?.suggestions && (
                    <div className="mt-2">
                      <div className="text-xs text-blue-600 mb-1">Возможно вас заинтересует:</div>
                      <div className="flex flex-wrap gap-1">
                        {(chatMutation.data.data as any).suggestions.map((suggestion: string, index: number) => (
                          <button
                            key={index}
                            onClick={() => setMessage(suggestion)}
                            className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Статистика */}
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 rounded-b-lg">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>AI готов помочь</span>
              <span className="flex items-center">
                <CheckCircleIcon className="h-3 w-3 text-green-500 mr-1" />
                Онлайн
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
