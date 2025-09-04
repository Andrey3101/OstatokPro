import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company?: string;
  status: 'active' | 'inactive' | 'vip' | 'blocked';
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
  registrationDate: string;
  notes?: string;
  address?: {
    street: string;
    city: string;
    postalCode: string;
    country: string;
  };
}

interface CustomerFilters {
  search: string;
  status: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

const CustomersPage: React.FC = () => {
  const [filters, setFilters] = useState<CustomerFilters>({
    search: '',
    status: '',
    sortBy: 'lastName',
    sortOrder: 'asc'
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');

  const queryClient = useQueryClient();

  // Fetch customers
  const { data: customers, isLoading } = useQuery({
    queryKey: ['customers', filters],
    queryFn: async (): Promise<Customer[]> => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return [
        {
          id: '1',
          firstName: 'Иван',
          lastName: 'Петров',
          email: 'ivan.petrov@email.com',
          phone: '+7 (999) 123-45-67',
          company: 'ООО "Технологии"',
          status: 'vip',
          totalOrders: 45,
          totalSpent: 125000,
          lastOrderDate: '2024-01-15T10:30:00Z',
          registrationDate: '2023-06-15T00:00:00Z',
          notes: 'Постоянный клиент, предпочитает премиум товары',
          address: {
            street: 'ул. Ленина, 123',
            city: 'Москва',
            postalCode: '101000',
            country: 'Россия'
          }
        },
        {
          id: '2',
          firstName: 'Мария',
          lastName: 'Сидорова',
          email: 'maria.sidorova@email.com',
          phone: '+7 (999) 234-56-78',
          status: 'active',
          totalOrders: 23,
          totalSpent: 67000,
          lastOrderDate: '2024-01-14T15:20:00Z',
          registrationDate: '2023-08-20T00:00:00Z',
          notes: 'Интересуется новинками',
          address: {
            street: 'пр. Мира, 45',
            city: 'Санкт-Петербург',
            postalCode: '190000',
            country: 'Россия'
          }
        },
        {
          id: '3',
          firstName: 'Алексей',
          lastName: 'Козлов',
          email: 'alexey.kozlov@email.com',
          phone: '+7 (999) 345-67-89',
          company: 'ИП Козлов А.В.',
          status: 'active',
          totalOrders: 12,
          totalSpent: 34000,
          lastOrderDate: '2024-01-13T09:15:00Z',
          registrationDate: '2023-10-10T00:00:00Z',
          address: {
            street: 'ул. Пушкина, 67',
            city: 'Екатеринбург',
            postalCode: '620000',
            country: 'Россия'
          }
        },
        {
          id: '4',
          firstName: 'Елена',
          lastName: 'Волкова',
          email: 'elena.volkova@email.com',
          phone: '+7 (999) 456-78-90',
          status: 'inactive',
          totalOrders: 3,
          totalSpent: 8900,
          lastOrderDate: '2023-12-20T14:45:00Z',
          registrationDate: '2023-11-15T00:00:00Z',
          notes: 'Неактивен с декабря 2023'
        },
        {
          id: '5',
          firstName: 'Дмитрий',
          lastName: 'Новиков',
          email: 'dmitry.novikov@email.com',
          phone: '+7 (999) 567-89-01',
          company: 'ООО "Инновации"',
          status: 'vip',
          totalOrders: 78,
          totalSpent: 234000,
          lastOrderDate: '2024-01-12T11:30:00Z',
          registrationDate: '2023-03-01T00:00:00Z',
          notes: 'Корпоративный клиент, крупные заказы',
          address: {
            street: 'ул. Тверская, 15',
            city: 'Москва',
            postalCode: '125009',
            country: 'Россия'
          }
        }
      ];
    }
  });

  // Delete customer mutation
  const deleteCustomerMutation = useMutation({
    mutationFn: async (id: string) => {
      await new Promise(resolve => setTimeout(resolve, 500));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    }
  });

  const handleDelete = (id: string) => {
    if (window.confirm('Вы уверены, что хотите удалить этого клиента?')) {
      deleteCustomerMutation.mutate(id);
    }
  };

  const handleEdit = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowEditModal(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'inactive': return 'text-gray-600 bg-gray-100';
      case 'vip': return 'text-purple-600 bg-purple-100';
      case 'blocked': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Активен';
      case 'inactive': return 'Неактивен';
      case 'vip': return 'VIP';
      case 'blocked': return 'Заблокирован';
      default: return status;
    }
  };

  const filteredCustomers = customers?.filter(customer => {
    const matchesSearch = 
      customer.firstName.toLowerCase().includes(filters.search.toLowerCase()) ||
      customer.lastName.toLowerCase().includes(filters.search.toLowerCase()) ||
      customer.email.toLowerCase().includes(filters.search.toLowerCase()) ||
      customer.phone.includes(filters.search);
    const matchesStatus = !filters.status || customer.status === filters.status;
    
    return matchesSearch && matchesStatus;
  }) || [];

  const totalCustomers = customers?.length || 0;
  const activeCustomers = customers?.filter(c => c.status === 'active').length || 0;
  const vipCustomers = customers?.filter(c => c.status === 'vip').length || 0;
  const totalRevenue = customers?.reduce((sum, c) => sum + c.totalSpent, 0) || 0;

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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Клиенты</h1>
            <p className="text-gray-600">Управление клиентской базой</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <span>➕</span>
            <span>Добавить клиента</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Всего клиентов</h3>
              <p className="text-3xl font-bold text-blue-600">{totalCustomers}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <span className="text-2xl">��</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Активных</h3>
              <p className="text-3xl font-bold text-green-600">{activeCustomers}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <span className="text-2xl">✅</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">VIP клиентов</h3>
              <p className="text-3xl font-bold text-purple-600">{vipCustomers}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <span className="text-2xl">��</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Общая выручка</h3>
              <p className="text-3xl font-bold text-orange-600">{formatCurrency(totalRevenue)}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <span className="text-2xl">��</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="bg-white p-6 rounded-lg shadow-lg mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
            <input
              type="text"
              placeholder="Поиск по имени, email или телефону"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Все статусы</option>
              <option value="active">Активен</option>
              <option value="inactive">Неактивен</option>
              <option value="vip">VIP</option>
              <option value="blocked">Заблокирован</option>
            </select>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded ${viewMode === 'table' ? 'bg-blue-100 text-blue-600' : 'text-gray-400'}`}
              >
                📋
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded ${viewMode === 'grid' ? 'bg-blue-100 text-blue-600' : 'text-gray-400'}`}
              >
                🔲
              </button>
            </div>
            <button className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
              📤 Экспорт
            </button>
          </div>
        </div>
      </div>

      {/* Customers List */}
      {viewMode === 'table' ? (
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              Клиенты ({filteredCustomers.length})
            </h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Клиент
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Контакты
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Статус
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Заказы
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Потрачено
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Действия
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
                            <span className="text-gray-600 font-medium">
                              {customer.firstName[0]}{customer.lastName[0]}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {customer.firstName} {customer.lastName}
                          </div>
                          {customer.company && (
                            <div className="text-sm text-gray-500">{customer.company}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{customer.email}</div>
                      <div className="text-sm text-gray-500">{customer.phone}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(customer.status)}`}>
                        {getStatusText(customer.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {customer.totalOrders}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(customer.totalSpent)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(customer)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(customer.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((customer) => (
            <div key={customer.id} className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="h-12 w-12 bg-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-gray-600 font-medium text-lg">
                      {customer.firstName[0]}{customer.lastName[0]}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {customer.firstName} {customer.lastName}
                    </h3>
                    {customer.company && (
                      <p className="text-sm text-gray-500">{customer.company}</p>
                    )}
                  </div>
                </div>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(customer.status)}`}>
                  {getStatusText(customer.status)}
                </span>
              </div>
              
              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2">
                  <span className="text-gray-400">📧</span>
                  <span className="text-sm text-gray-600">{customer.email}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-gray-400">📱</span>
                  <span className="text-sm text-gray-600">{customer.phone}</span>
                </div>
                {customer.address && (
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-400">📍</span>
                    <span className="text-sm text-gray-600">{customer.address.city}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{customer.totalOrders}</div>
                  <div className="text-sm text-gray-500">Заказов</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{formatCurrency(customer.totalSpent)}</div>
                  <div className="text-sm text-gray-500">Потрачено</div>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t">
                <span className="text-sm text-gray-500">
                  Последний заказ: {formatDate(customer.lastOrderDate)}
                </span>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(customer)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(customer.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                  >
                    ��️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal Placeholder */}
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {showAddModal ? 'Добавить клиента' : 'Редактировать клиента'}
            </h3>
            <p className="text-gray-600 mb-4">
              Форма добавления/редактирования клиента будет реализована в следующих итерациях.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setShowEditModal(false);
                  setSelectedCustomer(null);
                }}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomersPage;