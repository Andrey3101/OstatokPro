import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { BarcodeScanner } from "../components/scanner/BarcodeScanner";
import { scanService } from "../services/scanService";
import {
  ScanResult,
  ScanSession,
  Scanner,
  ScanFilter
} from "@ostatokpro/shared";
import type { ScanSessionKind } from '@ostatokpro/shared';

const ScanPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'scanner' | 'sessions' | 'results' | 'scanners'>('scanner');
  const [filters, setFilters] = useState<ScanFilter>({});
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Запросы данных
  const { data: scanResults, isLoading: resultsLoading } = useQuery({
    queryKey: ['scanResults', filters],
    queryFn: () => scanService.getScanResults(filters),
    enabled: activeTab === 'results'
  });

  const { data: scanSessions, isLoading: sessionsLoading } = useQuery({
    queryKey: ['scanSessions', filters],
    queryFn: () => scanService.getScanSessions(filters),
    enabled: activeTab === 'sessions'
  });

  const { data: scanners, isLoading: scannersLoading } = useQuery({
    queryKey: ['scanners', filters],
    queryFn: () => scanService.getScanners(filters),
    enabled: activeTab === 'scanners'
  });

  const { data: dashboard } = useQuery({
    queryKey: ['scanDashboard'],
    queryFn: () => scanService.getScanDashboard()
  });

  // Мутации
  const createSessionMutation = useMutation({
    mutationFn: (data: { name: string; description?: string; type: ScanSessionKind }) => 
      scanService.createScanSession(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scanSessions'] });
      toast.success('Сессия сканирования создана');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Ошибка создания сессии');
    }
  });

  const deleteResultMutation = useMutation({
    mutationFn: (id: string) => scanService.deleteScanResult(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scanResults'] });
      toast.success('Результат удален');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Ошибка удаления результата');
    }
  });

  const deleteSessionMutation = useMutation({
    mutationFn: (id: string) => scanService.deleteScanSession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scanSessions'] });
      toast.success('Сессия удалена');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Ошибка удаления сессии');
    }
  });

  const deleteScannerMutation = useMutation({
    mutationFn: (id: string) => scanService.deleteScanner(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scanners'] });
      toast.success('Сканер удален');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Ошибка удаления сканера');
    }
  });

  // Обработчики
  const handleCreateSession = (name: string, description: string | undefined, type: ScanSessionKind) => {
    createSessionMutation.mutate({ name, description, type });
  };

  const handleDeleteResult = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить этот результат?')) {
      deleteResultMutation.mutate(id);
    }
  };

  const handleDeleteSession = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить эту сессию?')) {
      deleteSessionMutation.mutate(id);
    }
  };

  const handleDeleteScanner = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить этот сканер?')) {
      deleteScannerMutation.mutate(id);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800';
      case 'PAUSED': return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED': return 'bg-blue-100 text-blue-800';
      case 'ERROR': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'Активна';
      case 'PAUSED': return 'Приостановлена';
      case 'COMPLETED': return 'Завершена';
      case 'ERROR': return 'Ошибка';
      default: return 'Неизвестно';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Заголовок */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Сканирование
        </h1>
        <p className="text-gray-600">
          Сканирование штрих-кодов и управление сессиями
        </p>
      </div>
      
             {/* Дашборд статистики */}
       {dashboard?.data && (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
           <div className="bg-white p-6 rounded-lg shadow-lg border">
             <div className="flex items-center">
               <div className="p-2 bg-blue-100 rounded-lg">
                 <span className="text-blue-600 text-xl">📊</span>
               </div>
               <div className="ml-4">
                 <p className="text-sm font-medium text-gray-600">Всего сессий</p>
                 <p className="text-2xl font-bold text-gray-900">{dashboard.data.totalSessions}</p>
               </div>
             </div>
           </div>
           
           <div className="bg-white p-6 rounded-lg shadow-lg border">
             <div className="flex items-center">
               <div className="p-2 bg-green-100 rounded-lg">
                 <span className="text-green-600 text-xl">🟢</span>
               </div>
               <div className="ml-4">
                 <p className="text-sm font-medium text-gray-600">Активные сессии</p>
                 <p className="text-2xl font-bold text-gray-900">{dashboard.data.activeSessions}</p>
               </div>
             </div>
           </div>
           
           <div className="bg-white p-6 rounded-lg shadow-lg border">
             <div className="flex items-center">
               <div className="p-2 bg-purple-100 rounded-lg">
                 <span className="text-purple-600 text-xl">📱</span>
               </div>
               <div className="ml-4">
                 <p className="text-sm font-medium text-gray-600">Всего сканов</p>
                 <p className="text-2xl font-bold text-gray-900">{dashboard.data.totalScans}</p>
               </div>
             </div>
           </div>
           
           <div className="bg-white p-6 rounded-lg shadow-lg border">
             <div className="flex items-center">
               <div className="p-2 bg-orange-100 rounded-lg">
                 <span className="text-orange-600 text-xl">🔧</span>
               </div>
               <div className="ml-4">
                 <p className="text-sm font-medium text-gray-600">Сканеры</p>
                 <p className="text-2xl font-bold text-gray-900">{dashboard.data.totalScanners}</p>
               </div>
             </div>
           </div>
         </div>
       )}

      {/* Навигация по вкладкам */}
      <div className="bg-white rounded-lg shadow-lg border mb-8">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'scanner', label: 'Сканер', icon: '📷' },
              { id: 'sessions', label: 'Сессии', icon: '📋' },
              { id: 'results', label: 'Результаты', icon: '📊' },
              { id: 'scanners', label: 'Сканеры', icon: '🔧' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Вкладка Сканер */}
          {activeTab === 'scanner' && (
            <BarcodeScanner />
          )}

          {/* Вкладка Сессии */}
          {activeTab === 'sessions' && (
            <div className="space-y-6">
              {/* Создание новой сессии */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Создать новую сессию</h3>
                <div className="flex space-x-4">
                  <input
                    type="text"
                    placeholder="Название сессии"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
                    id="sessionName"
                  />
                  <input
                    type="text"
                    placeholder="Описание (необязательно)"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
                    id="sessionDescription"
                  />
                  <select id="sessionType" className="border border-gray-300 rounded-lg px-3 py-2" defaultValue="RECEIVING" title="Как скан влияет на остаток">
                    <option value="RECEIVING">Приёмка (+)</option>
                    <option value="SHIPPING">Отгрузка (−)</option>
                    <option value="RETURN">Возврат (+)</option>
                    <option value="WRITE_OFF">Списание (−)</option>
                    <option value="INVENTORY">Инвентаризация (=)</option>
                  </select>
                  <button
                    onClick={() => {
                      const name = (document.getElementById('sessionName') as HTMLInputElement).value;
                      const description = (document.getElementById('sessionDescription') as HTMLInputElement).value;
                      const type = (document.getElementById('sessionType') as HTMLSelectElement).value as ScanSessionKind;
                      if (name.trim()) {
                        handleCreateSession(name, description || undefined, type);
                        (document.getElementById('sessionName') as HTMLInputElement).value = '';
                        (document.getElementById('sessionDescription') as HTMLInputElement).value = '';
                      }
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium"
                  >
                    Создать
                  </button>
                </div>
              </div>

              {/* Список сессий */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Сессии сканирования</h3>
                {sessionsLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Загрузка сессий...</p>
                  </div>
                ) : scanSessions?.data && scanSessions.data.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {scanSessions.data.map((session: ScanSession) => (
                      <div key={session.id} className="bg-white border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-medium text-gray-900">{session.name}</h4>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(session.status)}`}>
                            {getStatusText(session.status)}
                          </span>
                        </div>
                        {session.description && (
                          <p className="text-sm text-gray-600 mb-3">{session.description}</p>
                        )}
                        <div className="text-xs text-gray-500 mb-3">
                          <p>Создана: {formatDate(session.createdAt)}</p>
                          {session.startTime && <p>Начало: {formatDate(session.startTime)}</p>}
                          {session.endTime && <p>Завершение: {formatDate(session.endTime)}</p>}
                        </div>
                        <div className="flex justify-between items-center">
                          <div className="text-sm text-gray-600">
                            Сканов: {session.totalScans || 0}
                          </div>
                          <button
                            onClick={() => handleDeleteSession(session.id)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            Удалить
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="text-gray-400 text-4xl mb-2">📋</div>
                    <p className="text-gray-600">Сессии сканирования не найдены</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Вкладка Результаты */}
          {activeTab === 'results' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Результаты сканирования</h3>
              {resultsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Загрузка результатов...</p>
                </div>
              ) : scanResults?.data && scanResults.data.length > 0 ? (
                <div className="space-y-4">
                  {scanResults.data.map((result: ScanResult) => (
                    <div key={result.id} className="bg-white border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                                                     <div className="flex items-center space-x-3 mb-2">
                             <span className="font-mono text-lg font-medium text-gray-900">
                               {result.scanData}
                             </span>
                             <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                               {result.scanType}
                             </span>
                           </div>
                           <div className="text-sm text-gray-600">
                             <p>Сессия: {result.sessionId || 'Не указана'}</p>
                             <p>Товар: {result.productName}</p>
                             <p>Время: {formatDate(result.createdAt)}</p>
                           </div>
                          {result.productId && (
                            <div className="mt-2">
                              <span className="text-sm text-green-600 bg-green-50 px-2 py-1 rounded">
                                Товар найден: {result.productId}
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteResult(result.id)}
                          className="text-red-600 hover:text-red-800 text-sm ml-4"
                        >
                          Удалить
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-2">📊</div>
                  <p className="text-gray-600">Результаты сканирования не найдены</p>
                </div>
              )}
            </div>
          )}

          {/* Вкладка Сканеры */}
          {activeTab === 'scanners' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Устройства сканирования</h3>
              {scannersLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Загрузка сканеров...</p>
                </div>
              ) : scanners?.data && scanners.data.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {scanners.data.map((scanner: Scanner) => (
                    <div key={scanner.id} className="bg-white border border-gray-200 rounded-lg p-4">
                                             <div className="flex justify-between items-start mb-2">
                         <h4 className="font-medium text-gray-900">{scanner.name}</h4>
                         <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                           scanner.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                         }`}>
                           {scanner.isActive ? 'Активен' : 'Неактивен'}
                         </span>
                       </div>
                       <p className="text-sm text-gray-600 mb-3">{scanner.notes || 'Описание отсутствует'}</p>
                       <div className="text-xs text-gray-500 mb-3">
                         <p>Тип: {scanner.type}</p>
                         <p>Модель: {scanner.model}</p>
                         <p>Последняя активность: {scanner.lastCalibration ? formatDate(scanner.lastCalibration) : 'Неизвестно'}</p>
                       </div>
                       <div className="flex justify-between items-center">
                         <div className="text-sm text-gray-600">
                           Серийный номер: {scanner.serialNumber}
                         </div>
                        <button
                          onClick={() => handleDeleteScanner(scanner.id)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Удалить
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-gray-400 text-4xl mb-2">🔧</div>
                  <p className="text-gray-600">Сканеры не найдены</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScanPage; 