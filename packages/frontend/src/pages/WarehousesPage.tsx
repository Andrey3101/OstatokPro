import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { warehouseService } from "../services/warehouseService";
import { Warehouse, Location } from "@ostatokpro/shared";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  MapPinIcon,
  BuildingOfficeIcon,
  CogIcon,
  ChartBarIcon,
  CheckIcon
} from "@heroicons/react/24/outline";

const WarehousesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'warehouses' | 'locations'>('warehouses');
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedWarehouses, setSelectedWarehouses] = useState<string[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string | null>(null);

  const { data: warehouses, isLoading: warehousesLoading } = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => warehouseService.getWarehouses()
  });

  const { data: overview } = useQuery({
    queryKey: ['warehousesOverview'],
    queryFn: () => warehouseService.getWarehousesOverview()
  });

  const { data: locations, isLoading: locationsLoading } = useQuery({
    queryKey: ['warehouseLocations', selectedWarehouse],
    queryFn: () => selectedWarehouse ? warehouseService.getWarehouseLocations(selectedWarehouse) : null,
    enabled: activeTab === 'locations' && !!selectedWarehouse
  });

  const { data: warehouseTypes } = useQuery({
    queryKey: ['warehouseTypes'],
    queryFn: () => warehouseService.getWarehouseTypes()
  });

  const { data: locationTypes } = useQuery({
    queryKey: ['locationTypes'],
    queryFn: () => warehouseService.getLocationTypes()
  });

  const deleteWarehouseMutation = useMutation({
    mutationFn: (id: string) => warehouseService.deleteWarehouse(id),
    onSuccess: () => {
      toast.success('Склад удален');
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка удаления склада')
  });

  const toggleWarehouseStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => 
      warehouseService.toggleWarehouseStatus(id, isActive),
    onSuccess: () => {
      toast.success('Статус склада обновлен');
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка обновления статуса')
  });

  const deleteLocationMutation = useMutation({
    mutationFn: (id: string) => warehouseService.deleteLocation(id),
    onSuccess: () => {
      toast.success('Локация удалена');
      queryClient.invalidateQueries({ queryKey: ['warehouseLocations'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка удаления локации')
  });

  const toggleLocationStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => 
      warehouseService.toggleLocationStatus(id, isActive),
    onSuccess: () => {
      toast.success('Статус локации обновлен');
      queryClient.invalidateQueries({ queryKey: ['warehouseLocations'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка обновления статуса')
  });

  const warehouseList: Warehouse[] = warehouses?.data || [];
  const locationList: Location[] = locations?.data || [];
  const overviewData = overview?.data;

  const filteredWarehouses = warehouseList.filter(warehouse =>
    searchTerm === "" || 
    warehouse.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    warehouse.address?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelectAllWarehouses = () => {
    if (selectedWarehouses.length === filteredWarehouses.length) {
      setSelectedWarehouses([]);
    } else {
      setSelectedWarehouses(filteredWarehouses.map(w => w.id));
    }
  };

  const handleSelectWarehouse = (id: string) => {
    setSelectedWarehouses(prev => 
      prev.includes(id) 
        ? prev.filter(w => w !== id)
        : [...prev, id]
    );
  };

  const handleDeleteWarehouse = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить этот склад?')) {
      deleteWarehouseMutation.mutate(id);
    }
  };

  const handleToggleWarehouseStatus = (id: string, currentStatus: boolean) => {
    toggleWarehouseStatusMutation.mutate({ id, isActive: !currentStatus });
  };

  const handleDeleteLocation = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить эту локацию?')) {
      deleteLocationMutation.mutate(id);
    }
  };

  const handleToggleLocationStatus = (id: string, currentStatus: boolean) => {
    toggleLocationStatusMutation.mutate({ id, isActive: !currentStatus });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Склады</h1>
            <p className="text-gray-600">Управление складскими помещениями</p>
          </div>
          <button
            onClick={() => {/* TODO: Открыть модальное окно создания склада */}}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium flex items-center space-x-2"
          >
            <PlusIcon className="h-5 w-5" />
            <span>Новый склад</span>
          </button>
        </div>
      </div>

      {/* Статистика */}
      {overviewData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BuildingOfficeIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Всего складов</p>
                <p className="text-2xl font-bold text-gray-900">{overviewData.totalWarehouses}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckIcon className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Активных</p>
                <p className="text-2xl font-bold text-gray-900">{overviewData.activeWarehouses}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <ChartBarIcon className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Общая емкость</p>
                <p className="text-2xl font-bold text-gray-900">{overviewData.totalCapacity}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-lg border">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <MapPinIcon className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Использовано</p>
                <p className="text-2xl font-bold text-gray-900">{overviewData.usedCapacity}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Навигация по вкладкам */}
      <div className="bg-white rounded-lg shadow-lg border mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab('warehouses')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'warehouses'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <BuildingOfficeIcon className="h-5 w-5 inline mr-2" />
              Склады
            </button>
            <button
              onClick={() => setActiveTab('locations')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'locations'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <MapPinIcon className="h-5 w-5 inline mr-2" />
              Локации
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* Вкладка Склады */}
          {activeTab === 'warehouses' && (
            <div>
              {/* Поиск и фильтры */}
              <div className="mb-6">
                <div className="flex items-center space-x-4">
                  <div className="relative flex-1">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Поиск складов..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Таблица складов */}
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedWarehouses.length === filteredWarehouses.length && filteredWarehouses.length > 0}
                          onChange={handleSelectAllWarehouses}
                          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Название
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Тип
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Адрес
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Статус
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Создан
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Действия
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {warehousesLoading ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                          <p className="mt-2 text-gray-600">Загрузка складов...</p>
                        </td>
                      </tr>
                    ) : filteredWarehouses.length > 0 ? (
                      filteredWarehouses.map((warehouse) => (
                        <tr key={warehouse.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <input
                              type="checkbox"
                              checked={selectedWarehouses.includes(warehouse.id)}
                              onChange={() => handleSelectWarehouse(warehouse.id)}
                              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                          </td>
                                                     <td className="px-6 py-4 whitespace-nowrap">
                             <div className="text-sm font-medium text-gray-900">{warehouse.name}</div>
                             <div className="text-sm text-gray-500">{warehouse.address || 'Адрес не указан'}</div>
                           </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {warehouse.type}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {warehouse.address || 'Не указан'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              warehouse.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {warehouse.isActive ? 'Активен' : 'Неактивен'}
                            </span>
                          </td>
                                                     <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                             {formatDate(warehouse.createdAt.toISOString())}
                           </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex items-center justify-end space-x-2">
                              <button
                                onClick={() => {/* TODO: Просмотр деталей склада */}}
                                className="text-indigo-600 hover:text-indigo-900"
                                title="Просмотр"
                              >
                                <EyeIcon className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => {/* TODO: Редактирование склада */}}
                                className="text-blue-600 hover:text-blue-900"
                                title="Редактировать"
                              >
                                <PencilIcon className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleToggleWarehouseStatus(warehouse.id, warehouse.isActive)}
                                className={`${warehouse.isActive ? 'text-yellow-600 hover:text-yellow-900' : 'text-green-600 hover:text-green-900'}`}
                                title={warehouse.isActive ? 'Деактивировать' : 'Активировать'}
                              >
                                <CogIcon className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteWarehouse(warehouse.id)}
                                className="text-red-600 hover:text-red-900"
                                title="Удалить"
                              >
                                <TrashIcon className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center">
                          <div className="text-gray-400 text-4xl mb-2">🏢</div>
                          <p className="text-gray-600">Склады не найдены</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Вкладка Локации */}
          {activeTab === 'locations' && (
            <div>
              {/* Выбор склада */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Выберите склад для просмотра локаций
                </label>
                <select
                  value={selectedWarehouse || ''}
                  onChange={(e) => setSelectedWarehouse(e.target.value || null)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="">Выберите склад</option>
                  {warehouseList.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedWarehouse && (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium text-gray-900">Локации склада</h3>
                    <button
                      onClick={() => {/* TODO: Создание новой локации */}}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm"
                    >
                      Добавить локацию
                    </button>
                  </div>

                  {locationsLoading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                      <p className="mt-2 text-gray-600">Загрузка локаций...</p>
                    </div>
                  ) : locationList.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {locationList.map((location) => (
                        <div key={location.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-medium text-gray-900">{location.name}</h4>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              location.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {location.isActive ? 'Активна' : 'Неактивна'}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">{location.description}</p>
                          <div className="text-xs text-gray-500 mb-3">
                            <p>Тип: {location.type}</p>
                                                         <p>Создана: {formatDate(location.createdAt.toISOString())}</p>
                          </div>
                          <div className="flex justify-end space-x-2">
                            <button
                              onClick={() => handleToggleLocationStatus(location.id, location.isActive)}
                              className={`text-xs px-2 py-1 rounded ${
                                location.isActive 
                                  ? 'text-yellow-600 hover:text-yellow-800' 
                                  : 'text-green-600 hover:text-green-800'
                              }`}
                            >
                              {location.isActive ? 'Деактивировать' : 'Активировать'}
                            </button>
                            <button
                              onClick={() => handleDeleteLocation(location.id)}
                              className="text-xs text-red-600 hover:text-red-800 px-2 py-1 rounded"
                            >
                              Удалить
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <MapPinIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Локации не найдены</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WarehousesPage;
