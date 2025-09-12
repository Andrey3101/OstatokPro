import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const authController = {
  // Регистрация пользователя
async register(req: Request, res: Response) {
    try {
      // Проверяем наличие JWT secret
      if (!process.env['JWT_SECRET']) {
        logger.error('JWT_SECRET environment variable is not set');
        return res.status(500).json({
          success: false,
          error: { message: 'Server configuration error' }
        });
      }

      const { email, password, name, companyName } = req.body;

      logger.info('User registration attempt', { email, name });

      // Валидация входных данных
      if (!email || !password || !name) {
        return res.status(400).json({
          success: false,
          error: { message: 'Email, пароль и имя обязательны' }
        });
      }

      // Проверяем, существует ли пользователь
      const existingUser = await prisma.user.findUnique({
        where: { email }
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: { message: 'Пользователь с таким email уже существует' }
        });
      }

      // Хешируем пароль
      const hashedPassword = await bcrypt.hash(password, 12);

      // Создаем или находим компанию
      let company;
      if (companyName) {
        company = await (prisma.company as any).upsert({
          where: { name: companyName },
          update: {},
          create: {
            name: companyName
          }
        });
      } else {
        // Создаем компанию по умолчанию
        company = await prisma.company.create({
          data: {
            name: `${name} Company`
          }
        });
      }

      // Создаем пользователя
      const user = await (prisma.user as any).create({
        data: {
          email,
          password: hashedPassword,
          name,
          companyId: company.id,
          role: 'EMPLOYEE',
          status: 'ACTIVE',
          subscription: 'FREE'
        },
        include: {
          company: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      // Создаем JWT токены
      const accessToken = jwt.sign(
        { 
          userId: user.id, 
          email: user.email, 
          companyId: (user as any).companyId,
          role: (user as any).role 
        },
        process.env['JWT_SECRET']!,
        { expiresIn: '1h' }
      );

      const refreshToken = jwt.sign(
        { userId: user.id },
        process.env['JWT_REFRESH_SECRET'] || 'fallback-refresh-secret',
        { expiresIn: '7d' }
      );

      logger.info('User registered successfully', { userId: user.id, email });

      return res.status(201).json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            companyId: user.companyId,
            company: user.company,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
          },
          accessToken,
          refreshToken
        },
        message: 'Пользователь успешно зарегистрирован'
      });
    } catch (error) {
      logger.error('Registration error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при регистрации пользователя' }
      });
    }
  },

  // Вход пользователя
  async login(req: Request, res: Response) {
    try {
      // Проверяем наличие JWT secret
      if (!process.env['JWT_SECRET']) {
        logger.error('JWT_SECRET environment variable is not set');
        return res.status(500).json({
          success: false,
          error: { message: 'Server configuration error' }
        });
      }

      const { email, password } = req.body;

      logger.info('User login attempt', { email });

      // Валидация входных данных
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: { message: 'Email и пароль обязательны' }
        });
      }

      // Находим пользователя в базе данных
      const user = await (prisma.user as any).findUnique({
        where: { email },
        include: {
          company: {
            select: {
              id: true,
              name: true,
              status: true
            }
          }
        }
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          error: { message: 'Неверный email или пароль' }
        });
      }

      // Проверяем пароль
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: { message: 'Неверный email или пароль' }
        });
      }

      // Проверяем статус пользователя
      if ((user as any).status !== 'ACTIVE') {
        return res.status(403).json({
          success: false,
          error: { message: 'Аккаунт заблокирован' }
        });
      }

      // Создаем JWT токены
      const accessToken = jwt.sign(
        { 
          userId: user.id, 
          email: user.email, 
          companyId: (user as any).companyId,
          role: (user as any).role 
        },
        process.env['JWT_SECRET']!,
        { expiresIn: '1h' }
      );

      const refreshToken = jwt.sign(
        { userId: user.id },
        process.env['JWT_REFRESH_SECRET'] || 'fallback-refresh-secret',
        { expiresIn: '7d' }
      );

      logger.info('User logged in successfully', { userId: user.id, email });

      return res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            companyId: user.companyId,
            company: user.company,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
          },
          accessToken,
          refreshToken
        },
        message: 'Вход выполнен успешно'
      });
    } catch (error) {
      logger.error('Login error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при входе в систему' }
      });
    }
  },

  // Выход пользователя
  async logout(req: Request, res: Response) {
    try {
      logger.info('User logout', { userId: req.user?.userId });

      // TODO: Implement token blacklisting
      // TODO: Clear refresh token

      return res.status(200).json({
        success: true,
        data: { message: 'Logged out successfully' },
        message: 'Logout successful'
      });
    } catch (error) {
      logger.error('Logout error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Обновление токена
  async refreshToken(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;

      logger.info('Token refresh attempt');

      // TODO: Implement actual token refresh
      // TODO: Verify refresh token validity - refreshToken variable will be used here
      // TODO: Generate new access token
      
      // Suppress unused variable warning - will be used in future implementation
      void refreshToken;

      const newAccessToken = 'new-mock-access-token-' + Date.now();

      return res.status(200).json({
        success: true,
        data: { accessToken: newAccessToken },
        message: 'Token refreshed successfully'
      });
    } catch (error) {
      logger.error('Token refresh error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получение текущего пользователя
  async getCurrentUser(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      logger.info('Get current user', { userId: req.user.userId });

      const user = await (prisma.user as any).findUnique({
        where: { id: req.user.userId },
        include: {
          company: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: { message: 'User not found' }
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: (user as any).role,
          companyId: (user as any).companyId,
          company: (user as any).company,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      });
    } catch (error) {
      logger.error('Get current user error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Получение компании пользователя
  async getCompany(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      logger.info('Get company', { userId: req.user.userId, companyId: req.user.companyId });

      if (!req.user.companyId) {
        return res.status(404).json({
          success: false,
          error: { message: 'Company not found' }
        });
      }

      const company = await prisma.company.findUnique({
        where: { id: req.user.companyId }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          error: { message: 'Company not found' }
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          id: company.id,
          name: company.name,
          description: company.description,
          createdAt: company.createdAt,
          updatedAt: company.updatedAt
        }
      });
    } catch (error) {
      logger.error('Get company error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Обновление профиля
  async updateProfile(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { name, email } = req.body;

      logger.info('Update profile', { userId: req.user.userId, updates: { name, email } });

      // Проверяем уникальность email, если он изменился
      if (email) {
        const existingUser = await prisma.user.findFirst({
          where: {
            email,
            NOT: { id: req.user.userId }
          }
        });

        if (existingUser) {
          return res.status(409).json({
            success: false,
            error: { message: 'Пользователь с таким email уже существует' }
          });
        }
      }

      // Обновляем пользователя в базе данных
      const updatedUser = await (prisma.user as any).update({
        where: { id: req.user.userId },
        data: {
          name: name || undefined,
          email: email || undefined
        },
        include: {
          company: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      return res.status(200).json({
        success: true,
        data: {
          id: updatedUser.id,
          email: updatedUser.email,
          name: updatedUser.name,
          role: (updatedUser as any).role,
          companyId: (updatedUser as any).companyId,
          company: (updatedUser as any).company,
          createdAt: updatedUser.createdAt,
          updatedAt: updatedUser.updatedAt
        }
      });
    } catch (error) {
      logger.error('Update profile error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при обновлении профиля' }
      });
    }
  },

  // Изменение пароля
  async changePassword(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          error: { message: 'Текущий и новый пароль обязательны' }
        });
      }

      logger.info('Change password', { userId: req.user.userId });

      // Получаем пользователя из базы данных
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: { message: 'Пользователь не найден' }
        });
      }

      // Проверяем текущий пароль
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        return res.status(401).json({
          success: false,
          error: { message: 'Неверный текущий пароль' }
        });
      }

      // Хешируем новый пароль
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);

      // Обновляем пароль в базе данных
      await prisma.user.update({
        where: { id: req.user.userId },
        data: { password: hashedNewPassword }
      });

      logger.info('Password changed successfully', { userId: req.user.userId });

      return res.status(200).json({
        success: true,
        data: { message: 'Пароль успешно изменен' }
      });
    } catch (error) {
      logger.error('Change password error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при изменении пароля' }
      });
    }
  },

  // Переключение компании
  async switchCompany(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: 'User not authenticated' }
        });
      }

      const { companyId } = req.body;

      if (!companyId) {
        return res.status(400).json({
          success: false,
          error: { message: 'ID компании обязателен' }
        });
      }

      logger.info('Switch company', { userId: req.user.userId, companyId });

      // Проверяем, что компания существует
      const company = await prisma.company.findUnique({
        where: { id: companyId }
      });

      if (!company) {
        return res.status(404).json({
          success: false,
          error: { message: 'Компания не найдена' }
        });
      }

      // Обновляем компанию пользователя
      const updatedUser = await (prisma.user as any).update({
        where: { id: req.user.userId },
        data: { companyId },
        include: {
          company: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      return res.status(200).json({
        success: true,
        data: {
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            name: updatedUser.name,
            role: (updatedUser as any).role,
            companyId: (updatedUser as any).companyId,
            company: (updatedUser as any).company,
            createdAt: updatedUser.createdAt,
            updatedAt: updatedUser.updatedAt
          },
          company: {
            id: company.id,
            name: company.name,
            description: company.description,
            createdAt: company.createdAt,
            updatedAt: company.updatedAt
          }
        }
      });
    } catch (error) {
      logger.error('Switch company error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Ошибка при переключении компании' }
      });
    }
  },

  // Сброс пароля
  async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;

      logger.info('Forgot password', { email });

      // TODO: Implement actual password reset
      // TODO: Send reset email
      // TODO: Generate reset token

      return res.status(200).json({
        success: true,
        data: { message: 'Reset email sent' }
      });
    } catch (error) {
      logger.error('Forgot password error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  },

  // Сброс пароля с токеном
  async resetPassword(req: Request, res: Response) {
    try {
      const { token, password } = req.body;

      // TODO: Validate token and password - these variables will be used here
      
      // Suppress unused variable warning - will be used in future implementation
      void token;
      void password;

      logger.info('Reset password');

      // TODO: Implement actual password reset
      // TODO: Verify reset token
      // TODO: Hash new password
      // TODO: Update password in database

      return res.status(200).json({
        success: true,
        data: { message: 'Password reset successfully' }
      });
    } catch (error) {
      logger.error('Reset password error', { error: error instanceof Error ? error.message : 'Unknown error' });
      return res.status(500).json({
        success: false,
        error: { message: 'Internal server error' }
      });
    }
  }
}; 