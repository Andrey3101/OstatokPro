import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ModernToast from './components/common/ModernToast';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Navbar from './components/layout/Navbar';
import './App.css';

// Страницы загружаются по требованию — меньше начальный бандл
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProductsPage = lazy(() => import('./pages/ProductsPage'));
const InventoryPage = lazy(() => import('./pages/InventoryPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const WarehousesPage = lazy(() => import('./pages/WarehousesPage'));
const ScanPage = lazy(() => import('./pages/ScanPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const EconomicsPage = lazy(() => import('./pages/EconomicsPage'));
const AIPage = lazy(() => import('./pages/AIPage'));
const LabelsPage = lazy(() => import('./pages/LabelsPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const UpgradePage = lazy(() => import('./pages/UpgradePage'));
const PaymentHistoryPage = lazy(() => import('./pages/PaymentHistoryPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30_000 } },
});

const Spinner = () => (
  <div className="min-h-[50vh] flex items-center justify-center">
    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
  </div>
);

const privateRoutes: Array<[string, React.LazyExoticComponent<React.ComponentType>]> = [
  ['/dashboard', DashboardPage],
  ['/products', ProductsPage],
  ['/inventory', InventoryPage],
  ['/orders', OrdersPage],
  ['/marketplace', MarketplacePage],
  ['/warehouses', WarehousesPage],
  ['/scan', ScanPage],
  ['/analytics', AnalyticsPage],
  ['/economics', EconomicsPage],
  ['/ai', AIPage],
  ['/labels', LabelsPage],
  ['/notifications', NotificationsPage],
  ['/upgrade', UpgradePage],
  ['/payments', PaymentHistoryPage],
];

/** Главная: лендинг для гостей, дашборд для авторизованных. */
const Home: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <Spinner />;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <LandingPage />;
};

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <Router>
              <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
                <Navbar />
                <main className="pt-16">
                  <Suspense fallback={<Spinner />}>
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/login" element={<ProtectedRoute requireAuth={false}><LoginPage /></ProtectedRoute>} />
                      <Route path="/register" element={<ProtectedRoute requireAuth={false}><RegisterPage /></ProtectedRoute>} />
                      {privateRoutes.map(([path, Page]) => (
                        <Route key={path} path={path} element={<ProtectedRoute><Page /></ProtectedRoute>} />
                      ))}
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </main>
                <ModernToast />
              </div>
            </Router>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
