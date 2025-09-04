import React, { useState } from 'react';

interface SkipLinkProps {
  links: Array<{
    id: string;
    label: string;
    href: string;
  }>;
}

export const SkipLink = ({ links }: SkipLinkProps): React.ReactElement | null => {
  const [isVisible, setIsVisible] = useState(false);

  // Показываем ссылки при нажатии Tab
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        setIsVisible(true);
      }
    };

    const handleClick = () => {
      setIsVisible(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('click', handleClick);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed top-0 left-0 z-50 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-lg w-full">
      <div className="container mx-auto px-4 py-2">
        <div className="flex flex-wrap gap-2">
          {links.map((link) => (
            <a
              key={link.id}
              href={link.href}
              className="inline-block px-3 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 rounded-md transition-colors duration-200"
              onClick={() => setIsVisible(false)}
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

// Предустановленные ссылки для пропуска
export const defaultSkipLinks = [
  { id: 'main-content', label: 'Перейти к основному содержимому', href: '#main-content' },
  { id: 'navigation', label: 'Перейти к навигации', href: '#navigation' },
  { id: 'search', label: 'Перейти к поиску', href: '#search' },
  { id: 'footer', label: 'Перейти к подвалу', href: '#footer' }
]; 