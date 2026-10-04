import { apiClient, ApiResponse, tokenStore } from './apiClient';

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'VIEWER';
  status: string;
  companyId: string | null;
  subscription: 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE';
  subscriptionExpiresAt: string | null;
  telegramConnected: boolean;
  createdAt: string;
  company: { id: string; name: string; taxRegime: string; vatRate: number; stockSyncMode: string } | null;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  companyName?: string;
  acceptTerms: true;
}

type AuthPayload = { user: AuthUser; accessToken: string; refreshToken: string };

export const authService = {
  async login(email: string, password: string): Promise<AuthUser> {
    const { data } = await apiClient.post<ApiResponse<AuthPayload>>('/auth/login', { email, password });
    tokenStore.set(data.data);
    return data.data.user;
  },

  async register(payload: RegisterRequest): Promise<AuthUser> {
    const { data } = await apiClient.post<ApiResponse<AuthPayload>>('/auth/register', payload);
    tokenStore.set(data.data);
    return data.data.user;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      tokenStore.clear();
    }
  },

  async me(): Promise<AuthUser> {
    const { data } = await apiClient.get<ApiResponse<AuthUser>>('/auth/me');
    return data.data;
  },

  async updateProfile(payload: { name?: string; email?: string }): Promise<AuthUser> {
    const { data } = await apiClient.put<ApiResponse<AuthUser>>('/auth/profile', payload);
    return data.data;
  },

  async updateCompany(payload: { name?: string; inn?: string; taxRegime?: string; vatRate?: number; stockSyncMode?: string }) {
    const { data } = await apiClient.put('/auth/company', payload);
    return data.data;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.put('/auth/password', { currentPassword, newPassword });
  },

  async forgotPassword(email: string): Promise<string> {
    const { data } = await apiClient.post<ApiResponse<{ message: string }>>('/auth/forgot-password', { email });
    return data.data.message;
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await apiClient.post('/auth/reset-password', { token, newPassword });
  },
};
