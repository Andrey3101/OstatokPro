import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  ChartBarIcon,
  TruckIcon,
  PencilIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import { productService } from '../../services/productService';

interface Product {
  id: string;
  name: string;
  sku: string;
  description?: string;
  category?: string;
  brand?: string;
  price: number;
  costPrice?: number;
  marketplaceCommission?: number;
  packagingCost?: number;
  shippingCost?: number;
  totalCost?: number;
  recommendedPrice?: number;
  profitMargin?: number;
  netProfit?: number;
  images: string[];
  status: string;
  createdAt: string;
}

interface ProductCardProps {
  product: Product;
  onEdit?: (product: Product) => void;
  onView?: (product: Product) => void;
  showCalculations?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ 
  product,
  onEdit, 
  onView,
  showCalculations = true 
}) => {
  const [isCalculating, setIsCalculating] = useState(false);
  const queryClient = useQueryClient();

  // Мутация для обновления расчетов
  const updateCalculationsMutation = useMutation({
    mutationFn: () => productService.updateCalculations(product.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Расчеты обновлены');
      setIsCalculating(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Ошибка обновления расчетов');
      setIsCalculating(false);
    }
  });

  // Обновление расчетов
  const handleUpdateCalculations = () => {
    setIsCalculating(true);
    updateCalculationsMutation.mutate();
  };

  // Форматирование цены
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB'
    }).format(price);
  };

  // Форматирование процентов
  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  // Получение цвета для маржи прибыли
  const getProfitMarginColor = (margin: number) => {
    if (margin >= 30) return 'text-green-600';
    if (margin >= 15) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-200">
      {/* Изображение товара */}
      <div className="relative h-48 bg-gray-100 rounded-t-lg overflow-hidden">
        {product.images && product.images.length > 0 ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="h-16 w-16 bg-gray-300 rounded-full flex items-center justify-center">
              <span className="text-gray-600 text-2xl">📦</span>
            </div>
          </div>
        )}
        
        {/* Статус товара */}
        <div className="absolute top-2 right-2">
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            product.status === 'ACTIVE' 
              ? 'bg-green-100 text-green-800'
              : 'bg-red-100 text-red-800'
          }`}>
            {product.status === 'ACTIVE' ? 'Активен' : 'Неактивен'}
          </span>
        </div>
      </div>

      {/* Информация о товаре */}
      <div className="p-4">
        {/* Название и SKU */}
        <div className="mb-3">
          <h3 className="text-lg font-semibold text-gray-900 truncate" title={product.name}>
            {product.name}
          </h3>
          <p className="text-sm text-gray-600">SKU: {product.sku}</p>
          {product.brand && (
            <p className="text-sm text-gray-600">Бренд: {product.brand}</p>
          )}
        </div>

        {/* Основные цены */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-sm text-gray-600">Цена продажи</p>
            <p className="text-lg font-bold text-gray-900">
              {formatPrice(product.price)}
            </p>
          </div>
          {product.costPrice && (
            <div>
              <p className="text-sm text-gray-600">Закупочная цена</p>
              <p className="text-lg font-semibold text-blue-600">
                {formatPrice(product.costPrice)}
              </p>
            </div>
          )}
        </div>

        {/* Расчеты прибыльности */}
        {showCalculations && product.costPrice && (
          <div className="border-t border-gray-200 pt-4 mb-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-gray-900 flex items-center">
                <ChartBarIcon className="h-4 w-4 mr-2" />
                Расчет прибыльности
              </h4>
              <button
                onClick={handleUpdateCalculations}
                disabled={isCalculating}
                className="text-xs text-blue-600 hover:text-blue-800 disabled:text-gray-400"
              >
                {isCalculating ? 'Обновление...' : 'Обновить'}
              </button>
            </div>

            {/* Логистические затраты */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="bg-gray-50 rounded p-2">
                <div className="flex items-center text-xs text-gray-600 mb-1">
                  <TruckIcon className="h-3 w-3 mr-1" />
                  Доставка
                </div>
                <p className="text-sm font-medium">
                  {formatPrice(product.shippingCost || 0)}
                </p>
              </div>
              <div className="bg-gray-50 rounded p-2">
                <div className="flex items-center text-xs text-gray-600 mb-1">
                  <span className="h-3 w-3 mr-1">📦</span>
                  Упаковка
                </div>
                <p className="text-sm font-medium">
                  {formatPrice(product.packagingCost || 0)}
                </p>
              </div>
            </div>

            {/* Комиссия маркетплейса */}
            {product.marketplaceCommission && (
              <div className="bg-yellow-50 rounded p-2 mb-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-600">Комиссия маркетплейса</span>
                  <span className="text-sm font-medium text-yellow-800">
                    {formatPercentage(product.marketplaceCommission)}
                  </span>
                </div>
                <p className="text-sm text-gray-900">
                  {formatPrice((product.price * product.marketplaceCommission) / 100)}
                </p>
              </div>
            )}

            {/* Результаты расчетов */}
            {product.totalCost && product.recommendedPrice && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Общая себестоимость:</span>
                  <span className="font-medium">{formatPrice(product.totalCost)}</span>
                </div>
                
                {product.recommendedPrice && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Рекомендуемая цена:</span>
                    <span className="font-medium text-green-600">
                      {formatPrice(product.recommendedPrice)}
                    </span>
                  </div>
                )}
                
                {product.profitMargin && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Маржа прибыли:</span>
                    <span className={`font-medium ${getProfitMarginColor(product.profitMargin)}`}>
                      {formatPercentage(product.profitMargin)}
                    </span>
                  </div>
                )}
                
                {product.netProfit && (
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-gray-900">Чистая прибыль:</span>
                    <span className="text-green-600">
                      {formatPrice(product.netProfit)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Действия */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
          <div className="flex space-x-2">
            {onView && (
              <button
                onClick={() => onView(product)}
                className="inline-flex items-center px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <EyeIcon className="h-4 w-4 mr-1" />
                Просмотр
              </button>
            )}
            {onEdit && (
              <button
                onClick={() => onEdit(product)}
                className="inline-flex items-center px-3 py-1 border border-blue-300 rounded-md text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100"
              >
                <PencilIcon className="h-4 w-4 mr-1" />
                Редактировать
              </button>
            )}
          </div>
          
          {/* Индикатор прибыльности */}
          {product.profitMargin && (
            <div className={`text-xs px-2 py-1 rounded-full ${
              product.profitMargin >= 30 
                ? 'bg-green-100 text-green-800'
                : product.profitMargin >= 15
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-red-100 text-red-800'
            }`}>
              {formatPercentage(product.profitMargin)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}; 