import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { marketplaceService } from '../services/marketplaceService';
import { MARKETPLACE_LABEL } from '../services/analyticsService';
import { getErrorMessage } from '../services/apiClient';

/**
 * Склады продавца (FBS/DBS) в кабинетах маркетплейсов. Остаток выгружается
 * на выбранный склад каждой интеграции.
 */
const WarehousesPage: React.FC = () => {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['warehouses'], queryFn: marketplaceService.warehouses });
  const select = useMutation({
    mutationFn: ({ id, warehouseId }: { id: string; warehouseId: string }) => marketplaceService.update(id, { warehouseId }),
    onSuccess: () => {
      toast.success('Склад для выгрузки остатков сохранён');
      void qc.invalidateQueries({ queryKey: ['warehouses'] });
      void qc.invalidateQueries({ queryKey: ['integrations'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (isLoading) return <LoadingSpinner size="lg" text="Запрашиваем склады у маркетплейсов…" className="h-64" />;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Склады</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">Склады продавца в кабинетах маркетплейсов. Отметьте склад, с которого вы отгружаете заказы FBS.</p>

      {isError && <p className="text-red-600">Не удалось получить склады.</p>}
      {data?.length === 0 && <p className="text-gray-500">Нет активных подключений к маркетплейсам.</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {data?.map((g) => (
          <section key={g.integrationId} className="modern-card p-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              {g.integrationName} <span className="text-sm font-normal text-gray-500">· {MARKETPLACE_LABEL[g.marketplace]}</span>
            </h2>
            {g.error && <p className="text-sm text-red-700 mb-2">{g.error}</p>}
            {g.marketplace === 'YANDEX_MARKET' && <p className="text-xs text-gray-500 mb-2">У Яндекс Маркета остатки передаются по кампании (магазину).</p>}
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {g.warehouses.map((w) => {
                const selected = g.selectedWarehouseId === w.id;
                return (
                  <li key={w.id} className="py-2 flex items-center justify-between gap-3">
                    <span className="text-sm">
                      {w.name} <span className="text-xs text-gray-400">#{w.id}</span>
                    </span>
                    {g.marketplace !== 'YANDEX_MARKET' &&
                      (selected ? (
                        <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-800">Выгрузка остатков</span>
                      ) : (
                        <button className="btn-secondary text-xs" onClick={() => select.mutate({ id: g.integrationId, warehouseId: w.id })}>
                          Выбрать
                        </button>
                      ))}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};

export default WarehousesPage;
