import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CubeIcon, ShoppingCartIcon, BanknotesIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatCard from '../components/common/StatCard';
import SubscriptionBanner from '../components/common/SubscriptionBanner';
import { analyticsService, FORECAST_LABEL, MARKETPLACE_LABEL, rub } from '../services/analyticsService';
import { marketplaceService } from '../services/marketplaceService';

const trend = (v: number | null) => (v === null ? undefined : { value: Math.abs(v), isPositive: v >= 0 });

const DashboardPage: React.FC = () => {
  const overview = useQuery({ queryKey: ['overview', 'month'], queryFn: () => analyticsService.overview('month') });
  const forecast = useQuery({ queryKey: ['stock-forecast'], queryFn: () => analyticsService.stockForecast() });
  const integrations = useQuery({ queryKey: ['integrations'], queryFn: marketplaceService.list });

  if (overview.isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <LoadingSpinner size="lg" text="Загружаем данные…" className="h-64" />
      </div>
    );
  }

  const o = overview.data;
  const attention = (forecast.data ?? []).filter((r) => ['OUT_OF_STOCK', 'CRITICAL', 'REORDER'].includes(r.status)).slice(0, 8);
  const soonExpiring = (integrations.data ?? []).filter(
    (i) => i.apiKeyExpiresAt && new Date(i.apiKeyExpiresAt).getTime() - Date.now() < 14 * 864e5,
  );

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <SubscriptionBanner />

      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Дашборд</h1>
        <p className="text-gray-600 dark:text-gray-400">Последние 30 дней по всем маркетплейсам</p>
      </div>

      {overview.isError && <div className="modern-card p-4 text-red-700">Не удалось загрузить показатели. Попробуйте обновить страницу.</div>}

      {o && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Выручка" value={rub(o.revenue)} subtitle={`Средний чек ${rub(o.averageOrder)}`} icon={BanknotesIcon} color="green" trend={trend(o.revenueChangePercent)} />
          <StatCard title="Заказы" value={o.orders} subtitle="без отменённых" icon={ShoppingCartIcon} color="blue" trend={trend(o.ordersChangePercent)} />
          <StatCard title="Товары" value={o.products} subtitle={`На складе ${o.stock.units} шт. на ${rub(o.stock.value)}`} icon={CubeIcon} color="indigo" />
          <StatCard title="Риск out-of-stock" value={o.stock.outOfStock + o.stock.lowStock} subtitle={`Нет в наличии: ${o.stock.outOfStock}`} icon={ExclamationTriangleIcon} color="red" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="modern-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Требуют внимания</h2>
            <Link to="/analytics" className="text-sm text-blue-600 hover:underline">Прогноз по всем товарам →</Link>
          </div>
          {forecast.isLoading ? (
            <LoadingSpinner size="sm" />
          ) : attention.length === 0 ? (
            <p className="text-gray-500">Риска нехватки товара нет.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {attention.map((r) => (
                <li key={r.productId} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white truncate">{r.name}</p>
                    <p className="text-xs text-gray-500">
                      {r.sku} · остаток {r.available} шт. · хватит на {r.daysOfStock ?? '∞'} дн. · заказать {r.recommendedOrderQty} шт.
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${FORECAST_LABEL[r.status].className}`}>{FORECAST_LABEL[r.status].text}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="modern-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Маркетплейсы</h2>
            <Link to="/marketplace" className="text-sm text-blue-600 hover:underline">Управление →</Link>
          </div>
          {integrations.data?.length === 0 && (
            <p className="text-gray-500">
              Кабинеты не подключены. <Link to="/marketplace" className="text-blue-600 hover:underline">Подключите Wildberries, Ozon или Яндекс Маркет</Link>, чтобы
              остатки и заказы синхронизировались автоматически.
            </p>
          )}
          <ul className="space-y-3">
            {(integrations.data ?? []).map((i) => {
              const sales = o?.byMarketplace.find((m) => m.marketplace === i.type);
              return (
                <li key={i.id} className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {i.name} <span className="text-xs text-gray-500">({MARKETPLACE_LABEL[i.type]})</span>
                    </p>
                    <p className={`text-xs ${i.lastError ? 'text-red-600' : 'text-gray-500'}`}>
                      {i.lastError
                        ? `Ошибка: ${i.lastError.slice(0, 120)}`
                        : i.lastSyncAt
                          ? `Синхронизировано ${new Date(i.lastSyncAt).toLocaleString('ru-RU')}`
                          : 'Ещё не синхронизировано'}
                    </p>
                  </div>
                  <span className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {sales ? `${sales.orders} зак. / ${rub(sales.revenue)}` : '—'}
                  </span>
                </li>
              );
            })}
          </ul>
          {soonExpiring.length > 0 && (
            <p className="mt-4 text-sm text-amber-700 bg-amber-50 rounded p-3">
              Скоро истекает API-ключ: {soonExpiring.map((i) => i.name).join(', ')}. WB выдаёт ключи на 180 дней, Ozon — на 3 месяца.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};

export default DashboardPage;
