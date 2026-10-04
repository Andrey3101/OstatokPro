import { apiClient, ApiResponse } from './apiClient';

export type PlanId = 'BASIC' | 'PRO' | 'ENTERPRISE';

export interface Plan {
  id: PlanId;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  features: string[];
  popular?: boolean;
}

export interface Access {
  plan: PlanId | 'TRIAL' | 'EXPIRED';
  active: boolean;
  expiresAt: string | null;
  limits: { products: number | null; integrations: number | null };
}

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  description: string | null;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
  createdAt: string;
  paidAt: string | null;
}

export const billingService = {
  async plans(): Promise<Plan[]> {
    const { data } = await apiClient.get<ApiResponse<Plan[]>>('/payments/plans');
    return data.data;
  },
  async access(): Promise<Access> {
    const { data } = await apiClient.get<ApiResponse<Access>>('/payments/subscription');
    return data.data;
  },
  /** Возвращает ссылку на оплату ЮKassa — данные карты вводятся на стороне ЮKassa. */
  async checkout(planId: PlanId, billingCycle: 'monthly' | 'yearly'): Promise<{ paymentId: string; confirmationUrl?: string }> {
    const { data } = await apiClient.post<ApiResponse<{ paymentId: string; confirmationUrl?: string }>>('/payments/checkout', { planId, billingCycle });
    return data.data;
  },
  async history(): Promise<Payment[]> {
    const { data } = await apiClient.get<ApiResponse<Payment[]>>('/payments');
    return data.data;
  },
  async status(id: string): Promise<Payment> {
    const { data } = await apiClient.get<ApiResponse<Payment>>(`/payments/${id}`);
    return data.data;
  },
};
