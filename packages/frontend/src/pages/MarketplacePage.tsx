import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../services/apiClient";
import { toast } from "react-hot-toast";
import { 
  PlusIcon, 
  PlayIcon, 
  CheckCircleIcon, 
  XCircleIcon,
  ArrowPathIcon,
  TrashIcon,
  PencilIcon,
  EyeIcon
} from "@heroicons/react/24/outline";

interface Integration {
  id: string;
  name: string;
  type: string;
  status: string;
  apiKey: string | null;
  apiSecret: string | null;
  lastSync: string | null;
  syncStatus: string;
  productsCount: number;
  ordersCount: number;
  createdAt: string;
  updatedAt: string;
}

interface CreateIntegrationForm {
  name: string;
  type: string;
  apiKey: string;
  apiSecret: string;
}

const MarketplacePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingIntegration, setEditingIntegration] = useState<Integration | null>(null);
  const [formData, setFormData] = useState<CreateIntegrationForm>({
    name: '',
    type: '',
    apiKey: '',
    apiSecret: ''
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['marketplaceIntegrations'],
    queryFn: async () => {
      const res = await apiClient.get('/marketplace');
      return res.data;
    }
  });

  const createMutation = useMutation({
    mutationFn: async (payload: CreateIntegrationForm) => {
      return (await apiClient.post('/marketplace', payload)).data;
    },
    onSuccess: () => {
      toast.success('Интеграция создана успешно');
      queryClient.invalidateQueries({ queryKey: ['marketplaceIntegrations'] });
      setIsCreateModalOpen(false);
      setFormData({ name: '', type: '', apiKey: '', apiSecret: '' });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error?.message || 'Ошибка создания интеграции')
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<CreateIntegrationForm> }) => {
      return (await apiClient.put(`/marketplace/${id}`, payload)).data;
    },
    onSuccess: () => {
      toast.success('Интеграция обновлена успешно');
      queryClient.invalidateQueries({ queryKey: ['marketplaceIntegrations'] });
      setIsEditModalOpen(false);
      setEditingIntegration(null);
    },
    onError: (e: any) => toast.error(e?.response?.data?.error?.message || 'Ошибка обновления интеграции')
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => (await apiClient.delete(`/marketplace/${id}`)).data,
    onSuccess: () => {
      toast.success('Интеграция удалена');
      queryClient.invalidateQueries({ queryKey: ['marketplaceIntegrations'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error?.message || 'Ошибка удаления интеграции')
  });

  const testMutation = useMutation({
    mutationFn: async (id: string) => (await apiClient.post(`/marketplace/${id}/test`)).data,
    onSuccess: () => toast.success('Подключение успешно'),
    onError: (e: any) => toast.error(e?.response?.data?.error?.message || 'Ошибка подключения')
  });

  const syncMutation = useMutation({
    mutationFn: async (id: string) => (await apiClient.post(`/marketplace/${id}/sync`)).data,
    onSuccess: (data) => {
      const result = data.data.syncResult;
      toast.success(`Синхронизация завершена: ${result.productsUpdated} товаров, ${result.ordersUpdated} заказов`);
      queryClient.invalidateQueries({ queryKey: ['marketplaceIntegrations'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error?.message || 'Ошибка синхронизации')
  });

  const syncAllMutation = useMutation({
    mutationFn: async () => (await apiClient.post('/marketplace/sync-all')).data,
    onSuccess: (data) => {
      const summary = data.data.summary;
      toast.success(`Синхронизация всех маркетплейсов: ${summary.totalProductsUpdated} товаров, ${summary.totalOrdersUpdated} заказов`);
      queryClient.invalidateQueries({ queryKey: ['marketplaceIntegrations'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.error?.message || 'Ошибка синхронизации')
  });

  const integrations: Integration[] = data?.data?.integrations || [];

  const getMarketplaceIcon = (type: string) => {
    switch (type) {
      case 'ozon':
        return '🟠';
      case 'wildberries':
        return '🟣';
      case 'yandex_market':
        return '🟡';
      default:
        return '📦';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-100';
      case 'inactive':
        return 'text-gray-600 bg-gray-100';
      case 'error':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const handleCreate = () => {
    if (!formData.name || !formData.type || !formData.apiKey) {
      toast.error('Заполните все обязательные поля');
      return;
    }
    createMutation.mutate(formData);
  };

  const handleEdit = (integration: Integration) => {
    setEditingIntegration(integration);
    setFormData({
      name: integration.name,
      type: integration.type,
      apiKey: '',
      apiSecret: ''
    });
    setIsEditModalOpen(true);
  };

  const handleUpdate = () => {
    if (!editingIntegration || !formData.name) {
      toast.error('Заполните все обязательные поля');
      return;
    }
    updateMutation.mutate({
      id: editingIntegration.id,
      payload: formData
    });
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить эту интеграцию?')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Маркетплейсы</h1>
            <p className="text-gray-600">Подключение и синхронизация с маркетплейсами</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => syncAllMutation.mutate()}
              disabled={syncAllMutation.isPending || integrations.length === 0}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              <ArrowPathIcon className="h-5 w-5 mr-2" />
              Синхронизировать все
            </button>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Добавить маркетплейс
            </button>
          </div>
        </div>
      </div>

      {/* Статистика */}
      {integrations.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <p className="text-sm text-gray-600">Всего интеграций</p>
            <p className="text-2xl font-bold">{integrations.length}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <p className="text-sm text-gray-600">Активных</p>
            <p className="text-2xl font-bold">{integrations.filter(i => i.status === 'active').length}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <p className="text-sm text-gray-600">Товаров</p>
            <p className="text-2xl font-bold">{integrations.reduce((sum, i) => sum + i.productsCount, 0)}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <p className="text-sm text-gray-600">Заказов</p>
            <p className="text-2xl font-bold">{integrations.reduce((sum, i) => sum + i.ordersCount, 0)}</p>
          </div>
        </div>
      )}

      {/* Список интеграций */}
      <div className="bg-white rounded-lg shadow-lg border">
        {integrations.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-gray-400 text-6xl mb-4">📦</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Нет подключенных маркетплейсов</h3>
            <p className="text-gray-600 mb-6">Подключите маркетплейсы для автоматической синхронизации товаров и заказов</p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Добавить первый маркетплейс
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Маркетплейс</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Статус</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Товары</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Заказы</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Последняя синхронизация</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {integrations.map((integration) => (
                  <tr key={integration.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-2xl mr-3">{getMarketplaceIcon(integration.type)}</span>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{integration.name}</div>
                          <div className="text-sm text-gray-500 capitalize">{integration.type}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(integration.status)}`}>
                        {integration.status === 'active' ? 'Активна' : 'Неактивна'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {integration.productsCount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {integration.ordersCount}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {integration.lastSync 
                        ? new Date(integration.lastSync).toLocaleString('ru-RU')
                        : 'Никогда'
                      }
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => testMutation.mutate(integration.id)}
                          disabled={testMutation.isPending}
                          className="text-blue-600 hover:text-blue-900 disabled:opacity-50"
                          title="Тест подключения"
                        >
                          <CheckCircleIcon className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => syncMutation.mutate(integration.id)}
                          disabled={syncMutation.isPending}
                          className="text-green-600 hover:text-green-900 disabled:opacity-50"
                          title="Синхронизировать"
                        >
                          <ArrowPathIcon className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleEdit(integration)}
                          className="text-indigo-600 hover:text-indigo-900"
                          title="Редактировать"
                        >
                          <PencilIcon className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(integration.id)}
                          className="text-red-600 hover:text-red-900"
                          title="Удалить"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Модальное окно создания */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-semibold text-gray-900">Добавить маркетплейс</h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircleIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Название интеграции *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="Например: Мой Ozon"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Маркетплейс *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                >
                  <option value="">Выберите маркетплейс</option>
                  <option value="ozon">Ozon</option>
                  <option value="wildberries">Wildberries</option>
                  <option value="yandex_market">Яндекс.Маркет</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API ключ *
                </label>
                <input
                  type="password"
                  value={formData.apiKey}
                  onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="Введите API ключ"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API секрет
                </label>
                <input
                  type="password"
                  value={formData.apiSecret}
                  onChange={(e) => setFormData({ ...formData, apiSecret: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="Введите API секрет (если требуется)"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Отмена
              </button>
              <button
                onClick={handleCreate}
                disabled={createMutation.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                {createMutation.isPending ? 'Создание...' : 'Создать'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно редактирования */}
      {isEditModalOpen && editingIntegration && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-semibold text-gray-900">Редактировать интеграцию</h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircleIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Название интеграции *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API ключ
                </label>
                <input
                  type="password"
                  value={formData.apiKey}
                  onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="Оставьте пустым, чтобы не изменять"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API секрет
                </label>
                <input
                  type="password"
                  value={formData.apiSecret}
                  onChange={(e) => setFormData({ ...formData, apiSecret: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  placeholder="Оставьте пустым, чтобы не изменять"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Отмена
              </button>
              <button
                onClick={handleUpdate}
                disabled={updateMutation.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                {updateMutation.isPending ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketplacePage;