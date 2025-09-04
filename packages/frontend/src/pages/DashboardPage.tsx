import React from "react";

const DashboardPage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-8">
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
          <p className="text-3xl font-bold text-blue-600">1,234</p>
          <p className="text-sm text-gray-500">Всего товаров</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Заказы</h3>
          <p className="text-3xl font-bold text-green-600">567</p>
          <p className="text-sm text-gray-500">За сегодня</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Доход</h3>
          <p className="text-3xl font-bold text-purple-600">₽89,123</p>
          <p className="text-sm text-gray-500">За месяц</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Клиенты</h3>
          <p className="text-3xl font-bold text-orange-600">234</p>
          <p className="text-sm text-gray-500">Активных</p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Последние заказы</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <span className="font-medium">Заказ #1234</span>
              <span className="text-green-600">₽1,234</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <span className="font-medium">Заказ #1235</span>
              <span className="text-green-600">₽2,345</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <span className="font-medium">Заказ #1236</span>
              <span className="text-green-600">₽3,456</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Популярные товары</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <span className="font-medium">Товар A</span>
              <span className="text-blue-600">156 продаж</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <span className="font-medium">Товар B</span>
              <span className="text-blue-600">134 продажи</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
              <span className="font-medium">Товар C</span>
              <span className="text-blue-600">98 продаж</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage; 