import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { SubscriptionExpiredModal } from './SubscriptionExpiredModal';

interface SubscriptionExpiringBannerProps {
  className?: string;
}

export const SubscriptionExpiringBanner: React.FC<SubscriptionExpiringBannerProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showExpiredModal, setShowExpiredModal] = useState(false);

  // Показываем баннер только для пользователей с платной подпиской
  if (!user || user.subscriptionPlan === 'free') {
    return null;
  }

  // Проверяем, скоро ли истекает подписка
  if (!user.subscriptionExpiresAt) {
    return null;
  }

  const now = new Date();
  const expiresAt = new Date(user.subscriptionExpiresAt);
  const daysLeft = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  const isExpiringSoon = daysLeft <= 3;
  const isExpired = daysLeft <= 0;

  const handleRenewClick = () => {
    if (isExpired) {
      setShowExpiredModal(true);
    } else {
      navigate('/upgrade');
    }
  };

  if (isExpired) {
    return (
      <>
        <div className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  Подписка истекла
                </h3>
                <p className="text-sm text-red-700">
                  Продлите подписку, чтобы продолжить пользоваться системой
                </p>
              </div>
            </div>
            <div className="flex-shrink-0">
              <button
                onClick={handleRenewClick}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Продлить подписку
              </button>
            </div>
          </div>
        </div>
        
        <SubscriptionExpiredModal 
          isOpen={showExpiredModal}
          onClose={() => setShowExpiredModal(false)}
          subscriptionPlan={user.subscriptionPlan}
          daysLeft={daysLeft}
        />
      </>
    );
  }

  if (!isExpiringSoon) {
    return null;
  }

  return (
    <div className={`bg-orange-50 border border-orange-200 rounded-lg p-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-orange-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-orange-800">
              Подписка скоро истечет
            </h3>
            <p className="text-sm text-orange-700">
              Ваша {user.subscriptionPlan} подписка истекает через {daysLeft} дней
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="text-right">
            <div className="text-2xl font-bold text-orange-600">
              {daysLeft}
            </div>
            <p className="text-xs text-orange-600">
              {daysLeft === 1 ? 'день' : 'дней'}
            </p>
          </div>
          <button
            onClick={handleRenewClick}
            className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-md text-sm font-medium"
          >
            Продлить
          </button>
        </div>
      </div>
    </div>
  );
}; 