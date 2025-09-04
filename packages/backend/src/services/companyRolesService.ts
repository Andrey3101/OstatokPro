import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export interface UserPermission {
  permissionName: string;
  module: string;
  action: string;
}

export interface CompanyRole {
  id: string;
  roleName: string;
  roleDescription: string;
  isSystemRole: boolean;
  isActive: boolean;
  permissions: string[];
}

export interface UserCompanyRole {
  userId: string;
  companyId: string;
  roleId: string;
  roleName: string;
  isPrimaryRole: boolean;
  expiresAt?: Date;
}

export class CompanyRolesService {
  /**
   * Проверить разрешение пользователя в компании
   */
  static async checkUserPermission(
    userId: string,
    companyId: string,
    permissionName: string
  ): Promise<boolean> {
    try {
      // Используем функцию БД для проверки разрешений
      const result = await prisma.$queryRaw<[{ check_user_permission: boolean }]>`
        SELECT check_user_permission(${userId}::UUID, ${companyId}::UUID, ${permissionName})
      `;
      
      return result[0]?.check_user_permission || false;
    } catch (error) {
      logger.error('Error checking user permission:', error);
      return false;
    }
  }

  /**
   * Получить все разрешения пользователя в компании
   */
  static async getUserPermissions(
    userId: string,
    companyId: string
  ): Promise<UserPermission[]> {
    try {
      // Используем функцию БД для получения разрешений
      const result = await prisma.$queryRaw<Array<{
        permission_name: string;
        module: string;
        action: string;
      }>>`
        SELECT * FROM get_user_permissions(${userId}::UUID, ${companyId}::UUID)
      `;
      
      return result.map((row: { permission_name: string; module: string; action: string }) => ({
        permissionName: row.permission_name,
        module: row.module,
        action: row.action
      }));
    } catch (error) {
      logger.error('Error getting user permissions:', error);
      return [];
    }
  }

  /**
   * Получить роли пользователя в компании
   */
  static async getUserCompanyRoles(
    userId: string,
    companyId: string
  ): Promise<UserCompanyRole[]> {
    try {
      const userRoles = await prisma.userCompanyRole.findMany({
        where: {
          userId,
          companyId,
          expiresAt: {
            gte: new Date()
          }
        },
        include: {
          role: true
        }
      });

      return userRoles.map((ur: { userId: string; companyId: string; roleId: string; isPrimaryRole: boolean; expiresAt: Date | null; role: { roleName: string } }) => ({
        userId: ur.userId,
        companyId: ur.companyId,
        roleId: ur.roleId,
        roleName: ur.role.roleName,
        isPrimaryRole: ur.isPrimaryRole,
        expiresAt: ur.expiresAt || undefined
      }));
    } catch (error) {
      logger.error('Error getting user company roles:', error);
      return [];
    }
  }

  /**
   * Получить основную роль пользователя в компании
   */
  static async getUserPrimaryRole(
    userId: string,
    companyId: string
  ): Promise<UserCompanyRole | null> {
    try {
      const primaryRole = await prisma.userCompanyRole.findFirst({
        where: {
          userId,
          companyId,
          isPrimaryRole: true,
          expiresAt: {
            gte: new Date()
          }
        },
        include: {
          role: true
        }
      });

      if (!primaryRole) return null;

      return {
        userId: primaryRole.userId,
        companyId: primaryRole.companyId,
        roleId: primaryRole.roleId,
        roleName: primaryRole.role.roleName,
        isPrimaryRole: primaryRole.isPrimaryRole,
        expiresAt: primaryRole.expiresAt || undefined
      };
    } catch (error) {
      logger.error('Error getting user primary role:', error);
      return null;
    }
  }

  /**
   * Назначить роль пользователю в компании
   */
  static async assignRoleToUser(
    userId: string,
    companyId: string,
    roleId: string,
    assignedBy: string,
    options: {
      isPrimaryRole?: boolean;
      expiresAt?: Date;
    } = {}
  ): Promise<void> {
    try {
      const { isPrimaryRole = false, expiresAt } = options;

      // Если назначается основная роль, снимаем флаг с других ролей
      if (isPrimaryRole) {
        await prisma.userCompanyRole.updateMany({
          where: {
            userId,
            companyId,
            isPrimaryRole: true
          },
          data: {
            isPrimaryRole: false
          }
        });
      }

      // Назначаем роль
      await prisma.userCompanyRole.upsert({
        where: {
          userId_companyId_roleId: {
            userId,
            companyId,
            roleId
          }
        },
        update: {
          isPrimaryRole,
          expiresAt,
          assignedBy
        },
        create: {
          userId,
          companyId,
          roleId,
          isPrimaryRole,
          expiresAt,
          assignedBy
        }
      });

      logger.info(`Role ${roleId} assigned to user ${userId} in company ${companyId}`);
    } catch (error) {
      logger.error('Error assigning role to user:', error);
      throw new Error('Не удалось назначить роль пользователю');
    }
  }

  /**
   * Снять роль с пользователя
   */
  static async removeRoleFromUser(
    userId: string,
    companyId: string,
    roleId: string
  ): Promise<void> {
    try {
      await prisma.userCompanyRole.delete({
        where: {
          userId_companyId_roleId: {
            userId,
            companyId,
            roleId
          }
        }
      });

      logger.info(`Role ${roleId} removed from user ${userId} in company ${companyId}`);
    } catch (error) {
      logger.error('Error removing role from user:', error);
      throw new Error('Не удалось снять роль с пользователя');
    }
  }

  /**
   * Получить все роли компании
   */
  static async getCompanyRoles(companyId: string): Promise<CompanyRole[]> {
    try {
      const roles = await prisma.companyRole.findMany({
        where: {
          companyId,
          isActive: true
        },
        include: {
          permissions: {
            include: {
              permission: true
            }
          }
        }
      });

      return roles.map((role: { id: string; roleName: string; roleDescription: string | null; isSystemRole: boolean; isActive: boolean; permissions: Array<{ granted: boolean; permission: { permissionName: string } }> }) => ({
        id: role.id,
        roleName: role.roleName,
        roleDescription: role.roleDescription,
        isSystemRole: role.isSystemRole,
        isActive: role.isActive,
        permissions: role.permissions
          .filter((rp: { granted: boolean }) => rp.granted)
          .map((rp: { permission: { permissionName: string } }) => rp.permission.permissionName)
      }));
    } catch (error) {
      logger.error('Error getting company roles:', error);
      return [];
    }
  }

  /**
   * Создать новую роль в компании
   */
  static async createCompanyRole(
    companyId: string,
    roleData: {
      roleName: string;
      roleDescription?: string;
      permissions: string[];
    },
    createdBy: string
  ): Promise<string> {
    try {
      // Создаем роль
      const role = await prisma.companyRole.create({
        data: {
          companyId,
          roleName: roleData.roleName,
          roleDescription: roleData.roleDescription,
          isSystemRole: false,
          isActive: true,
          createdBy,
          updatedBy: createdBy
        }
      });

      // Назначаем разрешения
      if (roleData.permissions.length > 0) {
        const permissions = await prisma.permission.findMany({
          where: {
            permissionName: {
              in: roleData.permissions
            }
          }
        });

        const rolePermissions = permissions.map((permission: { id: string }) => ({
          roleId: role.id,
          permissionId: permission.id,
          granted: true,
          grantedBy: createdBy
        }));

        await prisma.rolePermission.createMany({
          data: rolePermissions
        });
      }

      logger.info(`Role ${role.roleName} created in company ${companyId}`);
      return role.id;
    } catch (error) {
      logger.error('Error creating company role:', error);
      throw new Error('Не удалось создать роль');
    }
  }

  /**
   * Обновить роль компании
   */
  static async updateCompanyRole(
    roleId: string,
    updateData: {
      roleName?: string;
      roleDescription?: string;
      isActive?: boolean;
      permissions?: string[];
    },
    updatedBy: string
  ): Promise<void> {
    try {
      // Обновляем основную информацию о роли
      await prisma.companyRole.update({
        where: { id: roleId },
        data: {
          roleName: updateData.roleName,
          roleDescription: updateData.roleDescription,
          isActive: updateData.isActive,
          updatedBy,
          updatedAt: new Date()
        }
      });

      // Обновляем разрешения, если они указаны
      if (updateData.permissions !== undefined) {
        // Удаляем все текущие разрешения
        await prisma.rolePermission.deleteMany({
          where: { roleId }
        });

        // Добавляем новые разрешения
        if (updateData.permissions.length > 0) {
          const permissions = await prisma.permission.findMany({
            where: {
              permissionName: {
                in: updateData.permissions
              }
            }
          });

          const rolePermissions = permissions.map((permission: { id: string }) => ({
            roleId,
            permissionId: permission.id,
            granted: true,
            grantedBy: updatedBy
          }));

          await prisma.rolePermission.createMany({
            data: rolePermissions
          });
        }
      }

      logger.info(`Role ${roleId} updated`);
    } catch (error) {
      logger.error('Error updating company role:', error);
      throw new Error('Не удалось обновить роль');
    }
  }

  /**
   * Удалить роль компании
   */
  static async deleteCompanyRole(roleId: string): Promise<void> {
    try {
      // Проверяем, что роль не используется
      const userCount = await prisma.userCompanyRole.count({
        where: { roleId }
      });

      if (userCount > 0) {
        throw new Error('Роль используется пользователями и не может быть удалена');
      }

      // Удаляем разрешения роли
      await prisma.rolePermission.deleteMany({
        where: { roleId }
      });

      // Удаляем роль
      await prisma.companyRole.delete({
        where: { id: roleId }
      });

      logger.info(`Role ${roleId} deleted`);
    } catch (error) {
      logger.error('Error deleting company role:', error);
      throw new Error('Не удалось удалить роль');
    }
  }

  /**
   * Проверить, может ли пользователь выполнить действие
   */
  static async canUserPerformAction(
    userId: string,
    companyId: string,
    module: string,
    action: string
  ): Promise<boolean> {
    try {
      const permissionName = `${module}.${action}`;
      return await this.checkUserPermission(userId, companyId, permissionName);
    } catch (error) {
      logger.error('Error checking user action permission:', error);
      return false;
    }
  }

  /**
   * Получить пользователей с определенной ролью
   */
  static async getUsersWithRole(
    companyId: string,
    roleName: string
  ): Promise<Array<{
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    assignedAt: Date;
  }>> {
    try {
      const users = await prisma.userCompanyRole.findMany({
        where: {
          companyId,
          role: {
            roleName
          }
        },
        include: {
          user: {
            select: {
              email: true,
              firstName: true,
              lastName: true
            }
          }
        }
      });

      return users.map((ur: { userId: string; assignedAt: Date; user: { email: string; firstName: string; lastName: string } }) => ({
        userId: ur.userId,
        email: ur.user.email,
        firstName: ur.user.firstName,
        lastName: ur.user.lastName,
        assignedAt: ur.assignedAt
      }));
    } catch (error) {
      logger.error('Error getting users with role:', error);
      return [];
    }
  }

  /**
   * Получить статистику ролей в компании
   */
  static async getCompanyRolesStats(companyId: string): Promise<{
    totalRoles: number;
    systemRoles: number;
    customRoles: number;
    totalUsers: number;
    rolesDistribution: Array<{
      roleName: string;
      userCount: number;
    }>;
  }> {
    try {
      const [roles, users, distribution] = await Promise.all([
        prisma.companyRole.count({
          where: { companyId }
        }),
        prisma.companyRole.count({
          where: { companyId, isSystemRole: true }
        }),
        prisma.companyRole.count({
          where: { companyId, isSystemRole: false }
        }),
        prisma.userCompanyRole.count({
          where: { companyId }
        }),
        prisma.companyRole.findMany({
          where: { companyId },
          include: {
            _count: {
              select: {
                users: true
              }
            }
          }
        })
      ]);

      return {
        totalRoles: roles,
        systemRoles: users,
        customRoles: distribution,
        totalUsers: users,
        rolesDistribution: distribution.map((role: { roleName: string; _count: { users: number } }) => ({
          roleName: role.roleName,
          userCount: role._count.users
        }))
      };
    } catch (error) {
      logger.error('Error getting company roles stats:', error);
      return {
        totalRoles: 0,
        systemRoles: 0,
        customRoles: 0,
        totalUsers: 0,
        rolesDistribution: []
      };
    }
  }
}

export default CompanyRolesService; 