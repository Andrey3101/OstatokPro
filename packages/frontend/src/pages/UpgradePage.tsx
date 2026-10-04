import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { CheckIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { billingService, PlanId } from '../services/billingService';
import { getErrorMessage } from '../services/apiClient';

/**
 * Выбор тарифа. Оплата проходит на странице ЮKassa (карта, СБП, SberPay):
 * данные карты не попадают на сервер OstatokPro.
 */
const UpgradePage: React.FC = () => {
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly');
  const plans = useQuery({ queryKey: ['plans'], queryFn: billingService.plans });
  const access = useQuery({ queryKey: ['access'], queryFn: billingService.access });

  const checkout = useMutation({
    mutationFn: (planId: PlanId) => billingService.checkout(planId, cycle),
    onSuccess: ({ confirmationUrl }) => {
      if (confirmationUrl) window.location.assign(confirmationUrl);
      else toast.error('Платёжная система не вернула ссылку на оплату');
    },
    onError: (e) => toast.error(getErrorMessage(e, 'Не удалось создать платёж')),
  });

  if (plans.isLoading) return <LoadingSpinner size="lg" className="h-64" />;

  const a = access.data;
  const status =
    a?.plan === 'TRIAL'
      ? `Пробный период до ${new Date(a.expiresAt ?? '').toLocaleDateString('ru-RU')}`
      : a?.active
        ? `Тариф ${plans.data?.find((p) => p.id === a.plan)?.name ?? a.plan} до ${new Date(a.expiresAt ?? '').toLocaleDateString('ru-RU')}`
        : 'Подписка не активна';

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Тарифы OstatokPro</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">{status}</p>
        <div className="mt-6 inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
          {(['monthly', 'yearly'] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCycle(c)}
              className={`px-4 py-2 rounded-md text-sm font-medium ${cycle === c ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-white' : 'text-gray-600'}`}
            >
              {c === 'monthly' ? 'Помесячно' : 'На год (−2 месяца)'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {plans.data?.map((p) => {
          const price = cycle === 'yearly' ? p.priceYearly : p.priceMonthly;
          return (
            <div key={p.id} className={`modern-card p-6 flex flex-col ${p.popular ? 'ring-2 ring-blue-500' : ''}`}>
              {p.popular && <span className="self-start text-xs font-semibold text-blue-700 bg-blue-100 px-2 py-1 rounded-full mb-3">Популярный</span>}
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{p.name}</h2>
              <p className="mt-3">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">{price.toLocaleString('ru-RU')} ₽</span>
                <span className="text-gray-500"> / {cycle === 'yearly' ? 'год' : 'месяц'}</span>
              </p>
              <ul className="mt-6 space-y-2 flex-1">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <CheckIcon className="h-5 w-5 text-green-600 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button className="btn-primary mt-6" disabled={checkout.isPending} onClick={() => checkout.mutate(p.id)}>
                {checkout.isPending && checkout.variables === p.id ? 'Переход к оплате…' : 'Оплатить'}
              </button>
            </div>
          );
        })}
      </div>

      <p className="text-center text-sm text-gray-500 mt-8">
        Оплата через ЮKassa: банковские карты, СБП, SberPay. Чек отправляется на e-mail (54-ФЗ).
      </p>
    </div>
  );
};

export default UpgradePage;
