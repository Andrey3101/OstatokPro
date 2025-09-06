// import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

// const prisma = new PrismaClient();

export interface CompanySetting {
  id: string;
  companyId: string;
  settingKey: string;
  settingValue: string;
  settingType: 'string' | 'number' | 'boolean' | 'json';
  description?: string;
  isEncrypted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class CompanySettingsService {
  // Все методы временно отключены из-за отсутствующих моделей в схеме Prisma

  async getCompanySettings(_companyId: string): Promise<CompanySetting[]> {
    logger.info('CompanySettingsService.getCompanySettings (temporarily disabled)');
    return [];
  }

  async getCompanySetting(_companyId: string, _settingKey: string): Promise<CompanySetting | null> {
    logger.info('CompanySettingsService.getCompanySetting (temporarily disabled)');
    return null;
  }

  async setCompanySetting(
    companyId: string,
    settingKey: string,
    settingValue: string,
    settingType: 'string' | 'number' | 'boolean' | 'json' = 'string',
    description?: string,
    isEncrypted: boolean = false
  ): Promise<CompanySetting> {
    logger.info('CompanySettingsService.setCompanySetting (temporarily disabled)');
    return {
      id: 'temp-id',
      companyId,
      settingKey,
      settingValue,
      settingType,
      description,
      isEncrypted,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  async deleteCompanySetting(_companyId: string, _settingKey: string): Promise<void> {
    logger.info('CompanySettingsService.deleteCompanySetting (temporarily disabled)');
  }

  async getCompanySettingsByKeys(_companyId: string, _settingKeys: string[]): Promise<CompanySetting[]> {
    logger.info('CompanySettingsService.getCompanySettingsByKeys (temporarily disabled)');
    return [];
  }

  async deleteAllCompanySettings(_companyId: string): Promise<void> {
    logger.info('CompanySettingsService.deleteAllCompanySettings (temporarily disabled)');
  }

  async copyCompanySettings(_sourceCompanyId: string, _targetCompanyId: string): Promise<void> {
    logger.info('CompanySettingsService.copyCompanySettings (temporarily disabled)');
  }
}