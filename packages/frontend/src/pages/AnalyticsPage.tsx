import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";

interface AnalyticsData {
  revenue: {
    total: number;
    growth: number;
    daily: Array<{ date: string; amount: number }>;
  };
  orders: {
    total: number;
    growth: number;
    daily: Array<{ date: string; count: number }>;
  };
  products: {
    total: number;
    topSelling: Array<{ name: string; sales: number; revenue: number }>;
  };
  customers: {
    total: number;
    new: number;
    returning: number;
  };
  inventory: {
    totalValue: number;
    lowStock: number;
    turnover: number;
  };
}

interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    borderColor: string;
    backgroundColor: string;
    fill?: boolean;
  }>;
}

const AnalyticsPage: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');
  const [activeChart, setActiveChart] = useState<'revenue' | 'orders' | 'products'>('revenue');

  // Fetch analytics data
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', timeRange],
    queryFn: async (): Promise<AnalyticsData> => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return {
        revenue: {
          total: 1250000,
          growth: 12.5,
          daily: [
            { date: '2024-01-01', amount: 45000 },
            { date: '2024-01-02', amount: 52000 },
            { date: '2024-01-03', amount: 38000 },
            { date: '2024-01-04', amount: 61000 },
            { date: '2024-01-05', amount: 55000 },
            { date: '2024-01-06', amount: 48000 },
            { date: '2024-01-07', amount: 67000 }
          ]
        },
        orders: {
          total: 2340,
          growth: 8.3,
          daily: [
            { date: '2024-01-01', count: 45 },
            { date: '2024-01-02', count: 52 },
            { date: '2024-01-03', count: 38 },
            { date: '2024-01-04', count: 61 },
            { date: '2024-01-05', count: 55 },
            { date: '2024-01-06', count: 48 },
            { date: '2024-01-07', count: 67 }
          ]
        },
        products: {
          total: 1234,
          topSelling: [
            { name: 'iPhone 15', sales: 156, revenue: 1248000 },
            { name: 'MacBook Pro', sales: 89, revenue: 1780000 },
            { name: 'AirPods Pro', sales: 234, revenue: 585000 },
            { name: 'iPad Air', sales: 67, revenue: 469000 },
            { name: 'Apple Watch', sales: 123, revenue: 492000 }
          ]
        },
        customers: {
          total: 1234,
          new: 89,
          returning: 1145
        },
        inventory: {
          totalValue: 2500000,
          lowStock: 23,
          turnover: 4.2
        }
      };
    }
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('ru-RU').format(num);
  };

  const getGrowthColor = (growth: number) => {
    return growth >= 0 ? 'text-green-600' : 'text-red-600';
  };

  const getGrowthIcon = (growth: number) => {
    return growth >= 0 ? '📈' : '📉';
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Аналитика</h1>
            <p className="text-gray-600">Анализ продаж, клиентов и эффективности бизнеса</p>
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="7d">Последние 7 дней</option>
              <option value="30d">Последние 30 дней</option>
              <option value="90d">Последние 90 дней</option>
              <option value="1y">Последний год</option>
            </select>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              📊 Экспорт отчета
            </button>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Выручка</h3>
              <p className="text-3xl font-bold text-green-600">{formatCurrency(analytics?.revenue.total || 0)}</p>
              <div className="flex items-center mt-2">
                <span className={`text-sm font-medium ${getGrowthColor(analytics?.revenue.growth || 0)}`}>
                  {getGrowthIcon(analytics?.revenue.growth || 0)} {Math.abs(analytics?.revenue.growth || 0)}%
                </span>
                <span className="text-sm text-gray-500 ml-2">к прошлому периоду</span>
              </div>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <span className="text-2xl">��</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Заказы</h3>
              <p className="text-3xl font-bold text-blue-600">{formatNumber(analytics?.orders.total || 0)}</p>
              <div className="flex items-center mt-2">
                <span className={`text-sm font-medium ${getGrowthColor(analytics?.orders.growth || 0)}`}>
                  {getGrowthIcon(analytics?.orders.growth || 0)} {Math.abs(analytics?.orders.growth || 0)}%
                </span>
                <span className="text-sm text-gray-500 ml-2">к прошлому периоду</span>
              </div>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <span className="text-2xl">��</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Клиенты</h3>
              <p className="text-3xl font-bold text-purple-600">{formatNumber(analytics?.customers.total || 0)}</p>
              <div className="flex items-center mt-2">
                <span className="text-sm font-medium text-green-600">+{analytics?.customers.new || 0}</span>
                <span className="text-sm text-gray-500 ml-2">новых клиентов</span>
              </div>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <span className="text-2xl">��</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Товары</h3>
              <p className="text-3xl font-bold text-orange-600">{formatNumber(analytics?.products.total || 0)}</p>
              <div className="flex items-center mt-2">
                <span className="text-sm font-medium text-red-600">{analytics?.inventory.lowStock || 0}</span>
                <span className="text-sm text-gray-500 ml-2">с низким остатком</span>
              </div>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <span className="text-2xl">��</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Revenue Chart */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Динамика выручки</h3>
            <div className="flex space-x-2">
              <button
                onClick={() => setActiveChart('revenue')}
                className={`px-3 py-1 rounded text-sm font-medium ${
                  activeChart === 'revenue' 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Выручка
              </button>
              <button
                onClick={() => setActiveChart('orders')}
                className={`px-3 py-1 rounded text-sm font-medium ${
                  activeChart === 'orders' 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Заказы
              </button>
            </div>
          </div>
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
            <div className="text-center">
              <div className="text-4xl mb-2">📊</div>
              <p className="text-gray-600">График {activeChart === 'revenue' ? 'выручки' : 'заказов'}</p>
              <p className="text-sm text-gray-500">Интеграция с Chart.js будет добавлена</p>
            </div>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Топ товаров</h3>
          <div className="space-y-4">
            {analytics?.products.topSelling.map((product, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-bold text-blue-600">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{product.name}</p>
                    <p className="text-sm text-gray-500">{product.sales} продаж</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">{formatCurrency(product.revenue)}</p>
                  <div className="w-24 bg-gray-200 rounded-full h-2 mt-1">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${(product.revenue / (analytics?.products.topSelling[0]?.revenue || 1)) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Additional Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Customer Analytics */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Аналитика клиентов</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Всего клиентов</span>
              <span className="font-semibold">{formatNumber(analytics?.customers.total || 0)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Новых клиентов</span>
              <span className="font-semibold text-green-600">+{analytics?.customers.new || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Возвращающихся</span>
              <span className="font-semibold text-blue-600">{analytics?.customers.returning || 0}</span>
            </div>
            <div className="pt-4 border-t">
              <div className="text-sm text-gray-500 mb-2">Конверсия</div>
              <div className="text-2xl font-bold text-purple-600">12.5%</div>
            </div>
          </div>
        </div>

        {/* Inventory Analytics */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Аналитика склада</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Общая стоимость</span>
              <span className="font-semibold">{formatCurrency(analytics?.inventory.totalValue || 0)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Низкий остаток</span>
              <span className="font-semibold text-red-600">{analytics?.inventory.lowStock || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Оборачиваемость</span>
              <span className="font-semibold text-green-600">{analytics?.inventory.turnover || 0}x</span>
            </div>
            <div className="pt-4 border-t">
              <div className="text-sm text-gray-500 mb-2">Эффективность</div>
              <div className="text-2xl font-bold text-green-600">85%</div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Быстрые действия</h3>
          <div className="space-y-3">
            <button className="w-full p-3 text-left bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
              <div className="flex items-center space-x-3">
                <span className="text-xl">📊</span>
                <span className="font-medium">Создать отчет</span>
              </div>
            </button>
            <button className="w-full p-3 text-left bg-green-50 hover:bg-green-100 rounded-lg transition-colors">
              <div className="flex items-center space-x-3">
                <span className="text-xl">📈</span>
                <span className="font-medium">Прогноз продаж</span>
              </div>
            </button>
            <button className="w-full p-3 text-left bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors">
              <div className="flex items-center space-x-3">
                <span className="text-xl">🎯</span>
                <span className="font-medium">Анализ клиентов</span>
              </div>
            </button>
            <button className="w-full p-3 text-left bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors">
              <div className="flex items-center space-x-3">
                <span className="text-xl">📦</span>
                <span className="font-medium">Оптимизация склада</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;