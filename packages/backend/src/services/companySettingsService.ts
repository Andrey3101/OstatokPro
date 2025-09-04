import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export interface CompanySettingValue {
  key: string;
  value: string | number | boolean | object;
  type: 'string' | 'number' | 'boolean' | 'json';
  category: string;
  description?: string;
  isRequired: boolean;
  isEditable: boolean;
}

export interface CompanySettings {
  notifications: {
    email_enabled: boolean;
    telegram_enabled: boolean;
    push_enabled: boolean;
    sms_enabled: boolean;
  };
  sync: {
    auto_sync_interval: number;
    sync_on_change: boolean;
    batch_size: number;
  };
  warehouse: {
    default_warehouse: string;
    auto_location_assignment: boolean;
    barcode_validation: boolean;
  };
  localization: {
    currency_format: string;
    date_format: string;
    time_format: string;
    language: string;
    timezone: string;
  };
  files: {
    max_file_size_mb: number;
    allowed_file_types: string[];
    compression_enabled: boolean;
    storage_provider: string;
  };
  backup: {
    enabled: boolean;
    retention_days: number;
    schedule: string;
    include_files: boolean;
  };
  api: {
    rate_limit: number;
    webhook_enabled: boolean;
    webhook_url: string;
    api_keys_enabled: boolean;
  };
  analytics: {
    enabled: boolean;
    retention_days: number;
    real_time_enabled: boolean;
    export_enabled: boolean;
  };
  audit: {
    enabled: boolean;
    retention_days: number;
    log_level: string;
    sensitive_data_logging: boolean;
  };
}

export class CompanySettingsService {
  /**
   * Получить все настройки компании
   */
  static async getCompanySettings(companyId: string): Promise<CompanySettings> {
    try {
      const settings = await prisma.companySetting.findMany({
        where: { companyId },
        orderBy: [{ category: 'asc' }, { settingKey: 'asc' }]
      });

      // Преобразуем в структурированный объект
      const structuredSettings: CompanySettings = {
        notifications: {
          email_enabled: this.getSettingValue(settings, 'email_notifications_enabled', true, 'boolean'),
          telegram_enabled: this.getSettingValue(settings, 'telegram_notifications_enabled', true, 'boolean'),
          push_enabled: this.getSettingValue(settings, 'push_notifications_enabled', false, 'boolean'),
          sms_enabled: this.getSettingValue(settings, 'sms_notifications_enabled', false, 'boolean')
        },
        sync: {
          auto_sync_interval: this.getSettingValue(settings, 'auto_sync_interval', 60, 'number'),
          sync_on_change: this.getSettingValue(settings, 'sync_on_change', true, 'boolean'),
          batch_size: this.getSettingValue(settings, 'batch_size', 100, 'number')
        },
        warehouse: {
          default_warehouse: this.getSettingValue(settings, 'default_warehouse', '', 'string'),
          auto_location_assignment: this.getSettingValue(settings, 'auto_location_assignment', true, 'boolean'),
          barcode_validation: this.getSettingValue(settings, 'barcode_validation', true, 'boolean')
        },
        localization: {
          currency_format: this.getSettingValue(settings, 'currency_format', 'RUB', 'string'),
          date_format: this.getSettingValue(settings, 'date_format', 'DD.MM.YYYY', 'string'),
          time_format: this.getSettingValue(settings, 'time_format', '24', 'string'),
          language: this.getSettingValue(settings, 'language', 'ru', 'string'),
          timezone: this.getSettingValue(settings, 'timezone', 'Europe/Moscow', 'string')
        },
        files: {
          max_file_size_mb: this.getSettingValue(settings, 'max_file_size_mb', 10, 'number'),
          allowed_file_types: this.getSettingValue(settings, 'allowed_file_types', ['jpg', 'jpeg', 'png', 'pdf'], 'json'),
          compression_enabled: this.getSettingValue(settings, 'compression_enabled', true, 'boolean'),
          storage_provider: this.getSettingValue(settings, 'storage_provider', 'local', 'string')
        },
        backup: {
          enabled: this.getSettingValue(settings, 'backup_enabled', true, 'boolean'),
          retention_days: this.getSettingValue(settings, 'backup_retention_days', 30, 'number'),
          schedule: this.getSettingValue(settings, 'backup_schedule', '0 2 * * *', 'string'),
          include_files: this.getSettingValue(settings, 'backup_include_files', true, 'boolean')
        },
        api: {
          rate_limit: this.getSettingValue(settings, 'api_rate_limit', 1000, 'number'),
          webhook_enabled: this.getSettingValue(settings, 'webhook_enabled', false, 'boolean'),
          webhook_url: this.getSettingValue(settings, 'webhook_url', '', 'string'),
          api_keys_enabled: this.getSettingValue(settings, 'api_keys_enabled', true, 'boolean')
        },
        analytics: {
          enabled: this.getSettingValue(settings, 'analytics_enabled', true, 'boolean'),
          retention_days: this.getSettingValue(settings, 'analytics_retention_days', 365, 'number'),
          real_time_enabled: this.getSettingValue(settings, 'real_time_enabled', false, 'boolean'),
          export_enabled: this.getSettingValue(settings, 'export_enabled', true, 'boolean')
        },
        audit: {
          enabled: this.getSettingValue(settings, 'audit_log_enabled', true, 'boolean'),
          retention_days: this.getSettingValue(settings, 'audit_log_retention_days', 90, 'number'),
          log_level: this.getSettingValue(settings, 'audit_log_level', 'info', 'string'),
          sensitive_data_logging: this.getSettingValue(settings, 'sensitive_data_logging', false, 'boolean')
        }
      };

      return structuredSettings;
    } catch (error) {
      logger.error('Error getting company settings:', error);
      throw new Error('Не удалось получить настройки компании');
    }
  }

  /**
   * Получить конкретную настройку компании
   */
  static async getCompanySetting(
    companyId: string, 
    settingKey: string, 
    defaultValue?: any
  ): Promise<any> {
    try {
      const setting = await prisma.companySetting.findUnique({
        where: {
          companyId_settingKey: {
            companyId,
            settingKey
          }
        }
      });

      if (!setting) {
        return defaultValue;
      }

      return this.parseSettingValue(setting.settingValue, setting.settingType);
    } catch (error) {
      logger.error('Error getting company setting:', error);
      return defaultValue;
    }
  }

  /**
   * Установить настройку компании
   */
  static async setCompanySetting(
    companyId: string,
    settingKey: string,
    settingValue: any,
    options: {
      type?: 'string' | 'number' | 'boolean' | 'json';
      category?: string;
      description?: string;
      isRequired?: boolean;
      isEditable?: boolean;
      userId?: string;
    } = {}
  ): Promise<void> {
    try {
      const {
        type = 'string',
        category = 'general',
        description,
        isRequired = false,
        isEditable = true,
        userId
      } = options;

      // Преобразуем значение в строку для хранения
      const stringValue = this.stringifySettingValue(settingValue, type);

      await prisma.companySetting.upsert({
        where: {
          companyId_settingKey: {
            companyId,
            settingKey
          }
        },
        update: {
          settingValue: stringValue,
          settingType: type,
          category,
          description,
          isRequired,
          isEditable,
          updatedAt: new Date(),
          updatedBy: userId
        },
        create: {
          companyId,
          settingKey,
          settingValue: stringValue,
          settingType: type,
          category,
          description,
          isRequired,
          isEditable,
          createdBy: userId,
          updatedBy: userId
        }
      });

      logger.info(`Setting updated: ${companyId}:${settingKey} = ${stringValue}`);
    } catch (error) {
      logger.error('Error setting company setting:', error);
      throw new Error('Не удалось установить настройку компании');
    }
  }

  /**
   * Установить несколько настроек компании
   */
  static async setCompanySettings(
    companyId: string,
    settings: Record<string, any>,
    category: string = 'general',
    userId?: string
  ): Promise<void> {
    try {
      const promises = Object.entries(settings).map(([key, value]) => {
        const type = this.inferSettingType(value);
        return this.setCompanySetting(companyId, key, value, {
          type,
          category,
          ...(userId && { userId })
        });
      });

      await Promise.all(promises);
      logger.info(`Multiple settings updated for company: ${companyId}`);
    } catch (error) {
      logger.error('Error setting multiple company settings:', error);
      throw new Error('Не удалось установить настройки компании');
    }
  }

  /**
   * Удалить настройку компании
   */
  static async deleteCompanySetting(
    companyId: string,
    settingKey: string
  ): Promise<void> {
    try {
      await prisma.companySetting.delete({
        where: {
          companyId_settingKey: {
            companyId,
            settingKey
          }
        }
      });

      logger.info(`Setting deleted: ${companyId}:${settingKey}`);
    } catch (error) {
      logger.error('Error deleting company setting:', error);
      throw new Error('Не удалось удалить настройку компании');
    }
  }

  /**
   * Получить настройки по категории
   */
  static async getCompanySettingsByCategory(
    companyId: string,
    category: string
  ): Promise<CompanySettingValue[]> {
    try {
      const settings = await prisma.companySetting.findMany({
        where: {
          companyId,
          category
        },
        orderBy: { settingKey: 'asc' }
      });

      return settings.map((setting: any) => ({
        key: setting.settingKey,
        value: this.parseSettingValue(setting.settingValue, setting.settingType),
        type: setting.settingType as any,
        category: setting.category,
        description: setting.description || undefined,
        isRequired: setting.isRequired,
        isEditable: setting.isEditable
      }));
    } catch (error) {
      logger.error('Error getting company settings by category:', error);
      throw new Error('Не удалось получить настройки компании по категории');
    }
  }

  /**
   * Сбросить настройки компании к значениям по умолчанию
   */
  static async resetCompanySettingsToDefault(companyId: string, userId?: string): Promise<void> {
    try {
      // Удаляем все текущие настройки
      await prisma.companySetting.deleteMany({
        where: { companyId }
      });

      // Создаем настройки по умолчанию
      const defaultSettings = this.getDefaultSettings();
      await this.setCompanySettings(companyId, defaultSettings, 'general', userId);

      logger.info(`Company settings reset to default: ${companyId}`);
    } catch (error) {
      logger.error('Error resetting company settings:', error);
      throw new Error('Не удалось сбросить настройки компании');
    }
  }

  /**
   * Копировать настройки от одной компании к другой
   */
  static async copyCompanySettings(
    fromCompanyId: string,
    toCompanyId: string,
    userId?: string
  ): Promise<void> {
    try {
      const sourceSettings = await prisma.companySetting.findMany({
        where: { companyId: fromCompanyId }
      });

      const promises = sourceSettings.map((setting: { settingKey: string; settingValue: string; settingType: string; category: string; description: string | null; isRequired: boolean; isEditable: boolean }) => 
        this.setCompanySetting(
          toCompanyId,
          setting.settingKey,
          this.parseSettingValue(setting.settingValue, setting.settingType),
          {
            type: setting.settingType as any,
            category: setting.category,
            ...(setting.description && { description: setting.description }),
            isRequired: setting.isRequired,
            isEditable: setting.isEditable,
            ...(userId && { userId })
          }
        )
      );

      await Promise.all(promises);
      logger.info(`Company settings copied from ${fromCompanyId} to ${toCompanyId}`);
    } catch (error) {
      logger.error('Error copying company settings:', error);
      throw new Error('Не удалось скопировать настройки компании');
    }
  }

  // =====================================================
  // Вспомогательные методы
  // =====================================================

  /**
   * Получить значение настройки с преобразованием типа
   */
  private static getSettingValue(
    settings: any[],
    key: string,
    defaultValue: any,
    _expectedType: string
  ): any {
    const setting = settings.find(s => s.settingKey === key);
    if (!setting) {
      return defaultValue;
    }

    try {
      return this.parseSettingValue(setting.settingValue, setting.settingType);
    } catch (error) {
      logger.warn(`Invalid setting value for ${key}, using default`);
      return defaultValue;
    }
  }

  /**
   * Преобразовать значение настройки в нужный тип
   */
  private static parseSettingValue(value: string | null, type: string): any {
    if (value === null || value === undefined) {
      return null;
    }

    try {
      switch (type) {
        case 'number':
          return Number(value);
        case 'boolean':
          return value === 'true' || value === '1';
        case 'json':
          return JSON.parse(value);
        case 'string':
        default:
          return value;
      }
    } catch (error) {
      logger.warn(`Failed to parse setting value: ${value} as ${type}`);
      return value;
    }
  }

  /**
   * Преобразовать значение в строку для хранения
   */
  private static stringifySettingValue(value: any, type: string): string {
    if (value === null || value === undefined) {
      return '';
    }

    try {
      switch (type) {
        case 'json':
          return JSON.stringify(value);
        default:
          return String(value);
      }
    } catch (error) {
      logger.warn(`Failed to stringify setting value: ${value}`);
      return String(value);
    }
  }

  /**
   * Определить тип настройки по значению
   */
  private static inferSettingType(value: any): 'string' | 'number' | 'boolean' | 'json' {
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'object') return 'json';
    return 'string';
  }

  /**
   * Получить настройки по умолчанию
   */
  private static getDefaultSettings(): Record<string, any> {
    return {
      // Уведомления
      email_notifications_enabled: true,
      telegram_notifications_enabled: true,
      push_notifications_enabled: false,
      sms_notifications_enabled: false,

      // Синхронизация
      auto_sync_interval: 60,
      sync_on_change: true,
      batch_size: 100,

      // Склад
      default_warehouse: '',
      auto_location_assignment: true,
      barcode_validation: true,

      // Локализация
      currency_format: 'RUB',
      date_format: 'DD.MM.YYYY',
      time_format: '24',
      language: 'ru',
      timezone: 'Europe/Moscow',

      // Файлы
      max_file_size_mb: 10,
      allowed_file_types: ['jpg', 'jpeg', 'png', 'pdf'],
      compression_enabled: true,
      storage_provider: 'local',

      // Резервное копирование
      backup_enabled: true,
      backup_retention_days: 30,
      backup_schedule: '0 2 * * *',
      backup_include_files: true,

      // API
      api_rate_limit: 1000,
      webhook_enabled: false,
      webhook_url: '',
      api_keys_enabled: true,

      // Аналитика
      analytics_enabled: true,
      analytics_retention_days: 365,
      real_time_enabled: false,
      export_enabled: true,

      // Аудит
      audit_log_enabled: true,
      audit_log_retention_days: 90,
      audit_log_level: 'info',
      sensitive_data_logging: false
    };
  }
}

export default CompanySettingsService; 