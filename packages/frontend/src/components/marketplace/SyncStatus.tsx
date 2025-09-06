import React from 'react';
import { CheckCircleIcon, XCircleIcon, ClockIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

interface SyncStatusProps {
  lastSync: string | null;
  syncStatus: string;
  isSyncing?: boolean;
}

export const SyncStatus: React.FC<SyncStatusProps> = ({
  lastSync,
  syncStatus,
  isSyncing = false
}) => {
  const getStatusInfo = () => {
    if (isSyncing) {
      return {
        icon: ArrowPathIcon,
        color: 'text-blue-600',
        bgColor: 'bg-blue-100',
        text: 'Синхронизация...',
        animate: true
      };
    }

    if (!lastSync) {
      return {
        icon: ClockIcon,
        color: 'text-gray-600',
        bgColor: 'bg-gray-100',
        text: 'Никогда не синхронизировалось',
        animate: false
      };
    }

    if (syncStatus === 'success') {
      return {
        icon: CheckCircleIcon,
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        text: 'Успешно',
        animate: false
      };
    }

    return {
      icon: XCircleIcon,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      text: 'Ошибка',
      animate: false
    };
  };

  const statusInfo = getStatusInfo();
  const Icon = statusInfo.icon;

  return (
    <div className="flex items-center space-x-2">
      <div className={`p-1 rounded-full ${statusInfo.bgColor}`}>
        <Icon className={`h-4 w-4 ${statusInfo.color} ${statusInfo.animate ? 'animate-spin' : ''}`} />
      </div>
      <div>
        <div className={`text-sm font-medium ${statusInfo.color}`}>
          {statusInfo.text}
        </div>
        {lastSync && (
          <div className="text-xs text-gray-500">
            {new Date(lastSync).toLocaleString('ru-RU')}
          </div>
        )}
      </div>
    </div>
  );
};

// Компонент для отображения результатов синхронизации
interface SyncResultProps {
  productsUpdated: number;
  ordersUpdated: number;
  errors: string[];
  lastSync: string;
}

export const SyncResult: React.FC<SyncResultProps> = ({
  productsUpdated,
  ordersUpdated,
  errors,
  lastSync
}) => {
  return (
    <div className="bg-white rounded-lg border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-900">Результат синхронизации</h4>
        <span className="text-xs text-gray-500">
          {new Date(lastSync).toLocaleString('ru-RU')}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">{productsUpdated}</div>
          <div className="text-xs text-gray-500">Товаров обновлено</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">{ordersUpdated}</div>
          <div className="text-xs text-gray-500">Заказов обновлено</div>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3">
          <div className="text-sm font-medium text-red-800 mb-2">Ошибки:</div>
          <ul className="text-xs text-red-700 space-y-1">
            {errors.map((error, index) => (
              <li key={index}>• {error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

// Компонент для отображения прогресса синхронизации
interface SyncProgressProps {
  current: number;
  total: number;
  currentMarketplace?: string;
}

export const SyncProgress: React.FC<SyncProgressProps> = ({
  current,
  total,
  currentMarketplace
}) => {
  const percentage = total > 0 ? (current / total) * 100 : 0;

  return (
    <div className="bg-white rounded-lg border p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-900">Синхронизация маркетплейсов</span>
        <span className="text-sm text-gray-500">{current} из {total}</span>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
        <div 
          className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>
      
      {currentMarketplace && (
        <div className="text-xs text-gray-600">
          Синхронизация: {currentMarketplace}
        </div>
      )}
    </div>
  );
};
