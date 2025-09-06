import { User as SharedUser, UserRole, UserStatus, AuthType, SubscriptionPlan } from '@ostatokpro/shared';

// Типы для Prisma User (из базы данных)
export interface PrismaUser {
  id: string;
  email: string;
  password: string;
  name: string | null;
  firstName?: string | null;
  lastName?: string | null;
  role?: string;
  status?: string;
  subscription?: string;
  companyId?: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

// Адаптер для преобразования Prisma User в Shared User
export function adaptPrismaUserToShared(prismaUser: PrismaUser): SharedUser {
  return {
    id: prismaUser.id,
    email: prismaUser.email,
    firstName: prismaUser.firstName || prismaUser.name || '',
    lastName: prismaUser.lastName || '',
    role: mapRoleToShared(prismaUser.role || 'USER'),
    status: mapStatusToShared(prismaUser.status || 'ACTIVE'),
    authType: AuthType.EMAIL,
    subscriptionPlan: mapSubscriptionToShared(prismaUser.subscription || 'FREE'),
    isEmailVerified: true, // По умолчанию считаем верифицированным
    isTelegramVerified: false, // По умолчанию не верифицирован через Telegram
    createdAt: prismaUser.createdAt,
    updatedAt: prismaUser.updatedAt,
    lastLoginAt: prismaUser.lastLoginAt
  };
}

// Функции для маппинга enum значений
function mapRoleToShared(role: string): UserRole {
  switch (role.toLowerCase()) {
    case 'admin':
      return UserRole.ADMIN;
    case 'moderator':
      return UserRole.MODERATOR;
    case 'user':
    default:
      return UserRole.USER;
  }
}

function mapStatusToShared(status: string): UserStatus {
  switch (status.toLowerCase()) {
    case 'active':
      return UserStatus.ACTIVE;
    case 'inactive':
      return UserStatus.INACTIVE;
    case 'suspended':
      return UserStatus.SUSPENDED;
    case 'pending_verification':
      return UserStatus.PENDING_VERIFICATION;
    default:
      return UserStatus.PENDING_VERIFICATION;
  }
}

function mapSubscriptionToShared(subscription: string): SubscriptionPlan {
  switch (subscription.toLowerCase()) {
    case 'basic':
      return SubscriptionPlan.BASIC;
    case 'pro':
      return SubscriptionPlan.PRO;
    case 'enterprise':
      return SubscriptionPlan.ENTERPRISE;
    case 'free':
    default:
      return SubscriptionPlan.FREE;
  }
}

// Адаптер для преобразования Shared User в Prisma User (для создания/обновления)
export function adaptSharedUserToPrisma(sharedUser: Partial<SharedUser>): Partial<PrismaUser> {
  return {
    ...(sharedUser.id && { id: sharedUser.id }),
    ...(sharedUser.email && { email: sharedUser.email }),
    ...(sharedUser.firstName && { firstName: sharedUser.firstName }),
    ...(sharedUser.lastName && { lastName: sharedUser.lastName }),
    ...(sharedUser.role && { role: mapRoleToPrisma(sharedUser.role) }),
    ...(sharedUser.status && { status: mapStatusToPrisma(sharedUser.status) }),
    ...(sharedUser.subscriptionPlan && { subscription: mapSubscriptionToPrisma(sharedUser.subscriptionPlan) }),
    ...(sharedUser.lastLoginAt && { lastLoginAt: sharedUser.lastLoginAt })
  };
}

// Обратные функции маппинга
function mapRoleToPrisma(role: UserRole): string {
  switch (role) {
    case UserRole.ADMIN:
      return 'ADMIN';
    case UserRole.MODERATOR:
      return 'MODERATOR';
    case UserRole.USER:
    default:
      return 'USER';
  }
}

function mapStatusToPrisma(status: UserStatus): string {
  switch (status) {
    case UserStatus.ACTIVE:
      return 'ACTIVE';
    case UserStatus.INACTIVE:
      return 'INACTIVE';
    case UserStatus.SUSPENDED:
      return 'SUSPENDED';
    case UserStatus.PENDING_VERIFICATION:
      return 'PENDING_VERIFICATION';
    default:
      return 'PENDING_VERIFICATION';
  }
}

function mapSubscriptionToPrisma(subscription: SubscriptionPlan): string {
  switch (subscription) {
    case SubscriptionPlan.BASIC:
      return 'BASIC';
    case SubscriptionPlan.PRO:
      return 'PRO';
    case SubscriptionPlan.ENTERPRISE:
      return 'ENTERPRISE';
    case SubscriptionPlan.FREE:
    default:
      return 'FREE';
  }
}

// Утилита для создания API ответа с адаптированным пользователем
export function createUserResponse(prismaUser: PrismaUser) {
  return {
    user: adaptPrismaUserToShared(prismaUser)
  };
}

// Утилита для валидации данных пользователя через shared схемы
export function validateUserData(data: any, schema: any) {
  try {
    return schema.parse(data);
  } catch (error) {
    throw new Error(`Validation error: ${error}`);
  }
} 