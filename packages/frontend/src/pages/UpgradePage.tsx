import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  period: string;
  features: string[];
  popular?: boolean;
}

const UpgradePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState<string>('basic');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plans: SubscriptionPlan[] = [
    {
      id: 'basic',
      name: 'Базовый',
      price: 990,
      period: 'месяц',
      features: [
        'До 1000 товаров',
        'До 100 заказов в месяц',
        'Базовая аналитика',
        'Email поддержка',
        'Интеграция с 2 маркетплейсами'
      ]
    },
    {
      id: 'pro',
      name: 'Профессиональный',
      price: 1990,
      period: 'месяц',
      features: [
        'До 10000 товаров',
        'Неограниченные заказы',
        'Расширенная аналитика',
        'Приоритетная поддержка',
        'Интеграция с 5 маркетплейсами',
        'API доступ',
        'Автоматические отчеты'
      ],
      popular: true
    },
    {
      id: 'enterprise',
      name: 'Корпоративный',
      price: 4990,
      period: 'месяц',
      features: [
        'Неограниченные товары',
        'Неограниченные заказы',
        'Полная аналитика',
        'Персональный менеджер',
        'Все интеграции',
        'Полный API доступ',
        'Кастомные отчеты',
        'Белый лейбл'
      ]
    }
  ];

  const handleUpgrade = async () => {
    if (!selectedPlan) {
      setError('Выберите тарифный план');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Здесь будет интеграция с платежной системой
      // Пока что просто симулируем успешную оплату
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // После успешной оплаты перенаправляем на дашборд
      navigate('/dashboard');
    } catch (error) {
      setError('Произошла ошибка при обработке платежа');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Выберите тарифный план
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Получите доступ ко всем возможностям OstatokPro и оптимизируйте свой бизнес
          </p>
        </div>

        {error && (
          <div className="max-w-3xl mx-auto mb-8">
            <div className="rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto mb-12">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative bg-white rounded-lg shadow-lg p-8 ${
                plan.popular ? 'ring-2 ring-blue-500' : ''
              } ${selectedPlan === plan.id ? 'ring-2 ring-blue-500' : ''}`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Популярный
                  </span>
                </div>
              )}
              
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-gray-900">₽{plan.price}</span>
                  <span className="text-gray-600">/{plan.period}</span>
                </div>
                <button
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`w-full py-2 px-4 rounded-md font-medium ${
                    selectedPlan === plan.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                  }`}
                >
                  {selectedPlan === plan.id ? 'Выбран' : 'Выбрать'}
                </button>
              </div>

              <ul className="space-y-3">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <svg className="h-5 w-5 text-green-500 mr-3 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Payment Form */}
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Оплата</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Номер карты
                </label>
                <input
                  type="text"
                  placeholder="1234 5678 9012 3456"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Срок действия
                  </label>
                  <input
                    type="text"
                    placeholder="MM/YY"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CVV
                  </label>
                  <input
                    type="text"
                    placeholder="123"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Имя владельца карты
                </label>
                <input
                  type="text"
                  placeholder="IVAN IVANOV"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="bg-gray-50 p-4 rounded-md">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-medium text-gray-900">
                    {plans.find(p => p.id === selectedPlan)?.name} план
                  </span>
                  <span className="text-2xl font-bold text-gray-900">
                    ₽{plans.find(p => p.id === selectedPlan)?.price}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Списывается ежемесячно
                </p>
              </div>

              <button
                onClick={handleUpgrade}
                disabled={isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-md transition-colors"
              >
                {isLoading ? 'Обработка платежа...' : 'Оплатить'}
              </button>

              <p className="text-xs text-gray-500 text-center">
                Нажимая "Оплатить", вы соглашаетесь с условиями использования и политикой конфиденциальности
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpgradePage; 