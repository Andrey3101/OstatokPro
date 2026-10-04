import React, { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { orderService, OrderFilters } from '../services/orderService';
import { MARKETPLACE_LABEL, rub } from '../services/analyticsService';

const STATUS_CLASS: Record<string, string> = {
  CANCELLED: 'bg-red-100 text-red-700',
  delivered: 'bg-green-100 text-green-800',
  DELIVERED: 'bg-green-100 text-green-800',
};

/** Заказы импортируются из маркетплейсов синхронизацией (только просмотр). */
const OrdersPage: React.FC = () => {
  const [filters, setFilters] = useState<OrderFilters>({ page: 1, limit: 50 });
  const { data, isLoading, isError } = useQuery({
    queryKey: ['orders', filters],
    queryFn: () => orderService.list(filters),
    placeholderData: keepPreviousData,
  });

  const set = (patch: Partial<OrderFilters>) => setFilters((f) => ({ ...f, page: 1, ...patch }));

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Заказы</h1>
          <p className="text-gray-600 dark:text-gray-400">Загружаются с маркетплейсов при синхронизации. FBS/DBS-заказы списывают остаток, FBO — только для аналитики.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            className="input-modern"
            placeholder="Номер заказа"
            onChange={(e) => set({ search: e.target.value || undefined })}
          />
          <select className="input-modern" onChange={(e) => set({ marketplace: (e.target.value || undefined) as OrderFilters['marketplace'] })}>
            <option value="">Все площадки</option>
            {Object.entries(MARKETPLACE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner size="lg" className="h-64" />
      ) : isError ? (
        <p className="text-red-600">Не удалось загрузить заказы.</p>
      ) : !data?.items.length ? (
        <p className="text-gray-500">Заказов нет. Подключите маркетплейс и запустите синхронизацию.</p>
      ) : (
        <>
          <div className="modern-card overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-gray-500">
                  <th className="px-4 py-3">Дата</th>
                  <th className="px-4 py-3">Площадка</th>
                  <th className="px-4 py-3">Номер</th>
                  <th className="px-4 py-3">Схема</th>
                  <th className="px-4 py-3">Товары</th>
                  <th className="px-4 py-3 text-right">Сумма</th>
                  <th className="px-4 py-3">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.items.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 whitespace-nowrap">{o.orderedAt ? new Date(o.orderedAt).toLocaleString('ru-RU') : '—'}</td>
                    <td className="px-4 py-3">{MARKETPLACE_LABEL[o.marketplace ?? ''] ?? o.marketplace}</td>
                    <td className="px-4 py-3 font-mono text-xs">{o.externalId}</td>
                    <td className="px-4 py-3">{o.scheme ?? '—'}</td>
                    <td className="px-4 py-3">
                      {(o.items ?? []).map((i, idx) => (
                        <div key={idx} className="text-xs text-gray-600 dark:text-gray-300">
                          {i.offerId ?? i.name ?? '?'} × {i.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">{o.totalAmount !== null ? rub(o.totalAmount) : '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs ${STATUS_CLASS[o.status] ?? 'bg-gray-100 text-gray-700'}`}>{o.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
            <span>
              Всего: {data.pagination.total}, страница {data.pagination.page} из {Math.max(1, data.pagination.pages)}
            </span>
            <div className="flex gap-2">
              <button className="btn-secondary" disabled={(filters.page ?? 1) <= 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}>
                Назад
              </button>
              <button
                className="btn-secondary"
                disabled={(filters.page ?? 1) >= data.pagination.pages}
                onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
              >
                Вперёд
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default OrdersPage;
