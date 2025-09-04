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
    const response = await apiClient.post("/auth/login", data);
    return response.data;
  },

  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await apiClient.post("/auth/register", data);
    return response.data;
  },

  async logout(): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.post("/auth/logout");
    return response.data;
  },

  async getCurrentUser(): Promise<UserResponse> {
    const response = await apiClient.get("/auth/me");
    return response.data;
  },

  async getCompany(): Promise<CompanyResponse> {
    const response = await apiClient.get("/auth/company");
    return response.data;
  },

  async updateProfile(data: UpdateProfileRequest): Promise<UserResponse> {
    const response = await apiClient.put("/auth/profile", data);
    return response.data;
  },

  async changePassword(data: ChangePasswordRequest): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.put("/auth/password", data);
    return response.data;
  },

  async switchCompany(data: SwitchCompanyRequest): Promise<SwitchCompanyResponse> {
    const response = await apiClient.post("/auth/switch-company", data);
    return response.data;
  },

  async refreshToken(): Promise<ApiResponse<{ accessToken: string }>> {
    const response = await apiClient.post("/auth/refresh");
    return response.data;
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
