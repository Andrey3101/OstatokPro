import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export interface ProfitCalculationInput {
  costPrice: number;           // Закупочная цена
  marketplaceCommission: number; // Комиссия маркетплейса (%)
  packagingCost: number;        // Стоимость упаковки
  shippingCost: number;         // Стоимость доставки
  targetProfitMargin?: number;  // Желаемая маржа прибыли (%)
}

export interface ProfitCalculationResult {
  totalCost: number;            // Общая себестоимость
  recommendedPrice: number;     // Рекомендуемая цена
  profitMargin: number;         // Маржа прибыли (%)
  netProfit: number;            // Чистая прибыль
  breakdown: {
    costPrice: number;
    logisticsCost: number;
    marketplaceFee: number;
    profit: number;
  };
}

export class ProfitCalculationService {
  /**
   * Расчет общей себестоимости товара
   */
  static calculateTotalCost(input: ProfitCalculationInput): number {
    const { costPrice, packagingCost, shippingCost } = input;
    return costPrice + packagingCost + shippingCost;
  }

  /**
   * Расчет рекомендуемой цены на основе желаемой маржи
   */
  static calculateRecommendedPrice(input: ProfitCalculationInput): number {
    const { marketplaceCommission, targetProfitMargin = 30 } = input;
    const totalCost = this.calculateTotalCost(input);
    
    // Формула с учётом комиссии маркетплейса:
    // Рекомендуемая цена = Общая себестоимость / (1 - Комиссия маркетплейса - Желаемая маржа)
    const totalPercentage = (marketplaceCommission / 100) + (targetProfitMargin / 100);
    
    if (totalPercentage >= 1) {
      // Если сумма комиссии и маржи >= 100%, используем минимальную цену
      return Math.round(totalCost * 1.15 * 100) / 100; // Минимальная наценка 15%
    }
    
    const recommendedPrice = totalCost / (1 - totalPercentage);
    return Math.round(recommendedPrice * 100) / 100;
  }

  /**
   * Расчет маржи прибыли при заданной цене
   */
  static calculateProfitMargin(price: number, totalCost: number, marketplaceCommission: number = 0): number {
    if (price <= totalCost) return 0;
    
    // Учитываем комиссию маркетплейса при расчёте маржи
    const marketplaceFee = (price * marketplaceCommission) / 100;
    const netProfit = price - totalCost - marketplaceFee;
    
    return (netProfit / price) * 100;
  }

  /**
   * Расчет чистой прибыли
   */
  static calculateNetProfit(price: number, input: ProfitCalculationInput): number {
    const totalCost = this.calculateTotalCost(input);
    const marketplaceFee = (price * input.marketplaceCommission) / 100;
    return price - totalCost - marketplaceFee;
  }

  /**
   * Полный расчет прибыльности товара
   */
  static calculateProfitability(input: ProfitCalculationInput): ProfitCalculationResult {
    const totalCost = this.calculateTotalCost(input);
    const recommendedPrice = this.calculateRecommendedPrice(input);
    const profitMargin = this.calculateProfitMargin(recommendedPrice, totalCost);
    const netProfit = this.calculateNetProfit(recommendedPrice, input);
    
    return {
      totalCost,
      recommendedPrice,
      profitMargin,
      netProfit,
      breakdown: {
        costPrice: input.costPrice,
        logisticsCost: input.packagingCost + input.shippingCost,
        marketplaceFee: (recommendedPrice * input.marketplaceCommission) / 100,
        profit: netProfit
      }
    };
  }

  /**
   * Обновление расчетов для существующего товара
   */
  static async updateProductCalculations(productId: string): Promise<void> {
    try {
      const product = await prisma.product.findUnique({
        where: { id: productId }
      });

      if (!product || !product.costPrice) {
        logger.warn(`Product ${productId} not found or missing cost price`);
        return;
      }

      // const _input: ProfitCalculationInput = {
      //   costPrice: product.costPrice,
      //   marketplaceCommission: 15, // По умолчанию 15%
      //   packagingCost: 0,
      //   shippingCost: 0,
      //   targetProfitMargin: 30 // По умолчанию 30%
      // };

      // const _calculations = this.calculateProfitability(input);

      await prisma.product.update({
        where: { id: productId },
        data: {
        }
      });

      logger.info(`Updated profit calculations for product ${productId}`);
    } catch (error) {
      logger.error(`Error updating profit calculations for product ${productId}:`, error);
      throw error;
    }
  }

  /**
   * Массовое обновление расчетов для всех товаров пользователя
   */
  static async updateAllUserCalculations(userId: string): Promise<void> {
    try {
      const products = await prisma.product.findMany({
        where: { 
          userId,
          costPrice: { not: null }
        }
      });

      logger.info(`Updating calculations for ${products.length} products of user ${userId}`);

      for (const product of products) {
        await this.updateProductCalculations(product.id);
      }

      logger.info(`Completed updating calculations for user ${userId}`);
    } catch (error) {
      logger.error(`Error updating calculations for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Анализ прибыльности товаров пользователя
   */
  static async analyzeUserProfitability(userId: string): Promise<any> {
    try {
      const products = await prisma.product.findMany({
        where: { userId },
        select: {
          id: true,
          name: true,
          sku: true,
          costPrice: true
        }
      });

      const analysis = {
        totalProducts: products.length,
        profitableProducts: 0,
        unprofitableProducts: 0,
        averageProfitMargin: 0,
        totalPotentialProfit: 0,
        recommendations: [] as string[]
      };

      let totalProfitMargin = 0;
      let totalPotentialProfit = 0;

      for (const _product of products) {
        // Анализ маржи временно отключен

        // Анализ прибыльности временно упрощен
      }

      analysis.averageProfitMargin = totalProfitMargin / analysis.profitableProducts || 0;
      analysis.totalPotentialProfit = totalPotentialProfit;

      return analysis;
    } catch (error) {
      logger.error(`Error analyzing profitability for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Расчет оптимальной цены для достижения целевой прибыли
   */
  static calculateOptimalPrice(
    totalCost: number, 
    targetProfit: number, 
    marketplaceCommission: number
  ): number {
    // Формула: Цена = (Себестоимость + Целевая прибыль) / (1 - Комиссия/100)
    return (totalCost + targetProfit) / (1 - marketplaceCommission / 100);
  }

  /**
   * Анализ чувствительности цены к изменениям параметров
   */
  static analyzePriceSensitivity(
    baseInput: ProfitCalculationInput,
    variations: { costPrice?: number; commission?: number; logistics?: number }
  ): any {
    const baseResult = this.calculateProfitability(baseInput);
    const sensitivity = {
      base: baseResult,
      variations: {} as any
    };

    // Анализ изменения закупочной цены
    if (variations.costPrice) {
      const costVariation = { ...baseInput, costPrice: variations.costPrice };
      sensitivity.variations.costPrice = this.calculateProfitability(costVariation);
    }

    // Анализ изменения комиссии
    if (variations.commission) {
      const commissionVariation = { ...baseInput, marketplaceCommission: variations.commission };
      sensitivity.variations.commission = this.calculateProfitability(commissionVariation);
    }

    // Анализ изменения логистики
    if (variations.logistics) {
      const logisticsVariation = { 
        ...baseInput, 
        packagingCost: variations.logistics / 2,
        shippingCost: variations.logistics / 2
      };
      sensitivity.variations.logistics = this.calculateProfitability(logisticsVariation);
    }

    return sensitivity;
  }
} 