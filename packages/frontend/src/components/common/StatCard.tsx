import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  icon?: React.ComponentType<{ className?: string }>;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'indigo';
  className?: string;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  icon: Icon,
  color = 'blue',
  className = ''
}) => {
  const colorClasses = {
    blue: {
      card: 'stat-card',
      gradient: 'from-blue-600 to-indigo-600',
      dot: 'bg-blue-500'
    },
    green: {
      card: 'stat-card stat-card-success',
      gradient: 'from-green-600 to-emerald-600',
      dot: 'bg-green-500'
    },
    yellow: {
      card: 'stat-card stat-card-warning',
      gradient: 'from-yellow-600 to-amber-600',
      dot: 'bg-yellow-500'
    },
    red: {
      card: 'stat-card stat-card-error',
      gradient: 'from-red-600 to-rose-600',
      dot: 'bg-red-500'
    },
    purple: {
      card: 'stat-card',
      gradient: 'from-purple-600 to-violet-600',
      dot: 'bg-purple-500'
    },
    indigo: {
      card: 'stat-card',
      gradient: 'from-indigo-600 to-blue-600',
      dot: 'bg-indigo-500'
    }
  };

  const currentColor = colorClasses[color];

  return (
    <div className={`${currentColor.card} p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
        <div className="flex items-center space-x-2">
          {Icon && <Icon className="h-5 w-5 text-gray-400 dark:text-gray-500" />}
          <div className={`w-3 h-3 ${currentColor.dot} rounded-full animate-pulse`}></div>
        </div>
      </div>
      
      <div className="mb-2">
        <p className={`text-3xl font-bold bg-gradient-to-r ${currentColor.gradient} bg-clip-text text-transparent`}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </p>
        {subtitle && (
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {subtitle}
          </p>
        )}
      </div>
      
      {trend && (
        <div className="flex items-center text-sm">
          <span className={`font-medium ${trend.isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {trend.isPositive ? '+' : ''}{trend.value}%
          </span>
          <span className="text-gray-500 dark:text-gray-400 ml-1">
            за период
          </span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
