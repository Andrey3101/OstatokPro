import { z } from 'zod';

// Enum для ролей пользователей
export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
  MODERATOR = 'moderator'
}

// Enum для статусов пользователей
export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  PENDING_VERIFICATION = 'pending_verification'
}

// Enum для типов аутентификации
export enum AuthType {
  EMAIL = 'email',
  TELEGRAM = 'telegram',
  GOOGLE = 'google'
}

// Enum для тарифных планов
export enum SubscriptionPlan {
  FREE = 'free',
  BASIC = 'basic',
  PRO = 'pro',
  ENTERPRISE = 'enterprise'
}

// Схема для пользователя
export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email().optional(),
  telegramId: z.string().optional(),
  telegramUsername: z.string().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  company: z.string().optional(),
  role: z.nativeEnum(UserRole).default(UserRole.USER),
  status: z.nativeEnum(UserStatus).default(UserStatus.PENDING_VERIFICATION),
  authType: z.nativeEnum(AuthType),
  subscriptionPlan: z.nativeEnum(SubscriptionPlan).default(SubscriptionPlan.FREE),
  subscriptionExpiresAt: z.date().optional(),
  isEmailVerified: z.boolean().default(false),
  isTelegramVerified: z.boolean().default(false),
  lastLoginAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для профиля пользователя
export const UserProfileSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  avatar: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  website: z.string().url().optional(),
  address: z.object({
    country: z.string().optional(),
    city: z.string().optional(),
    street: z.string().optional(),
    postalCode: z.string().optional()
  }).optional(),
  preferences: z.object({
    language: z.string().default('ru'),
    timezone: z.string().default('Europe/Moscow'),
    currency: z.string().default('RUB'),
    notifications: z.object({
      email: z.boolean().default(true),
      telegram: z.boolean().default(true),
      push: z.boolean().default(true),
      lowStock: z.boolean().default(true),
      dailyReport: z.boolean().default(true),
      orderUpdates: z.boolean().default(true)
    }).default({}),
    stockThresholds: z.object({
      critical: z.number().int().min(0).default(2),
      warning: z.number().int().min(0).default(5)
    }).default({})
  }).default({}),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для сессии пользователя
export const UserSessionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  token: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.date(),
  ipAddress: z.string().ip().optional(),
  userAgent: z.string().optional(),
  isActive: z.boolean().default(true),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для Telegram бота
export const TelegramBotSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  botToken: z.string().min(1),
  chatId: z.string().min(1),
  isActive: z.boolean().default(true),
  lastActivityAt: z.date().optional(),
  settings: z.object({
    notifications: z.boolean().default(true),
    commands: z.boolean().default(true),
    dailyReports: z.boolean().default(true),
    stockAlerts: z.boolean().default(true),
    orderUpdates: z.boolean().default(true)
  }).default({}),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для регистрации
export const RegisterSchema = z.object({
  email: z.string().email().optional(),
  telegramId: z.string().optional(),
  telegramUsername: z.string().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  company: z.string().optional(),
  password: z.string().min(8).optional(), // только для email регистрации
  authType: z.nativeEnum(AuthType)
});

// Схема для входа
export const LoginSchema = z.object({
  email: z.string().email().optional(),
  telegramId: z.string().optional(),
  password: z.string().min(1).optional(), // только для email входа
  authType: z.nativeEnum(AuthType)
});

// Схема для восстановления пароля
export const ForgotPasswordSchema = z.object({
  email: z.string().email()
});

// Схема для сброса пароля
export const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8)
});

// Схема для изменения пароля
export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8)
});

// Схема для обновления профиля
export const UpdateProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  avatar: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  website: z.string().url().optional(),
  address: z.object({
    country: z.string().optional(),
    city: z.string().optional(),
    street: z.string().optional(),
    postalCode: z.string().optional()
  }).optional()
});

// Типы на основе схем
export type User = z.infer<typeof UserSchema>;
export type UserProfile = z.infer<typeof UserProfileSchema>;
export type UserSession = z.infer<typeof UserSessionSchema>;
export type TelegramBot = z.infer<typeof TelegramBotSchema>;
export type Register = z.infer<typeof RegisterSchema>;
export type Login = z.infer<typeof LoginSchema>;
export type ForgotPassword = z.infer<typeof ForgotPasswordSchema>;
export type ResetPassword = z.infer<typeof ResetPasswordSchema>;
export type ChangePassword = z.infer<typeof ChangePasswordSchema>;
export type UpdateProfile = z.infer<typeof UpdateProfileSchema>;

// Дополнительные типы
export interface AuthResponse {
  user: User;
  profile: UserProfile;
  session: UserSession;
  accessToken: string;
  refreshToken: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface Company {
  id: string;
  name: string;
  description?: string;
  status: 'active' | 'inactive' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface TelegramAuthData {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

export interface UserStats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  activeIntegrations: number;
  lastSyncAt?: Date;
} 