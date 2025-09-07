import React, { useState, useEffect } from 'react';
import { paymentService, PaymentMethod } from '../../services/paymentService';

interface PaymentMethodSelectorProps {
  selectedMethod: string;
  onMethodChange: (method: string) => void;
  disabled?: boolean;
}

const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  selectedMethod,
  onMethodChange,
  disabled = false
}) => {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMethods = async () => {
      try {
        const paymentMethods = await paymentService.getPaymentMethods();
        setMethods(paymentMethods);
        
        // Выбираем первый доступный метод по умолчанию
        if (paymentMethods.length > 0 && !selectedMethod) {
          const defaultMethod = paymentMethods.find(m => m.isAvailable);
          if (defaultMethod) {
            onMethodChange(defaultMethod.id);
          }
        }
      } catch (error) {
        console.error('Error fetching payment methods:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMethods();
  }, [selectedMethod, onMethodChange]);

  if (loading) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-gray-900">Выберите способ оплаты</h3>
        <div className="grid grid-cols-1 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 h-16 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900">Выберите способ оплаты</h3>
      
      <div className="grid grid-cols-1 gap-4">
        {methods.map((method) => (
          <div
            key={method.id}
            className={`relative border rounded-lg p-4 cursor-pointer transition-all ${
              selectedMethod === method.id
                ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500'
                : 'border-gray-300 hover:border-gray-400'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={() => !disabled && onMethodChange(method.id)}
          >
            <div className="flex items-center space-x-3">
              <div className="text-2xl">{method.icon}</div>
              <div className="flex-1">
                <h4 className="text-sm font-medium text-gray-900">{method.name}</h4>
                <p className="text-sm text-gray-500">{method.description}</p>
                <div className="flex items-center space-x-2 mt-1">
                  {method.supportedCurrencies.map((currency) => (
                    <span
                      key={currency}
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800"
                    >
                      {currency}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex-shrink-0">
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method.id}
                  checked={selectedMethod === method.id}
                  onChange={() => !disabled && onMethodChange(method.id)}
                  disabled={disabled}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
              </div>
            </div>
            
            {!method.isAvailable && (
              <div className="absolute inset-0 bg-gray-100 bg-opacity-75 rounded-lg flex items-center justify-center">
                <span className="text-sm text-gray-500 font-medium">Временно недоступен</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {methods.length === 0 && (
        <div className="text-center py-8">
          <div className="text-gray-500">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Нет доступных способов оплаты</h3>
            <p className="mt-1 text-sm text-gray-500">Попробуйте позже или обратитесь в поддержку</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentMethodSelector;
