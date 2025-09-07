import React, { useState, useEffect } from 'react';
import { paymentService } from '../../services/paymentService';

interface CardInputProps {
  onCardDataChange: (cardData: CardData) => void;
  disabled?: boolean;
}

export interface CardData {
  number: string;
  expMonth: string;
  expYear: string;
  cvv: string;
  holderName: string;
}

const CardInput: React.FC<CardInputProps> = ({ onCardDataChange, disabled = false }) => {
  const [cardData, setCardData] = useState<CardData>({
    number: '',
    expMonth: '',
    expYear: '',
    cvv: '',
    holderName: ''
  });

  const [errors, setErrors] = useState<Partial<CardData>>({});
  const [cardBrand, setCardBrand] = useState<string>('');

  useEffect(() => {
    onCardDataChange(cardData);
  }, [cardData, onCardDataChange]);

  const validateCardNumber = (number: string): boolean => {
    const cleanNumber = number.replace(/\D/g, '');
    return paymentService.validateCardNumber(cleanNumber);
  };

  const validateExpiryDate = (month: string, year: string): boolean => {
    if (!month || !year) return false;
    return paymentService.validateExpiryDate(month, year);
  };

  const validateCVV = (cvv: string): boolean => {
    if (!cvv) return false;
    return paymentService.validateCVV(cvv, cardBrand);
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    const formatted = paymentService.formatCardNumber(value);
    const brand = paymentService.detectCardBrand(value);
    
    setCardData(prev => ({ ...prev, number: formatted }));
    setCardBrand(brand);

    // Валидация
    if (value.length > 0) {
      const isValid = validateCardNumber(value);
      setErrors(prev => ({
        ...prev,
        number: isValid ? '' : 'Неверный номер карты'
      }));
    } else {
      setErrors(prev => ({ ...prev, number: '' }));
    }
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    const formatted = paymentService.formatExpiryDate(value);
    
    const [month, year] = formatted.split('/');
    setCardData(prev => ({ ...prev, expMonth: month || '', expYear: year || '' }));

    // Валидация
    if (month && year) {
      const isValid = validateExpiryDate(month, year);
      setErrors(prev => ({
        ...prev,
        expMonth: isValid ? '' : 'Неверная дата истечения',
        expYear: isValid ? '' : 'Неверная дата истечения'
      }));
    } else {
      setErrors(prev => ({ ...prev, expMonth: '', expYear: '' }));
    }
  };

  const handleCVVChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setCardData(prev => ({ ...prev, cvv: value }));

    // Валидация
    if (value.length > 0) {
      const isValid = validateCVV(value);
      setErrors(prev => ({
        ...prev,
        cvv: isValid ? '' : 'Неверный CVV код'
      }));
    } else {
      setErrors(prev => ({ ...prev, cvv: '' }));
    }
  };

  const handleHolderNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase();
    setCardData(prev => ({ ...prev, holderName: value }));
  };

  const getCardBrandIcon = (brand: string): string => {
    switch (brand) {
      case 'Visa': return '💳';
      case 'MasterCard': return '💳';
      case 'American Express': return '💳';
      case 'МИР': return '💳';
      default: return '💳';
    }
  };

  const isFormValid = (): boolean => {
    return (
      validateCardNumber(cardData.number) &&
      validateExpiryDate(cardData.expMonth, cardData.expYear) &&
      validateCVV(cardData.cvv) &&
      cardData.holderName.length > 0
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Номер карты
        </label>
        <div className="relative">
          <input
            type="text"
            placeholder="1234 5678 9012 3456"
            value={cardData.number}
            onChange={handleCardNumberChange}
            disabled={disabled}
            maxLength={19}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.number ? 'border-red-300' : 'border-gray-300'
            } ${disabled ? 'bg-gray-100' : ''}`}
          />
          {cardBrand && (
            <div className="absolute right-3 top-2 text-lg">
              {getCardBrandIcon(cardBrand)}
            </div>
          )}
        </div>
        {errors.number && (
          <p className="mt-1 text-sm text-red-600">{errors.number}</p>
        )}
        {cardBrand && cardBrand !== 'Unknown' && (
          <p className="mt-1 text-sm text-gray-500">Тип карты: {cardBrand}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Срок действия
          </label>
          <input
            type="text"
            placeholder="MM/YY"
            value={`${cardData.expMonth}${cardData.expYear ? '/' + cardData.expYear : ''}`}
            onChange={handleExpiryChange}
            disabled={disabled}
            maxLength={5}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.expMonth ? 'border-red-300' : 'border-gray-300'
            } ${disabled ? 'bg-gray-100' : ''}`}
          />
          {errors.expMonth && (
            <p className="mt-1 text-sm text-red-600">{errors.expMonth}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            CVV
          </label>
          <input
            type="text"
            placeholder="123"
            value={cardData.cvv}
            onChange={handleCVVChange}
            disabled={disabled}
            maxLength={4}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              errors.cvv ? 'border-red-300' : 'border-gray-300'
            } ${disabled ? 'bg-gray-100' : ''}`}
          />
          {errors.cvv && (
            <p className="mt-1 text-sm text-red-600">{errors.cvv}</p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Имя владельца карты
        </label>
        <input
          type="text"
          placeholder="IVAN IVANOV"
          value={cardData.holderName}
          onChange={handleHolderNameChange}
          disabled={disabled}
          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            errors.holderName ? 'border-red-300' : 'border-gray-300'
          } ${disabled ? 'bg-gray-100' : ''}`}
        />
        {errors.holderName && (
          <p className="mt-1 text-sm text-red-600">{errors.holderName}</p>
        )}
      </div>

      {/* Индикатор валидности формы */}
      <div className="flex items-center space-x-2">
        <div className={`w-3 h-3 rounded-full ${isFormValid() ? 'bg-green-500' : 'bg-gray-300'}`}></div>
        <span className="text-sm text-gray-600">
          {isFormValid() ? 'Данные карты корректны' : 'Заполните все поля корректно'}
        </span>
      </div>
    </div>
  );
};

export default CardInput;
