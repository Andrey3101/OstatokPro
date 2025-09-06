import React from 'react';

interface StockIndicatorProps {
  currentStock: number;
  minStock: number;
  maxStock?: number;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

// Функция для получения статуса остатка
const getStockStatus = (currentStock: number, minStock: number) => {
  if (currentStock <= 0) {
    return {
      status: 'out-of-stock',
      color: 'bg-red-500',
      textColor: 'text-red-700',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      text: 'Нет в наличии',
      icon: '🔴'
    };
  } else if (currentStock <= minStock) {
    return {
      status: 'low-stock',
      color: 'bg-red-400',
      textColor: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      text: 'Низкий остаток',
      icon: '🟠'
    };
  } else if (currentStock <= minStock * 2) {
    return {
      status: 'medium-stock',
      color: 'bg-yellow-400',
      textColor: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      text: 'Средний остаток',
      icon: '🟡'
    };
  } else {
    return {
      status: 'good-stock',
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      text: 'Достаточно',
      icon: '🟢'
    };
  }
};

export const StockIndicator: React.FC<StockIndicatorProps> = ({
  currentStock,
  minStock,
  maxStock,
  size = 'md',
  showText = true,
  className = ''
}) => {
  const stockStatus = getStockStatus(currentStock, minStock);

  // Размеры индикатора
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Цветовой индикатор */}
      <div className={`${sizeClasses[size]} ${stockStatus.color} rounded-full`} />
      
      {/* Текст с иконкой */}
      {showText && (
        <span className={`${textSizeClasses[size]} ${stockStatus.textColor} font-medium`}>
          <span className="mr-1">{stockStatus.icon}</span>
          {stockStatus.text}
        </span>
      )}
    </div>
  );
};

// Компонент для отображения остатка с цветовой индикацией
export const StockDisplay: React.FC<StockIndicatorProps & {
  showMinMax?: boolean;
  unit?: string;
}> = ({
  currentStock,
  minStock,
  maxStock,
  showMinMax = true,
  unit = 'шт',
  size = 'md',
  className = ''
}) => {
  const status = getStockStatus(currentStock, minStock);

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${status.bgColor} ${status.borderColor} ${className}`}>
      <span className="text-lg">{status.icon}</span>
      <span className={`font-semibold ${status.color}`}>
        {currentStock} {unit}
      </span>
      {showMinMax && (
        <span className={`text-xs ${status.color} opacity-75`}>
          (мин: {minStock}{maxStock ? `, макс: ${maxStock}` : ''})
        </span>
      )}
    </div>
  );
};

// Компонент для таблицы с цветовой индикацией
export const StockTableCell: React.FC<StockIndicatorProps & {
  unit?: string;
}> = ({
  currentStock,
  minStock,
  maxStock,
  unit = 'шт',
  className = ''
}) => {
  const status = getStockStatus(currentStock, minStock);

  return (
    <td className={`px-6 py-4 whitespace-nowrap ${className}`}>
      <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${status.bgColor}`}>
        <span className="text-sm">{status.icon}</span>
        <span className={`text-sm font-medium ${status.color}`}>
          {currentStock} {unit}
        </span>
      </div>
    </td>
  );
};
