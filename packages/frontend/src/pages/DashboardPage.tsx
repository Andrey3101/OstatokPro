import React from "react";
import { useQuery } from "@tanstack/react-query";
import { scanService } from "../services/scanService";
import { TrialBanner } from "../components/common/TrialBanner";
import { SubscriptionExpiringBanner } from "../components/common/SubscriptionExpiringBanner";

interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  totalScans: number;
  activeSessions: number;
}

const DashboardPage: React.FC = () => {
  // Загружаем статистику сканирования
  const { data: scanStats, isLoading: scanStatsLoading } = useQuery({
    queryKey: ['scanDashboard'],
    queryFn: () => scanService.getScanDashboard()
  });

  // Мок данные для других метрик (можно заменить на реальные API вызовы)
  const { data: dashboardStats, isLoading: dashboardLoading } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async (): Promise<DashboardStats> => {
      // Временные данные - в будущем заменить на реальные API вызовы
      return {
        totalProducts: 1234,
        totalOrders: 567,
        totalRevenue: 89123,
        totalCustomers: 234,
        totalScans: scanStats?.data?.totalScans || 0,
        activeSessions: scanStats?.data?.activeSessions || 0
      };
    },
    enabled: !!scanStats
  });

  const isLoading = scanStatsLoading || dashboardLoading;

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  const stats = dashboardStats || {
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalCustomers: 0,
    totalScans: 0,
    activeSessions: 0
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Trial Banner for free users */}
      <TrialBanner className="mb-8" />
      
      {/* Subscription Expiring Banner for paid users */}
      <SubscriptionExpiringBanner className="mb-8" />
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Дашборд
        </h1>
        <p className="text-gray-600">
          Обзор вашего бизнеса и ключевые метрики
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Товары</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.totalProducts.toLocaleString()}</p>
          <p className="text-sm text-gray-500">Всего товаров</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Заказы</h3>
          <p className="text-3xl font-bold text-green-600">{stats.totalOrders.toLocaleString()}</p>
          <p className="text-sm text-gray-500">За сегодня</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Доход</h3>
          <p className="text-3xl font-bold text-purple-600">₽{stats.totalRevenue.toLocaleString()}</p>
          <p className="text-sm text-gray-500">За месяц</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Клиенты</h3>
          <p className="text-3xl font-bold text-orange-600">{stats.totalCustomers.toLocaleString()}</p>
          <p className="text-sm text-gray-500">Активных</p>
        </div>
      </div>

      {/* Новая секция со статистикой сканирования */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-blue-500">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Всего сканов</h3>
          <p className="text-3xl font-bold text-blue-600">
            {stats.totalScans.toLocaleString()}
          </p>
          <p className="text-sm text-gray-500">За все время</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-green-500">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Активные сессии</h3>
          <p className="text-3xl font-bold text-green-600">
            {stats.activeSessions.toLocaleString()}
          </p>
          <p className="text-sm text-gray-500">Сейчас</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-purple-500">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Успешные сканы</h3>
          <p className="text-3xl font-bold text-purple-600">
            {Math.floor(stats.totalScans * 0.95).toLocaleString()}
          </p>
          <p className="text-sm text-gray-500">95% успешность</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-l-orange-500">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Сканеры</h3>
          <p className="text-3xl font-bold text-orange-600">2</p>
          <p className="text-sm text-gray-500">Подключено</p>
        </div>
      </div>

      {/* Дополнительная информация */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Последние действия</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-600">Создана сессия сканирования</span>
              <span className="text-xs text-gray-500">2 мин назад</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-600">Добавлен новый товар</span>
              <span className="text-xs text-gray-500">15 мин назад</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-600">Обработан заказ #1234</span>
              <span className="text-xs text-gray-500">1 час назад</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Быстрые действия</h3>
          <div className="space-y-3">
            <button className="w-full text-left px-4 py-2 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
              <span className="text-sm font-medium text-blue-900">Начать сканирование</span>
            </button>
            <button className="w-full text-left px-4 py-2 bg-green-50 hover:bg-green-100 rounded-lg transition-colors">
              <span className="text-sm font-medium text-green-900">Добавить товар</span>
            </button>
            <button className="w-full text-left px-4 py-2 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors">
              <span className="text-sm font-medium text-purple-900">Создать заказ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;