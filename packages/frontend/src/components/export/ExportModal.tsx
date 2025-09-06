import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { XMarkIcon, DocumentArrowDownIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import { apiClient } from '../../services/apiClient';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  exportType: 'inventory' | 'products' | 'orders';
  title: string;
}

interface ExportOptions {
  format: 'excel' | 'csv';
  includeCalculations: boolean;
  startDate?: string;
  endDate?: string;
  lowStockOnly?: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  exportType,
  title
}) => {
  const [options, setOptions] = useState<ExportOptions>({
    format: 'excel',
    includeCalculations: true,
    lowStockOnly: false
  });

  const exportMutation = useMutation({
    mutationFn: async (exportOptions: ExportOptions) => {
      const params = new URLSearchParams({
        format: exportOptions.format,
        includeCalculations: exportOptions.includeCalculations.toString()
      });

      if (exportOptions.startDate) params.append('startDate', exportOptions.startDate);
      if (exportOptions.endDate) params.append('endDate', exportOptions.endDate);
      if (exportOptions.lowStockOnly) params.append('lowStockOnly', exportOptions.lowStockOnly.toString());

      const response = await apiClient.get(`/export/${exportType}?${params.toString()}`, {
        responseType: 'blob'
      });

      return response.data;
    },
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${exportType}_${new Date().toISOString().split('T')[0]}.${options.format === 'excel' ? 'xlsx' : 'csv'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Файл успешно экспортирован!');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Ошибка при экспорте');
    }
  });

  const handleExport = () => {
    exportMutation.mutate(options);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Формат экспорта */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Формат файла
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="excel"
                  checked={options.format === 'excel'}
                  onChange={(e) => setOptions({ ...options, format: e.target.value as 'excel' | 'csv' })}
                  className="mr-2"
                />
                <DocumentArrowDownIcon className="h-5 w-5 mr-2 text-green-600" />
                <span className="text-sm">Excel (.xlsx)</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="csv"
                  checked={options.format === 'csv'}
                  onChange={(e) => setOptions({ ...options, format: e.target.value as 'excel' | 'csv' })}
                  className="mr-2"
                />
                <DocumentTextIcon className="h-5 w-5 mr-2 text-blue-600" />
                <span className="text-sm">CSV (.csv)</span>
              </label>
            </div>
          </div>

          {/* Дополнительные опции */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Дополнительные опции
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={options.includeCalculations}
                  onChange={(e) => setOptions({ ...options, includeCalculations: e.target.checked })}
                  className="mr-2"
                />
                <span className="text-sm">Включить расчёты прибыли</span>
              </label>
              
              {exportType === 'inventory' && (
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.lowStockOnly || false}
                    onChange={(e) => setOptions({ ...options, lowStockOnly: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm">Только товары с низким остатком</span>
                </label>
              )}

              {exportType === 'orders' && (
                <>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Дата начала</label>
                    <input
                      type="date"
                      value={options.startDate || ''}
                      onChange={(e) => setOptions({ ...options, startDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Дата окончания</label>
                    <input
                      type="date"
                      value={options.endDate || ''}
                      onChange={(e) => setOptions({ ...options, endDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Отмена
          </button>
          <button
            onClick={handleExport}
            disabled={exportMutation.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {exportMutation.isPending ? 'Экспорт...' : 'Экспортировать'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Компонент для создания шаблонов
export const TemplateModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  templateType: 'purchase' | 'shipment' | 'profit';
}> = ({ isOpen, onClose, templateType }) => {
  const [options, setOptions] = useState({
    lowStockOnly: false,
    startDate: '',
    endDate: ''
  });

  const templateMutation = useMutation({
    mutationFn: async (templateOptions: any) => {
      const params = new URLSearchParams();
      if (templateOptions.lowStockOnly) params.append('lowStockOnly', 'true');
      if (templateOptions.startDate) params.append('startDate', templateOptions.startDate);
      if (templateOptions.endDate) params.append('endDate', templateOptions.endDate);

      const url = templateType === 'shipment' 
        ? `/export/templates/${templateType}` 
        : `/export/templates/${templateType}?${params.toString()}`;

      const response = await apiClient.get(url, {
        responseType: 'blob'
      });

      return response.data;
    },
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${templateType}_template_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Шаблон успешно создан!');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Ошибка при создании шаблона');
    }
  });

  const handleCreateTemplate = () => {
    templateMutation.mutate(options);
  };

  const getTemplateInfo = () => {
    switch (templateType) {
      case 'purchase':
        return {
          title: 'Шаблон закупки',
          description: 'Создать список товаров для закупки с расчётами',
          fields: ['Название товара', 'Артикул', 'Текущий остаток', 'Минимальный остаток', 'Рекомендуемая закупка', 'Закупочная цена', 'Сумма к закупке', 'Приоритет']
        };
      case 'shipment':
        return {
          title: 'Шаблон отгрузки',
          description: 'Создать список заказов к отгрузке',
          fields: ['Номер заказа', 'Клиент', 'Товар', 'Артикул', 'Количество', 'Адрес доставки', 'Статус']
        };
      case 'profit':
        return {
          title: 'Шаблон учёта прибыли',
          description: 'Создать детальный анализ прибыльности по заказам',
          fields: ['Дата заказа', 'Номер заказа', 'Товар', 'Количество', 'Цена продажи', 'Закупочная цена', 'Чистая прибыль', 'Маржа (%)']
        };
      default:
        return { title: '', description: '', fields: [] };
    }
  };

  const templateInfo = getTemplateInfo();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">{templateInfo.title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">{templateInfo.description}</p>
          
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Включаемые поля:</h4>
            <ul className="text-xs text-gray-600 space-y-1">
              {templateInfo.fields.map((field, index) => (
                <li key={index}>• {field}</li>
              ))}
            </ul>
          </div>

          {templateType === 'purchase' && (
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={options.lowStockOnly}
                onChange={(e) => setOptions({ ...options, lowStockOnly: e.target.checked })}
                className="mr-2"
              />
              <span className="text-sm">Только товары с низким остатком</span>
            </label>
          )}

          {templateType === 'profit' && (
            <>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Дата начала</label>
                <input
                  type="date"
                  value={options.startDate}
                  onChange={(e) => setOptions({ ...options, startDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Дата окончания</label>
                <input
                  type="date"
                  value={options.endDate}
                  onChange={(e) => setOptions({ ...options, endDate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Отмена
          </button>
          <button
            onClick={handleCreateTemplate}
            disabled={templateMutation.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {templateMutation.isPending ? 'Создание...' : 'Создать шаблон'}
          </button>
        </div>
      </div>
    </div>
  );
};
