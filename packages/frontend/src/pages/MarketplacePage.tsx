import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "../services/apiClient";
import { toast } from "react-hot-toast";

interface Integration {
  id: string;
  type: string;
  integrationType: string;
  isActive: boolean;
  lastSyncAt?: string;
  createdAt: string;
}

const MarketplacePage: React.FC = () => {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['marketplaceIntegrations'],
    queryFn: async () => {
      const res = await apiClient.get('/marketplace');
      return res.data;
    }
  });

  const createMutation = useMutation({
    mutationFn: async (payload: { type: string; integrationType: string }) => {
      return (await apiClient.post('/marketplace', payload)).data;
    },
    onSuccess: () => {
      toast.success('Интеграция создана');
      queryClient.invalidateQueries({ queryKey: ['marketplaceIntegrations'] });
      setCreating(false);
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка создания интеграции')
  });

  const testMutation = useMutation({
    mutationFn: async (id: string) => (await apiClient.post(`/marketplace/${id}/test`)).data,
    onSuccess: () => toast.success('Тест пройден'),
    onError: (e: any) => toast.error(e?.message || 'Ошибка теста')
  });

  const syncMutation = useMutation({
    mutationFn: async (id: string) => (await apiClient.post(`/marketplace/${id}/sync`)).data,
    onSuccess: () => {
      toast.success('Синхронизация запущена');
      queryClient.invalidateQueries({ queryKey: ['marketplaceIntegrations'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка синхронизации')
  });

  const integrations: Integration[] = data?.data || [];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Маркетплейс</h1>
        <p className="text-gray-600">Интеграция с маркетплейсами</p>
      </div>

      <div className="bg-white rounded-lg shadow-lg border mb-6 p-6">
        <div className="flex items-end space-x-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Маркетплейс</label>
            <select id="mpType" className="border rounded px-3 py-2">
              <option value="ozon">Ozon</option>
              <option value="wildberries">Wildberries</option>
              <option value="yandex_market">Яндекс.Маркет</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Тип интеграции</label>
            <select id="intType" className="border rounded px-3 py-2">
              <option value="api">API</option>
              <option value="manual">РУЧНАЯ</option>
              <option value="excel">Excel</option>
              <option value="csv">CSV</option>
            </select>
          </div>
          <button
            disabled={creating}
            onClick={() => {
              setCreating(true);
              const type = (document.getElementById('mpType') as HTMLSelectElement).value;
              const integrationType = (document.getElementById('intType') as HTMLSelectElement).value;
              createMutation.mutate({ type, integrationType });
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded"
          >
            Создать интеграцию
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-lg border">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Маркетплейс</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Тип</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Активна</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Последняя синхронизация</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Действия</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center">Загрузка...</td></tr>
              ) : error ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-red-600">Ошибка загрузки</td></tr>
              ) : integrations.length > 0 ? (
                integrations.map((i) => (
                  <tr key={i.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">{i.type}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{i.integrationType}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <span className={`px-2 py-1 rounded-full text-xs ${i.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{i.isActive ? 'Да' : 'Нет'}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{i.lastSyncAt ? new Date(i.lastSyncAt).toLocaleString('ru-RU') : '—'}</td>
                    <td className="px-6 py-4 text-right text-sm">
                      <div className="inline-flex space-x-2">
                        <button onClick={() => testMutation.mutate(i.id)} className="px-3 py-1 bg-gray-200 rounded">Тест</button>
                        <button onClick={() => syncMutation.mutate(i.id)} className="px-3 py-1 bg-indigo-600 text-white rounded">Синхронизировать</button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="px-6 py-12 text-center">Интеграции не найдены</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MarketplacePage; 