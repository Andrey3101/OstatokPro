import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AccessibleButton } from '../components/accessibility/AccessibleButton';
import { useAccessibilityAnnouncement } from '../components/accessibility/AccessibilityAnnouncer';
import { useTheme } from '../contexts/ThemeContext';
import {
  ChartBarIcon,
  CubeIcon,
  TruckIcon,
  UserGroupIcon,
  CogIcon,
  ShieldCheckIcon,
  RocketLaunchIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme, isDark } = useTheme();
  const { announceSuccess } = useAccessibilityAnnouncement();

  const handleLogin = () => {
    announceSuccess('Переход на страницу входа');
    navigate('/login');
  };

  const handleGetStarted = () => {
    announceSuccess('Переход к регистрации');
    navigate('/register');
  };

  const features = [
    {
      icon: <CubeIcon className="h-8 w-8" />,
      title: 'Управление остатками',
      description: 'Отслеживайте товарные остатки в реальном времени с автоматическими уведомлениями'
    },
    {
      icon: <TruckIcon className="h-8 w-8" />,
      title: 'Управление заказами',
      description: 'Обрабатывайте заказы, отслеживайте статусы и управляйте доставкой'
    },
    {
      icon: <ChartBarIcon className="h-8 w-8" />,
      title: 'Аналитика и отчеты',
      description: 'Получайте детальную аналитику по продажам, прибыли и эффективности'
    },
    {
      icon: <UserGroupIcon className="h-8 w-8" />,
      title: 'Управление клиентами',
      description: 'Ведите базу клиентов, отслеживайте историю заказов и предпочтения'
    },
    {
      icon: <CogIcon className="h-8 w-8" />,
      title: 'Интеграции',
      description: 'Подключение к Wildberries, Ozon, Яндекс.Маркет и другим площадкам'
    },
    {
      icon: <ShieldCheckIcon className="h-8 w-8" />,
      title: 'Безопасность',
      description: 'Защита данных, шифрование и контроль доступа для вашего бизнеса'
    }
  ];

  const howToUse = [
    {
      step: 1,
      title: 'Регистрация',
      description: 'Создайте аккаунт и настройте профиль компании'
    },
    {
      step: 2,
      title: 'Добавление товаров',
      description: 'Загрузите каталог товаров или добавьте их вручную'
    },
    {
      step: 3,
      title: 'Настройка интеграций',
      description: 'Подключите маркетплейсы и настройте синхронизацию'
    },
    {
      step: 4,
      title: 'Начало работы',
      description: 'Используйте все возможности системы для управления бизнесом'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">O</span>
              </div>
              <span className="ml-2 text-xl font-bold text-gray-900 dark:text-white">
                OstatokPro
              </span>
            </div>
            <AccessibleButton
              variant="primary"
              size="md"
              onClick={handleLogin}
              aria-label="Войти в систему"
            >
              Войти
            </AccessibleButton>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-6">
            Управляйте остатками
            <span className="text-blue-600 dark:text-blue-400 block">как профессионал</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto">
            OstatokPro - это комплексная система управления товарными остатками, 
            заказами и аналитикой для малого и среднего бизнеса
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <AccessibleButton
              variant="primary"
              size="lg"
              onClick={handleGetStarted}
              aria-label="Начать бесплатно"
              icon={<RocketLaunchIcon className="h-5 w-5" />}
            >
              Начать бесплатно
            </AccessibleButton>
            <AccessibleButton
              variant="secondary"
              size="lg"
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
              aria-label="Узнать больше о возможностях"
            >
              Узнать больше
            </AccessibleButton>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Все необходимое для вашего бизнеса
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Наша платформа предоставляет полный набор инструментов для эффективного 
              управления товарными остатками и развития бизнеса
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="accessible-card p-6 text-center group hover:shadow-medium transition-all duration-300"
                tabIndex={0}
                role="article"
                aria-labelledby={`feature-${index}-title`}
              >
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full mb-4 group-hover:bg-blue-200 dark:group-hover:bg-blue-800 transition-colors duration-200">
                  <span className="text-blue-600 dark:text-blue-400">
                    {feature.icon}
                  </span>
                </div>
                <h3 
                  id={`feature-${index}-title`}
                  className="text-xl font-semibold text-gray-900 dark:text-white mb-3"
                >
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How to Use Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Как начать работу
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Всего 4 простых шага до полноценного использования системы
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {howToUse.map((step, index) => (
              <div
                key={index}
                className="text-center group"
                tabIndex={0}
                role="article"
                aria-labelledby={`step-${index}-title`}
              >
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 text-white rounded-full mb-4 text-2xl font-bold group-hover:bg-blue-700 transition-colors duration-200">
                  {step.step}
                </div>
                <h3 
                  id={`step-${index}-title`}
                  className="text-xl font-semibold text-gray-900 dark:text-white mb-3"
                >
                  {step.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-blue-600 dark:bg-blue-700">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Готовы оптимизировать свой бизнес?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Присоединяйтесь к тысячам компаний, которые уже используют OstatokPro
          </p>
          <AccessibleButton
            variant="secondary"
            size="lg"
            onClick={handleGetStarted}
            aria-label="Начать бесплатно прямо сейчас"
            icon={<ArrowRightIcon className="h-5 w-5" />}
            iconPosition="right"
          >
            Начать бесплатно
          </AccessibleButton>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">O</span>
                </div>
                <span className="ml-2 text-xl font-bold">OstatokPro</span>
              </div>
              <p className="text-gray-400">
                Комплексное решение для управления товарными остатками и развития бизнеса
              </p>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Продукт</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#features" className="hover:text-white transition-colors">Возможности</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Цены</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Демо</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Поддержка</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Документация</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Контакты</a></li>
                <li><a href="#" className="hover:text-white transition-colors">FAQ</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Компания</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">О нас</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Блог</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Карьера</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 OstatokPro. Все права защищены.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}; 