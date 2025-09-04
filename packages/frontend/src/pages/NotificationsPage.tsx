import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import apiClient from "../services/apiClient";
import {
  BellIcon,
  CheckIcon,
  TrashIcon,
  EyeIcon,
  EyeSlashIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  CheckCircleIcon
} from "@heroicons/react/24/outline";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  isRead: boolean;
  createdAt: string;
  data?: any;
}

const NotificationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);

  const { data: notifications, isLoading, error } = useQuery({
    queryKey: ['notifications', filter],
    queryFn: async () => {
      const endpoint = filter === 'unread' ? '/notifications/unread/list' : '/notifications';
      const response = await apiClient.get(endpoint);
      return response.data;
    }
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      return (await apiClient.patch(`/notifications/${id}/read`)).data;
    },
    onSuccess: () => {
      toast.success('Уведомление отмечено как прочитанное');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка обновления уведомления')
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return (await apiClient.delete(`/notifications/${id}`)).data;
    },
    onSuccess: () => {
      toast.success('Уведомление удалено');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка удаления уведомления')
  });

  const bulkMarkAsReadMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const promises = ids.map(id => apiClient.patch(`/notifications/${id}/read`));
      await Promise.all(promises);
    },
    onSuccess: () => {
      toast.success('Уведомления отмечены как прочитанные');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setSelectedNotifications([]);
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка обновления уведомлений')
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const promises = ids.map(id => apiClient.delete(`/notifications/${id}`));
      await Promise.all(promises);
    },
    onSuccess: () => {
      toast.success('Уведомления удалены');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setSelectedNotifications([]);
    },
    onError: (e: any) => toast.error(e?.message || 'Ошибка удаления уведомлений')
  });

  const notificationList: Notification[] = notifications?.data || [];

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />;
      case 'error':
        return <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />;
      default:
        return <InformationCircleIcon className="h-5 w-5 text-blue-500" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'border-l-green-500 bg-green-50';
      case 'warning':
        return 'border-l-yellow-500 bg-yellow-50';
      case 'error':
        return 'border-l-red-500 bg-red-50';
      default:
        return 'border-l-blue-500 bg-blue-50';
    }
  };

  const handleSelectAll = () => {
    if (selectedNotifications.length === notificationList.length) {
      setSelectedNotifications([]);
    } else {
      setSelectedNotifications(notificationList.map(n => n.id));
    }
  };

  const handleSelectNotification = (id: string) => {
    setSelectedNotifications(prev => 
      prev.includes(id) 
        ? prev.filter(n => n !== id)
        : [...prev, id]
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Уведомления</h1>
        <p className="text-gray-600">Управление уведомлениями и оповещениями</p>
      </div>

      {/* Фильтры и действия */}
      <div className="bg-white rounded-lg shadow-lg border mb-6 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Фильтр:</span>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as any)}
                className="border border-gray-300 rounded-md px-3 py-1 text-sm"
              >
                <option value="all">Все</option>
                <option value="unread">Непрочитанные</option>
                <option value="read">Прочитанные</option>
              </select>
            </div>
          </div>

          {selectedNotifications.length > 0 && (
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                Выбрано: {selectedNotifications.length}
              </span>
              <button
                onClick={() => bulkMarkAsReadMutation.mutate(selectedNotifications)}
                className="px-3 py-1 bg-green-600 text-white rounded text-sm"
              >
                Отметить как прочитанные
              </button>
              <button
                onClick={() => bulkDeleteMutation.mutate(selectedNotifications)}
                className="px-3 py-1 bg-red-600 text-white rounded text-sm"
              >
                Удалить
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Список уведомлений */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Загрузка уведомлений...</p>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-red-600">Ошибка загрузки уведомлений</p>
          </div>
        ) : notificationList.length > 0 ? (
          notificationList.map((notification) => (
            <div
              key={notification.id}
              className={`bg-white rounded-lg shadow-lg border-l-4 p-6 ${getNotificationColor(notification.type)} ${
                !notification.isRead ? 'ring-2 ring-blue-200' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  <input
                    type="checkbox"
                    checked={selectedNotifications.includes(notification.id)}
                    onChange={() => handleSelectNotification(notification.id)}
                    className="mt-1 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  
                  <div className="flex items-center space-x-2">
                    {getNotificationIcon(notification.type)}
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="text-lg font-medium text-gray-900">
                          {notification.title}
                        </h3>
                        {!notification.isRead && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            Новое
                          </span>
                        )}
                      </div>
                      <p className="text-gray-600 mt-1">{notification.message}</p>
                      <p className="text-sm text-gray-500 mt-2">
                        {formatDate(notification.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  {!notification.isRead && (
                    <button
                      onClick={() => markAsReadMutation.mutate(notification.id)}
                      className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                      title="Отметить как прочитанное"
                    >
                      <CheckIcon className="h-5 w-5" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteMutation.mutate(notification.id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                    title="Удалить уведомление"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12">
            <BellIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Уведомлений нет
            </h3>
            <p className="text-gray-600">
              {filter === 'all' 
                ? 'У вас пока нет уведомлений'
                : filter === 'unread'
                ? 'Все уведомления прочитаны'
                : 'Нет прочитанных уведомлений'
              }
            </p>
          </div>
        )}
      </div>

      {/* Массовые действия */}
      {notificationList.length > 0 && (
        <div className="mt-6 bg-white rounded-lg shadow-lg border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <input
                type="checkbox"
                checked={selectedNotifications.length === notificationList.length}
                onChange={handleSelectAll}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">
                Выбрать все ({notificationList.length})
              </span>
            </div>
            
            {selectedNotifications.length > 0 && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => bulkMarkAsReadMutation.mutate(selectedNotifications)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700"
                >
                  Отметить как прочитанные ({selectedNotifications.length})
                </button>
                <button
                  onClick={() => bulkDeleteMutation.mutate(selectedNotifications)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700"
                >
                  Удалить ({selectedNotifications.length})
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationsPage; 