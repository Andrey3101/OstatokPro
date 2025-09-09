import React from "react";
import { useQuery } from "@tanstack/react-query";
import { scanService } from "../services/scanService";
import { TrialBanner } from "../components/common/TrialBanner";
import { SubscriptionExpiringBanner } from "../components/common/SubscriptionExpiringBanner";
import LoadingSpinner from "../components/common/LoadingSpinner";
import StatCard from "../components/common/StatCard";
import { CubeIcon, ShoppingCartIcon, CurrencyDollarIcon, UsersIcon } from "@heroicons/react/24/outline";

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
        <LoadingSpinner size="lg" text="Загружаем данные дашборда..." className="h-64" />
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
        <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent mb-2">
          Дашборд
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          Обзор вашего бизнеса и ключевые метрики
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Товары"
          value={stats.totalProducts}
          subtitle="Всего товаров"
          icon={CubeIcon}
          color="blue"
          trend={{ value: 12, isPositive: true }}
        />
        
        <StatCard
          title="Заказы"
          value={stats.totalOrders}
          subtitle="За сегодня"
          icon={ShoppingCartIcon}
          color="green"
          trend={{ value: 8, isPositive: true }}
        />
        
        <StatCard
          title="Доход"
          value={`₽${stats.totalRevenue.toLocaleString()}`}
          subtitle="За месяц"
          icon={CurrencyDollarIcon}
          color="yellow"
          trend={{ value: 15, isPositive: true }}
        />
        
        <StatCard
          title="Клиенты"
          value={stats.totalCustomers}
          subtitle="Активных"
          icon={UsersIcon}
          color="red"
          trend={{ value: 5, isPositive: true }}
        />
      </div>

      {/* Новая секция со статистикой сканирования */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="gradient-card-primary p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Всего сканов</h3>
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
          </div>
          <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            {stats.totalScans.toLocaleString()}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">За все время</p>
        </div>
        
        <div className="gradient-card-success p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Активные сессии</h3>
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
          </div>
          <p className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
            {stats.activeSessions.toLocaleString()}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Сейчас</p>
        </div>
        
        <div className="gradient-card-warning p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Успешные сканы</h3>
            <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
          </div>
          <p className="text-3xl font-bold bg-gradient-to-r from-yellow-600 to-amber-600 bg-clip-text text-transparent">
            {Math.floor(stats.totalScans * 0.95).toLocaleString()}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">95% успешность</p>
        </div>
        
        <div className="gradient-card-error p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Сканеры</h3>
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
          </div>
          <p className="text-3xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">2</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Подключено</p>
        </div>
      </div>

      {/* Дополнительная информация */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="modern-card p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
            <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
            Последние действия
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 px-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Создана сессия сканирования</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded-full">2 мин назад</span>
            </div>
            <div className="flex items-center justify-between py-3 px-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Добавлен новый товар</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full">15 мин назад</span>
            </div>
            <div className="flex items-center justify-between py-3 px-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Обработан заказ #1234</span>
              <span className="text-xs text-gray-500 dark:text-gray-400 bg-purple-100 dark:bg-purple-900/30 px-2 py-1 rounded-full">1 час назад</span>
            </div>
          </div>
        </div>
        
        <div className="modern-card p-6">
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6 flex items-center">
            <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
            Быстрые действия
          </h3>
          <div className="space-y-3">
            <button className="w-full text-left px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 hover:from-blue-100 hover:to-indigo-100 dark:hover:from-blue-900/30 dark:hover:to-indigo-900/30 rounded-lg transition-all duration-200 hover:scale-[1.02]">
              <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">Начать сканирование</span>
            </button>
            <button className="w-full text-left px-4 py-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 hover:from-green-100 hover:to-emerald-100 dark:hover:from-green-900/30 dark:hover:to-emerald-900/30 rounded-lg transition-all duration-200 hover:scale-[1.02]">
              <span className="text-sm font-semibold text-green-900 dark:text-green-100">Добавить товар</span>
            </button>
            <button className="w-full text-left px-4 py-3 bg-gradient-to-r from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 hover:from-purple-100 hover:to-violet-100 dark:hover:from-purple-900/30 dark:hover:to-violet-900/30 rounded-lg transition-all duration-200 hover:scale-[1.02]">
              <span className="text-sm font-semibold text-purple-900 dark:text-purple-100">Создать заказ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;