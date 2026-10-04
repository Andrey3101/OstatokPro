import { apiClient, ApiResponse } from './apiClient';

export interface Overview {
  period: { from: string; to: string; days: number };
  products: number;
  integrations: number;
  stock: { units: number; value: number; outOfStock: number; lowStock: number };
  orders: number;
  revenue: number;
  averageOrder: number;
  ordersChangePercent: number | null;
  revenueChangePercent: number | null;
  byMarketplace: Array<{ marketplace: string | null; orders: number; revenue: number }>;
}

export interface SalesPoint {
  date: string;
  orders: number;
  revenue: number;
}

export type ForecastStatus = 'OUT_OF_STOCK' | 'CRITICAL' | 'REORDER' | 'OK' | 'NO_SALES';

export interface ForecastRow {
  productId: string;
  sku: string;
  name: string;
  available: number;
  avgDailySales: number;
  daysOfStock: number | null;
  safetyStock: number;
  reorderPoint: number;
  recommendedOrderQty: number;
  status: ForecastStatus;
}

export interface ProfitRow {
  productId: string;
  sku: string;
  name: string;
  price: number;
  netProfit: number;
  marginPercent: number;
  roiPercent: number;
  breakEvenPrice: number;
}

export const analyticsService = {
  async overview(period = 'month'): Promise<Overview> {
    const { data } = await apiClient.get<ApiResponse<Overview>>('/analytics/overview', { params: { period } });
    return data.data;
  },
  async sales(period = 'month'): Promise<SalesPoint[]> {
    const { data } = await apiClient.get<ApiResponse<SalesPoint[]>>('/analytics/sales', { params: { period } });
    return data.data;
  },
  async stockForecast(params: { window?: number; leadTime?: number; serviceLevel?: number } = {}): Promise<ForecastRow[]> {
    const { data } = await apiClient.get<ApiResponse<ForecastRow[]>>('/analytics/stock-forecast', { params });
    // JSON не передаёт Infinity — сервер отдаёт null
    return data.data;
  },
  async profitability(): Promise<{ rows: ProfitRow[]; taxRegime: string; vatRate: number }> {
    const { data } = await apiClient.get<ApiResponse<ProfitRow[]> & { meta: { taxRegime: string; vatRate: number } }>('/analytics/profitability');
    return { rows: data.data, taxRegime: data.meta.taxRegime, vatRate: data.meta.vatRate };
  },
};

export const MARKETPLACE_LABEL: Record<string, string> = {
  WILDBERRIES: 'Wildberries',
  OZON: 'Ozon',
  YANDEX_MARKET: 'Яндекс Маркет',
};

export const FORECAST_LABEL: Record<ForecastStatus, { text: string; className: string }> = {
  OUT_OF_STOCK: { text: 'Нет в наличии', className: 'bg-red-100 text-red-800' },
  CRITICAL: { text: 'Закончится до поставки', className: 'bg-red-50 text-red-700' },
  REORDER: { text: 'Пора заказывать', className: 'bg-amber-100 text-amber-800' },
  OK: { text: 'В норме', className: 'bg-green-100 text-green-800' },
  NO_SALES: { text: 'Нет продаж', className: 'bg-gray-100 text-gray-600' },
};

export const rub = (v: number) => `${Math.round(v).toLocaleString('ru-RU')} ₽`;
