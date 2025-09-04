import React from 'react';

interface TestComponentProps {
  title: string;
  children?: React.ReactNode;
}

export const TestComponent: React.FC<TestComponentProps> = ({ title, children }) => {
  return (
    <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
        {title}
      </h2>
      {children && (
        <div className="text-gray-600 dark:text-gray-300">
          {children}
        </div>
      )}
    </div>
  );
}; 