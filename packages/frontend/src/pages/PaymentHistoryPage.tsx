import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { billingService, Payment } from '../services/billingService';

const STATUS: Record<Payment['status'], { text: string; className: string }> = {
  PENDING: { text: 'Создан', className: 'bg-gray-100 text-gray-700' },
  PROCESSING: { text: 'Ожидает оплаты', className: 'bg-amber-100 text-amber-800' },
  COMPLETED: { text: 'Оплачен', className: 'bg-green-100 text-green-800' },
  FAILED: { text: 'Ошибка', className: 'bg-red-100 text-red-800' },
  CANCELLED: { text: 'Отменён', className: 'bg-gray-100 text-gray-600' },
  REFUNDED: { text: 'Возврат', className: 'bg-purple-100 text-purple-800' },
};

const PaymentHistoryPage: React.FC = () => {
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const returnedPaymentId = params.get('paymentId');

  // Возврат со страницы ЮKassa: сверяем статус платежа
  useEffect(() => {
    if (!returnedPaymentId) return;
    billingService
      .status(returnedPaymentId)
      .then((p) => {
        if (p.status === 'COMPLETED') toast.success('Оплата прошла, тариф активирован');
        else if (p.status === 'CANCELLED') toast.error('Платёж отменён');
        else toast('Платёж обрабатывается — статус обновится автоматически');
        void queryClient.invalidateQueries({ queryKey: ['payments'] });
        void queryClient.invalidateQueries({ queryKey: ['access'] });
      })
      .catch(() => undefined);
  }, [returnedPaymentId, queryClient]);

  const { data, isLoading } = useQuery({ queryKey: ['payments'], queryFn: billingService.history });

  if (isLoading) return <LoadingSpinner size="lg" className="h-64" />;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Платежи</h1>
      {!data?.length ? (
        <p className="text-gray-500">Платежей пока нет.</p>
      ) : (
        <div className="modern-card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead>
              <tr className="text-left text-xs uppercase text-gray-500">
                <th className="px-4 py-3">Дата</th>
                <th className="px-4 py-3">Описание</th>
                <th className="px-4 py-3 text-right">Сумма</th>
                <th className="px-4 py-3">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.map((p) => (
                <tr key={p.id} className="text-sm">
                  <td className="px-4 py-3 whitespace-nowrap">{new Date(p.createdAt).toLocaleString('ru-RU')}</td>
                  <td className="px-4 py-3">{p.description}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{p.amount.toLocaleString('ru-RU')} ₽</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${STATUS[p.status].className}`}>{STATUS[p.status].text}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PaymentHistoryPage;
