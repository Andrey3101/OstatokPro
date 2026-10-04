import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { billingService } from '../../services/billingService';

/** Плашка о триале / скором окончании подписки (данные — с сервера, а не из даты регистрации на клиенте). */
const SubscriptionBanner: React.FC = () => {
  const { data } = useQuery({ queryKey: ['access'], queryFn: billingService.access, staleTime: 5 * 60_000 });
  if (!data) return null;

  const daysLeft = data.expiresAt ? Math.ceil((new Date(data.expiresAt).getTime() - Date.now()) / 864e5) : null;

  if (!data.active) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-center justify-between gap-4">
        <span className="text-red-800">Пробный период или подписка закончились — синхронизация и сканирование приостановлены.</span>
        <Link to="/upgrade" className="btn-primary whitespace-nowrap">Выбрать тариф</Link>
      </div>
    );
  }
  if (data.plan === 'TRIAL' || (daysLeft !== null && daysLeft <= 5)) {
    return (
      <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 flex items-center justify-between gap-4">
        <span className="text-blue-800">
          {data.plan === 'TRIAL' ? 'Пробный период' : 'Подписка'}: осталось {daysLeft} дн.
        </span>
        <Link to="/upgrade" className="btn-primary whitespace-nowrap">{data.plan === 'TRIAL' ? 'Оформить тариф' : 'Продлить'}</Link>
      </div>
    );
  }
  return null;
};

export default SubscriptionBanner;
