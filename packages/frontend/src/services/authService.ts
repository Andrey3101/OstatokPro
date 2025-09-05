import { apiClient } from "./apiClient";
import {
  User,
  Company,
  AuthTokens,
  ApiResponse
} from "@ostatokpro/shared";

// Local types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationType?: string;
  companyName?: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface SwitchCompanyRequest {
  companyId: string;
}

// Response types using shared ApiResponse
export type AuthResponse = ApiResponse<{
  user: User;
  company: Company;
  accessToken: string;
  refreshToken: string;
}>;

export type UserResponse = ApiResponse<User>;
export type CompanyResponse = ApiResponse<Company>;
export type SwitchCompanyResponse = ApiResponse<{
  user: User;
  company: Company;
}>;

export const authService = {
  async login(data: LoginRequest): Promise<AuthResponse> {
    return apiClient.post('/auth/login', data);
  },

  async register(data: RegisterRequest): Promise<AuthResponse> {
    return apiClient.post('/auth/register', data);
  },

  async logout(): Promise<ApiResponse<void>> {
    return apiClient.post('/auth/logout');
  },

  async getCurrentUser(): Promise<UserResponse> {
    return apiClient.get('/auth/me');
  },

  async getCompany(): Promise<CompanyResponse> {
    return apiClient.get('/auth/company');
  },

  async updateProfile(data: UpdateProfileRequest): Promise<UserResponse> {
    return apiClient.put('/auth/profile', data);
  },

  async changePassword(data: ChangePasswordRequest): Promise<ApiResponse<void>> {
    return apiClient.put('/auth/password', data);
  },

  async switchCompany(data: SwitchCompanyRequest): Promise<SwitchCompanyResponse> {
    return apiClient.post('/auth/switch-company', data);
  },

  async refreshToken(): Promise<ApiResponse<AuthTokens>> {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }
    return apiClient.post('/auth/refresh', { refreshToken });
  },

  async forgotPassword(email: string): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.post("/auth/forgot-password", { email });
    return response.data;
  },

  async resetPassword(token: string, password: string): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.post("/auth/reset-password", { token, password });
    return response.data;
  }
};

// Re-export types for convenience
export type { User, Company, AuthTokens };
