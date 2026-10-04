import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import ThemeToggle from '../common/ThemeToggle';
import {
  HomeIcon,
  CubeIcon,
  ArchiveBoxIcon,
  ShoppingCartIcon,
  BuildingOfficeIcon,
  TagIcon,
  ChartBarIcon,
  CalculatorIcon,
  BellIcon,
  QrCodeIcon,
  GlobeAltIcon,
  SparklesIcon,
  CreditCardIcon,
  Bars3Icon,
  XMarkIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';

const navigation = [
  { name: 'Дашборд', href: '/dashboard', icon: HomeIcon },
  { name: 'Товары', href: '/products', icon: CubeIcon },
  { name: 'Остатки', href: '/inventory', icon: ArchiveBoxIcon },
  { name: 'Заказы', href: '/orders', icon: ShoppingCartIcon },
  { name: 'Маркетплейсы', href: '/marketplace', icon: GlobeAltIcon },
  { name: 'Склады', href: '/warehouses', icon: BuildingOfficeIcon },
  { name: 'Сканирование', href: '/scan', icon: QrCodeIcon },
  { name: 'Аналитика', href: '/analytics', icon: ChartBarIcon },
  { name: 'Юнит-экономика', href: '/economics', icon: CalculatorIcon },
  { name: 'AI', href: '/ai', icon: SparklesIcon },
  { name: 'Этикетки', href: '/labels', icon: TagIcon },
  { name: 'Уведомления', href: '/notifications', icon: BellIcon },
];

const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  if (!isAuthenticated) return null;

  const link = (item: (typeof navigation)[number], mobile = false) => {
    const Icon = item.icon;
    const active = location.pathname.startsWith(item.href);
    return (
      <Link
        key={item.href}
        to={item.href}
        onClick={() => setIsMenuOpen(false)}
        className={
          mobile
            ? `flex items-center pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                active ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-transparent text-gray-600 hover:bg-gray-50'
              }`
            : `nav-link ${active ? 'nav-link-active' : ''}`
        }
        title={item.name}
      >
        <Icon className="h-5 w-5 mr-2" />
        {item.name}
      </Link>
    );
  };

  return (
    <nav className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-md shadow-lg border-b border-gray-200/50 dark:border-gray-700/50 fixed top-0 left-0 right-0 z-50">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex min-w-0">
            <Link to="/dashboard" className="flex-shrink-0 flex items-center text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              OstatokPro
            </Link>
            <div className="hidden xl:ml-6 xl:flex xl:space-x-1 overflow-x-auto">{navigation.map((i) => link(i))}</div>
          </div>

          <div className="flex items-center space-x-3">
            <ThemeToggle />
            <Link to="/upgrade" className="p-2 text-gray-400 hover:text-gray-600" title="Тариф и оплата">
              <CreditCardIcon className="h-5 w-5" />
            </Link>
            <span className="hidden sm:inline text-sm font-medium text-gray-700 dark:text-gray-200 truncate max-w-[12rem]">{user?.name ?? user?.email}</span>
            <button onClick={() => void logout()} className="p-2 text-gray-400 hover:text-gray-600" title="Выйти">
              <ArrowRightOnRectangleIcon className="h-5 w-5" />
            </button>
            <button
              onClick={() => setIsMenuOpen((v) => !v)}
              className="xl:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:bg-gray-100"
              aria-label="Меню"
            >
              {isMenuOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <div className="xl:hidden bg-white dark:bg-gray-900 max-h-[calc(100vh-4rem)] overflow-y-auto">
          <div className="pt-2 pb-3 space-y-1">{navigation.map((i) => link(i, true))}</div>
          <div className="pt-4 pb-3 border-t border-gray-200 flex items-center px-4">
            <UserCircleIcon className="h-8 w-8 text-gray-400" />
            <div className="ml-3">
              <div className="text-base font-medium text-gray-800 dark:text-gray-100">{user?.name}</div>
              <div className="text-sm text-gray-500">{user?.email}</div>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
