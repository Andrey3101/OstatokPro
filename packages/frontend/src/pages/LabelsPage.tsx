import React, { useState } from "react";
import LabelManager from "../components/labels/LabelManager";
import { useQuery } from "@tanstack/react-query";
import { labelService } from "../services/labelService";

const LabelsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'manager' | 'templates' | 'printers' | 'jobs'>('manager');

  const { data: templates } = useQuery({
    queryKey: ['labelTemplates'],
    queryFn: () => labelService.getTemplates(),
    enabled: activeTab === 'templates'
  });

  const { data: printers } = useQuery({
    queryKey: ['labelPrinters'],
    queryFn: () => labelService.getPrinters(),
    enabled: activeTab === 'printers'
  });

  const { data: jobs } = useQuery({
    queryKey: ['printJobs'],
    queryFn: () => labelService.getPrintJobs(),
    enabled: activeTab === 'jobs'
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Управление этикетками</h1>
        <p className="text-gray-600">Создавайте и управляйте шаблонами этикеток для ваших товаров</p>
      </div>

      <div className="bg-white rounded-lg shadow-lg border mb-6">
        <div className="border-b border-gray-200 px-6">
          <nav className="flex space-x-8">
            {[
              { id: 'manager', label: 'Менеджер', icon: '🏷️' },
              { id: 'templates', label: 'Шаблоны', icon: '📄' },
              { id: 'printers', label: 'Принтеры', icon: '🖨️' },
              { id: 'jobs', label: 'Печать', icon: '🧾' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${activeTab === tab.id ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
              >
                <span className="mr-2">{tab.icon}</span>{tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'manager' && (
            <LabelManager />
          )}

          {activeTab === 'templates' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Шаблоны</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {templates?.data?.map((t) => (
                  <div key={t.id} className="border rounded-lg p-4">
                    <div className="font-medium text-gray-900">{t.name}</div>
                    <div className="text-sm text-gray-600">{t.description || 'Нет описания'}</div>
                    <div className="text-xs text-gray-500 mt-2">Тип: {t.type} • Формат: {t.format}</div>
                  </div>
                )) || (
                  <div className="text-gray-500">Нет шаблонов</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'printers' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Принтеры</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {printers?.data?.map((p) => (
                  <div key={p.id} className="border rounded-lg p-4">
                    <div className="font-medium text-gray-900">{p.name}</div>
                    <div className="text-sm text-gray-600">{p.model}</div>
                    <div className="text-xs text-gray-500 mt-2">Статус: {p.isOnline ? 'Онлайн' : 'Офлайн'}</div>
                  </div>
                )) || (
                  <div className="text-gray-500">Нет принтеров</div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'jobs' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Задачи печати</h3>
              <div className="space-y-3">
                {jobs?.data?.map((j) => (
                  <div key={j.id} className="border rounded-lg p-4">
                    <div className="flex justify-between">
                      <div>
                        <div className="font-medium text-gray-900">Label: {j.labelId}</div>
                        <div className="text-sm text-gray-600">Принтер: {j.printerId}</div>
                      </div>
                      <div className="text-sm">{j.status}</div>
                    </div>
                  </div>
                )) || (
                  <div className="text-gray-500">Нет задач</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LabelsPage; 