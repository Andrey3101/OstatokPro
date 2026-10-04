import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { analyticsService, FORECAST_LABEL, MARKETPLACE_LABEL, rub } from '../services/analyticsService';

const PERIODS = [
  { id: 'week', label: '7 дней' },
  { id: 'month', label: '30 дней' },
  { id: 'quarter', label: '90 дней' },
];

/** Простая столбчатая диаграмма без сторонних библиотек. */
const Bars: React.FC<{ points: Array<{ date: string; revenue: number; orders: number }> }> = ({ points }) => {
  const max = Math.max(1, ...points.map((p) => p.revenue));
  return (
    <div className="flex items-end gap-[2px] h-48" role="img" aria-label="Выручка по дням">
      {points.map((p) => (
        <div
          key={p.date}
          className="flex-1 bg-blue-500/80 hover:bg-blue-600 rounded-t"
          style={{ height: `${Math.max(2, (p.revenue / max) * 100)}%` }}
          title={`${new Date(p.date).toLocaleDateString('ru-RU')}: ${rub(p.revenue)}, заказов ${p.orders}`}
        />
      ))}
    </div>
  );
};

const AnalyticsPage: React.FC = () => {
  const [period, setPeriod] = useState('month');
  const [leadTime, setLeadTime] = useState(14);
  const overview = useQuery({ queryKey: ['overview', period], queryFn: () => analyticsService.overview(period) });
  const sales = useQuery({ queryKey: ['sales', period], queryFn: () => analyticsService.sales(period) });
  const forecast = useQuery({ queryKey: ['stock-forecast', leadTime], queryFn: () => analyticsService.stockForecast({ leadTime }) });
  const profit = useQuery({ queryKey: ['profitability'], queryFn: analyticsService.profitability });

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Аналитика</h1>
        <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`px-3 py-1.5 rounded-md text-sm ${period === p.id ? 'bg-white dark:bg-gray-700 shadow font-medium' : 'text-gray-600'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <section className="modern-card p-6">
        <div className="flex flex-wrap gap-8 mb-4">
          <div>
            <p className="text-sm text-gray-500">Выручка</p>
            <p className="text-2xl font-bold">{overview.data ? rub(overview.data.revenue) : '—'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Заказы</p>
            <p className="text-2xl font-bold">{overview.data?.orders ?? '—'}</p>
          </div>
          {overview.data?.byMarketplace.map((m) => (
            <div key={m.marketplace ?? 'other'}>
              <p className="text-sm text-gray-500">{MARKETPLACE_LABEL[m.marketplace ?? ''] ?? 'Прочее'}</p>
              <p className="text-lg font-semibold">
                {rub(m.revenue)} <span className="text-sm font-normal text-gray-500">/ {m.orders} зак.</span>
              </p>
            </div>
          ))}
        </div>
        {sales.isLoading ? <LoadingSpinner size="sm" /> : <Bars points={sales.data ?? []} />}
      </section>

      <section className="modern-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-semibold">Прогноз остатков</h2>
            <p className="text-sm text-gray-500">Продажи за 28 дней, уровень сервиса 95%. Точка заказа = спрос × срок поставки + страховой запас.</p>
          </div>
          <label className="text-sm flex items-center gap-2">
            Срок поставки, дней
            <input type="number" min={1} max={120} className="input-modern w-20" value={leadTime} onChange={(e) => setLeadTime(Number(e.target.value) || 14)} />
          </label>
        </div>
        {forecast.isLoading ? (
          <LoadingSpinner size="sm" />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-gray-500">
                  <th className="px-3 py-2">Товар</th>
                  <th className="px-3 py-2 text-right">Остаток</th>
                  <th className="px-3 py-2 text-right">Продажи/день</th>
                  <th className="px-3 py-2 text-right">Хватит, дн.</th>
                  <th className="px-3 py-2 text-right">Точка заказа</th>
                  <th className="px-3 py-2 text-right">Заказать</th>
                  <th className="px-3 py-2">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {forecast.data?.map((r) => (
                  <tr key={r.productId}>
                    <td className="px-3 py-2">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-gray-500">{r.sku}</div>
                    </td>
                    <td className="px-3 py-2 text-right">{r.available}</td>
                    <td className="px-3 py-2 text-right">{r.avgDailySales}</td>
                    <td className="px-3 py-2 text-right">{r.daysOfStock ?? '∞'}</td>
                    <td className="px-3 py-2 text-right">{r.reorderPoint}</td>
                    <td className="px-3 py-2 text-right font-semibold">{r.recommendedOrderQty || '—'}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${FORECAST_LABEL[r.status].className}`}>{FORECAST_LABEL[r.status].text}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="modern-card p-6">
        <h2 className="text-xl font-semibold">Прибыльность товаров</h2>
        <p className="text-sm text-gray-500 mb-4">
          По цене, себестоимости и комиссии из карточек; налоговый режим компании: {profit.data?.taxRegime ?? '—'}, НДС {profit.data?.vatRate ?? 0}%. Подробный расчёт —
          в разделе «Юнит-экономика».
        </p>
        {profit.isLoading ? (
          <LoadingSpinner size="sm" />
        ) : !profit.data?.rows.length ? (
          <p className="text-gray-500">Заполните цену продажи и себестоимость в карточках товаров.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-gray-500">
                  <th className="px-3 py-2">Товар</th>
                  <th className="px-3 py-2 text-right">Цена</th>
                  <th className="px-3 py-2 text-right">Прибыль/ед.</th>
                  <th className="px-3 py-2 text-right">Маржа</th>
                  <th className="px-3 py-2 text-right">ROI</th>
                  <th className="px-3 py-2 text-right">Безубыточность</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {profit.data.rows.map((r) => (
                  <tr key={r.productId} className={r.netProfit < 0 ? 'bg-red-50 dark:bg-red-900/10' : ''}>
                    <td className="px-3 py-2">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-gray-500">{r.sku}</div>
                    </td>
                    <td className="px-3 py-2 text-right">{rub(r.price)}</td>
                    <td className={`px-3 py-2 text-right font-semibold ${r.netProfit < 0 ? 'text-red-700' : 'text-green-700'}`}>{rub(r.netProfit)}</td>
                    <td className="px-3 py-2 text-right">{r.marginPercent}%</td>
                    <td className="px-3 py-2 text-right">{r.roiPercent}%</td>
                    <td className="px-3 py-2 text-right">{r.breakEvenPrice ? rub(r.breakEvenPrice) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default AnalyticsPage;
