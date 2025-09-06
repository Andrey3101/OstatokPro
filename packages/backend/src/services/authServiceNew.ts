import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { config } from '../config';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

// Типы для JWT payload
interface JWTPayload {
  userId: string;
  companyId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

// Типы для токенов
interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// In-memory storage для refresh токенов (в production использовать Redis)
const refreshTokens = new Map<string, { userId: string; expiresAt: Date }>();

export class AuthService {
  // Генерация JWT токенов
  private static generateTokens(userId: string, companyId: string, email: string, role: string): TokenPair {
    if (!config.jwt.secret) {
      throw new Error('JWT secret is not configured');
    }

    const accessToken = (jwt.sign as any)(
      { userId, companyId, email, role },
      config.jwt.secret,
      { expiresIn: config.jwt.accessTokenExpiresIn }
    );

    const refreshToken = (jwt.sign as any)(
      { userId, companyId, email, role, type: 'refresh' },
      config.jwt.secret,
      { expiresIn: config.jwt.refreshTokenExpiresIn }
    );

    return { accessToken, refreshToken };
  }

  // Валидация JWT токена
  static validateToken(token: string): JWTPayload | null {
    try {
      if (!config.jwt.secret) {
        throw new Error('JWT secret is not configured');
      }
      
      const decoded = jwt.verify(token, config.jwt.secret) as JWTPayload;
      return decoded;
    } catch (error) {
      logger.warn('Token validation failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      return null;
    }
  }

  // Регистрация пользователя
  static async register(email: string, password: string, firstName: string, lastName: string) {
    try {
      // Проверяем, существует ли пользователь
      const existingUser = await prisma.user.findFirst({
        where: { email }
      });
      
      if (existingUser) {
        throw new Error('Пользователь с таким email уже существует');
      }

      // Получаем дефолтную компанию или создаем новую
      let defaultCompany = await prisma.company.findFirst({
        where: { name: 'Default Company' }
      });

      if (!defaultCompany) {
        defaultCompany = await prisma.company.create({
          data: {
            name: 'Default Company',
            status: 'ACTIVE',
            email: 'default@company.com',
            timezone: 'Europe/Moscow',
            currency: 'RUB',
            language: 'ru',
            maxUsers: 5,
            maxProducts: 1000,
            maxWarehouses: 3,
            storageLimitGb: 10,
            tags: []
          }
        });
      }

      // Хешируем пароль
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Создаем нового пользователя
      const newUser = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          role: 'EMPLOYEE',
          status: 'ACTIVE',
          subscription: 'FREE',
          companyId: defaultCompany.id
        }
      });

      // Генерируем токены
      const tokens = this.generateTokens(newUser.id, newUser.companyId || '', newUser.email, newUser.role);
      
      // Сохраняем refresh токен
      refreshTokens.set(tokens.refreshToken, {
        userId: newUser.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 дней
      });

      logger.info('User registered successfully', { email, userId: newUser.id });

      return {
        user: {
          id: newUser.id,
          companyId: newUser.companyId,
          email: newUser.email,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          role: newUser.role,
          isActive: newUser.status === 'ACTIVE',
          createdAt: newUser.createdAt.toISOString(),
          updatedAt: newUser.updatedAt.toISOString()
        },
        ...tokens
      };
    } catch (error) {
      logger.error('Registration failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Вход пользователя
  static async login(email: string, password: string) {
    try {
      // Ищем пользователя
      const user = await prisma.user.findFirst({
        where: { email },
        include: {
          company: true
        }
      });
      
      if (!user) {
        throw new Error('Неверный email или пароль');
      }

      if (user.status !== 'ACTIVE') {
        throw new Error('Аккаунт заблокирован');
      }

      // Проверяем пароль
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new Error('Неверный email или пароль');
      }

      // Генерируем токены
      const tokens = this.generateTokens(user.id, user.companyId || '', user.email, user.role);
      
      // Сохраняем refresh токен
      refreshTokens.set(tokens.refreshToken, {
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 дней
      });

      logger.info('User logged in successfully', { email, userId: user.id });

      return {
        user: {
          id: user.id,
          companyId: user.companyId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isActive: user.status === 'ACTIVE',
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString()
        },
        ...tokens
      };
    } catch (error) {
      logger.error('Login failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Обновление токенов
  static async refreshToken(refreshToken: string) {
    try {
      // Проверяем refresh токен
      const tokenData = refreshTokens.get(refreshToken);
      if (!tokenData) {
        throw new Error('Недействительный refresh токен');
      }

      if (tokenData.expiresAt < new Date()) {
        refreshTokens.delete(refreshToken);
        throw new Error('Refresh токен истек');
      }

      // Валидируем токен
      const decoded = this.validateToken(refreshToken);
      if (!decoded) {
        throw new Error('Недействительный refresh токен');
      }

      // Получаем пользователя
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        include: {
          company: true
        }
      });

      if (!user || user.status !== 'ACTIVE') {
        throw new Error('Пользователь не найден или заблокирован');
      }

      // Генерируем новые токены
      const tokens = this.generateTokens(user.id, user.companyId || '', user.email, user.role);
      
      // Удаляем старый refresh токен
      refreshTokens.delete(refreshToken);
      
      // Сохраняем новый refresh токен
      refreshTokens.set(tokens.refreshToken, {
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 дней
      });

      logger.info('Tokens refreshed successfully', { userId: user.id });

      return {
        user: {
          id: user.id,
          companyId: user.companyId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isActive: user.status === 'ACTIVE',
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString()
        },
        ...tokens
      };
    } catch (error) {
      logger.error('Token refresh failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Выход пользователя
  static async logout(refreshToken: string) {
    try {
      // Удаляем refresh токен
      refreshTokens.delete(refreshToken);
      
      logger.info('User logged out successfully');
      
      return { success: true };
    } catch (error) {
      logger.error('Logout failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Получение текущего пользователя
  static async getCurrentUser(userId: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          company: true
        }
      });

      if (!user) {
        throw new Error('Пользователь не найден');
      }

      return {
        user: {
          id: user.id,
          companyId: user.companyId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isActive: user.status === 'ACTIVE',
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString()
        }
      };
    } catch (error) {
      logger.error('Get current user failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Получение информации о компании
  static async getCompany(companyId: string) {
    try {
      const company = await prisma.company.findUnique({
        where: { id: companyId }
      });

      if (!company) {
        throw new Error('Компания не найдена');
      }

      return {
        company: {
          id: company.id,
          name: company.name,
          legalName: company.legalName,
          status: company.status,
          phone: company.phone,
          email: company.email,
          website: company.website,
          timezone: company.timezone,
          currency: company.currency,
          language: company.language,
          maxUsers: company.maxUsers,
          maxProducts: company.maxProducts,
          maxWarehouses: company.maxWarehouses,
          storageLimitGb: company.storageLimitGb,
          logoUrl: company.logoUrl,
          description: company.description,
          tags: company.tags,
          createdAt: company.createdAt.toISOString(),
          updatedAt: company.updatedAt.toISOString()
        }
      };
    } catch (error) {
      logger.error('Get company failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Получение компании пользователя
  static async getUserCompany(userId: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          company: true
        }
      });

      if (!user || !user.company) {
        throw new Error('Компания пользователя не найдена');
      }

      return {
        company: {
          id: user.company.id,
          name: user.company.name,
          legalName: user.company.legalName,
          status: user.company.status,
          phone: user.company.phone,
          email: user.company.email,
          website: user.company.website,
          timezone: user.company.timezone,
          currency: user.company.currency,
          language: user.company.language,
          maxUsers: user.company.maxUsers,
          maxProducts: user.company.maxProducts,
          maxWarehouses: user.company.maxWarehouses,
          storageLimitGb: user.company.storageLimitGb,
          logoUrl: user.company.logoUrl,
          description: user.company.description,
          tags: user.company.tags,
          createdAt: user.company.createdAt.toISOString(),
          updatedAt: user.company.updatedAt.toISOString()
        }
      };
    } catch (error) {
      logger.error('Get user company failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Переключение между компаниями
  static async switchCompany(userId: string, companyId: string) {
    try {
      // Проверяем, что пользователь имеет доступ к компании
      const user = await prisma.user.findFirst({
        where: { 
          id: userId,
          companyId: companyId
        }
      });

      if (!user) {
        throw new Error('Доступ к компании запрещен');
      }

      // Генерируем новые токены с новой компанией
      const tokens = this.generateTokens(user.id, companyId, user.email, user.role);

      logger.info('User switched company successfully', { userId, companyId });

      return {
        user: {
          id: user.id,
          companyId: user.companyId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isActive: user.status === 'ACTIVE',
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString()
        },
        ...tokens
      };
    } catch (error) {
      logger.error('Switch company failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Обновление профиля
  static async updateProfile(userId: string, firstName: string, lastName: string) {
    try {
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          firstName,
          lastName
        }
      });

      logger.info('Profile updated successfully', { userId });

      return {
        user: {
          id: updatedUser.id,
          companyId: updatedUser.companyId,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          role: updatedUser.role,
          isActive: updatedUser.status === 'ACTIVE',
          createdAt: updatedUser.createdAt.toISOString(),
          updatedAt: updatedUser.updatedAt.toISOString()
        }
      };
    } catch (error) {
      logger.error('Profile update failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  // Изменение пароля
  static async changePassword(userId: string, currentPassword: string, newPassword: string) {
    try {
      // Получаем пользователя
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        throw new Error('Пользователь не найден');
      }

      // Проверяем текущий пароль
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new Error('Неверный текущий пароль');
      }

      // Хешируем новый пароль
      const saltRounds = 12;
      const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

      // Обновляем пароль
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword }
      });

      logger.info('Password changed successfully', { userId });

      return { success: true };
    } catch (error) {
      logger.error('Password change failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }
} 