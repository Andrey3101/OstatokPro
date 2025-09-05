import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { TrialExpiredModal } from './TrialExpiredModal';

interface TrialBannerProps {
  className?: string;
}

export const TrialBanner: React.FC<TrialBannerProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showExpiredModal, setShowExpiredModal] = useState(false);

  // Показываем баннер только для бесплатных пользователей
  if (!user || user.subscriptionPlan !== 'free') {
    return null;
  }

  // Временная логика расчета дней - в реальном приложении это должно приходить с бэкенда
  const userCreatedDate = new Date(user.createdAt);
  const trialEndDate = new Date(userCreatedDate.getTime() + 14 * 24 * 60 * 60 * 1000);
  const now = new Date();
  const daysLeft = Math.max(0, Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  
  const isExpiringSoon = daysLeft <= 3;
  const isExpired = daysLeft === 0;

  const handleUpgradeClick = () => {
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
                  Пробный период истек
                </h3>
                <p className="text-sm text-red-700">
                  Обновите подписку, чтобы продолжить пользоваться системой
                </p>
              </div>
            </div>
            <div className="flex-shrink-0">
              <button
                onClick={handleUpgradeClick}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Обновить подписку
              </button>
            </div>
          </div>
        </div>
        
        <TrialExpiredModal 
          isOpen={showExpiredModal}
          onClose={() => setShowExpiredModal(false)}
          daysLeft={daysLeft}
        />
      </>
    );
  }

  return (
    <div className={`${isExpiringSoon ? 'bg-yellow-50 border-yellow-200' : 'bg-blue-50 border-blue-200'} border rounded-lg p-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <svg className={`h-5 w-5 ${isExpiringSoon ? 'text-yellow-400' : 'text-blue-400'}`} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className={`text-sm font-medium ${isExpiringSoon ? 'text-yellow-800' : 'text-blue-800'}`}>
              Пробный период
            </h3>
            <p className={`text-sm ${isExpiringSoon ? 'text-yellow-700' : 'text-blue-700'}`}>
              {isExpiringSoon 
                ? `Осталось ${daysLeft} дней. Не забудьте обновить подписку!`
                : `У вас есть доступ ко всем функциям еще ${daysLeft} дней`
              }
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="text-right">
            <div className={`text-2xl font-bold ${isExpiringSoon ? 'text-yellow-600' : 'text-blue-600'}`}>
              {daysLeft}
            </div>
            <p className={`text-xs ${isExpiringSoon ? 'text-yellow-600' : 'text-blue-600'}`}>
              {daysLeft === 1 ? 'день' : 'дней'}
            </p>
          </div>
          <button
            onClick={handleUpgradeClick}
            className={`${isExpiringSoon ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-blue-600 hover:bg-blue-700'} text-white px-4 py-2 rounded-md text-sm font-medium`}
          >
            Обновить
          </button>
        </div>
      </div>
    </div>
  );
};