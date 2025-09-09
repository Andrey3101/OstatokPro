import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 'md', 
  text = 'Загрузка...', 
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-8 w-8',
    lg: 'h-12 w-12'
  };

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className={`${sizeClasses[size]} relative`}>
        {/* Внешний круг */}
        <div className={`${sizeClasses[size]} rounded-full border-4 border-gray-200 dark:border-gray-700`}></div>
        {/* Внутренний круг с анимацией */}
        <div className={`${sizeClasses[size]} rounded-full border-4 border-transparent border-t-blue-600 dark:border-t-blue-400 animate-spin absolute top-0 left-0`}></div>
        {/* Дополнительный внутренний круг для эффекта */}
        <div className={`${sizeClasses[size]} rounded-full border-4 border-transparent border-r-indigo-600 dark:border-r-indigo-400 animate-spin absolute top-0 left-0`} style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}></div>
      </div>
      {text && (
        <p className="mt-3 text-sm font-medium text-gray-600 dark:text-gray-400 animate-pulse">
          {text}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;
