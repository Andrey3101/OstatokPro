import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { paymentService, CreatePaymentRequest } from '../services/paymentService';
import PaymentMethodSelector from '../components/payment/PaymentMethodSelector';
import CardInput from '../components/payment/CardInput';

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  period: string;
  features: string[];
  popular?: boolean;
}

interface CardData {
  number: string;
  expMonth: string;
  expYear: string;
  cvv: string;
  holderName: string;
}

const UpgradePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState<string>('basic');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('');
  const [cardData, setCardData] = useState<CardData>({
    number: '',
    expMonth: '',
    expYear: '',
    cvv: '',
    holderName: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string>('');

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

    if (!selectedPaymentMethod) {
      setError('Выберите способ оплаты');
      return;
    }

    // Проверяем данные карты для методов, требующих их
    if (['card', 'yookassa', 'tinkoff'].includes(selectedPaymentMethod)) {
      const isCardValid = paymentService.validateCardNumber(cardData.number) &&
                         paymentService.validateExpiryDate(cardData.expMonth, cardData.expYear) &&
                         paymentService.validateCVV(cardData.cvv, paymentService.detectCardBrand(cardData.number)) &&
                         cardData.holderName.length > 0;

      if (!isCardValid) {
        setError('Проверьте данные карты');
        return;
      }
    }

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const paymentRequest: CreatePaymentRequest = {
        planId: selectedPlan,
        paymentMethod: selectedPaymentMethod
      };

      // Добавляем данные карты если нужно
      if (['card', 'yookassa', 'tinkoff'].includes(selectedPaymentMethod)) {
        paymentRequest.cardData = {
          number: cardData.number.replace(/\D/g, ''),
          expMonth: parseInt(cardData.expMonth),
          expYear: parseInt(cardData.expYear),
          cvv: cardData.cvv,
          holderName: cardData.holderName
        };
      }

      const response = await paymentService.createSubscriptionPayment(paymentRequest);

      if (response.success && response.data) {
        setSuccess('Платеж создан успешно!');
        setPaymentStatus(response.data.status);

        // Если есть URL для оплаты (ЮKassa, Тинькофф), открываем его
        if (response.data.paymentUrl) {
          paymentService.openPaymentPage(response.data.paymentUrl);
          
          // Начинаем отслеживание статуса платежа
          if (response.data.paymentId) {
            paymentService.pollPaymentStatus(
              response.data.paymentId,
              (status) => {
                setPaymentStatus(status);
                if (status === 'COMPLETED') {
                  setSuccess('Платеж успешно завершен! Подписка активирована.');
                  setTimeout(() => navigate('/dashboard'), 2000);
                } else if (status === 'FAILED' || status === 'CANCELLED') {
                  setError('Платеж не был завершен. Попробуйте еще раз.');
                }
              }
            );
          }
        } else {
          // Для Stripe или других методов без URL
          setSuccess('Платеж обрабатывается...');
          setTimeout(() => navigate('/dashboard'), 2000);
        }
      } else {
        setError(response.error?.message || 'Ошибка при создании платежа');
      }
    } catch (error: any) {
      console.error('Payment error:', error);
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

        {success && (
          <div className="max-w-3xl mx-auto mb-8">
            <div className="rounded-md bg-green-50 p-4">
              <div className="text-sm text-green-700">{success}</div>
              {paymentStatus && (
                <div className="text-xs text-green-600 mt-1">
                  Статус: {paymentStatus}
                </div>
              )}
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
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Оплата</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Выбор метода оплаты */}
              <div>
                <PaymentMethodSelector
                  selectedMethod={selectedPaymentMethod}
                  onMethodChange={setSelectedPaymentMethod}
                  disabled={isLoading}
                />
              </div>

              {/* Ввод данных карты */}
              <div>
                {['card', 'yookassa', 'tinkoff'].includes(selectedPaymentMethod) && (
                  <CardInput
                    onCardDataChange={setCardData}
                    disabled={isLoading}
                  />
                )}

                {selectedPaymentMethod === 'bank_transfer' && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium text-gray-900">Банковский перевод</h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600 mb-2">
                        Для оплаты банковским переводом свяжитесь с нами:
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        Email: billing@ostatokpro.com
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        Телефон: +7 (800) 123-45-67
                      </p>
                    </div>
                  </div>
                )}

                {!selectedPaymentMethod && (
                  <div className="text-center py-8">
                    <div className="text-gray-500">
                      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                      <h3 className="mt-2 text-sm font-medium text-gray-900">Выберите способ оплаты</h3>
                      <p className="mt-1 text-sm text-gray-500">Сначала выберите удобный способ оплаты</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Сводка заказа */}
            <div className="mt-8 border-t pt-6">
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
                disabled={isLoading || !selectedPaymentMethod}
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-md transition-colors"
              >
                {isLoading ? 'Обработка платежа...' : 'Оплатить'}
              </button>

              <p className="text-xs text-gray-500 text-center mt-4">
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