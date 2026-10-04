import { Router } from 'express';
import { prisma } from '../database/connection';
import { authMiddleware } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';
import { createMarketplaceClient } from '../integrations';

/**
 * Склады продавца в кабинетах маркетплейсов (FBS/DBS). Для каждой интеграции выбирается
 * склад, на который выгружается единый остаток (MarketplaceIntegration.warehouseId).
 */
const router = Router();
router.use(authMiddleware.authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const integrations = await prisma.marketplaceIntegration.findMany({ where: { userId: req.user!.userId, status: { not: 'INACTIVE' } } });
    const result = await Promise.all(
      integrations.map(async (i) => {
        try {
          const warehouses = await createMarketplaceClient(i).listWarehouses();
          return {
            integrationId: i.id,
            integrationName: i.name,
            marketplace: i.type,
            selectedWarehouseId: i.type === 'YANDEX_MARKET' ? i.campaignId : i.warehouseId,
            warehouses,
          };
        } catch (error) {
          return { integrationId: i.id, integrationName: i.name, marketplace: i.type, selectedWarehouseId: i.warehouseId, warehouses: [], error: (error as Error).message };
        }
      }),
    );
    res.json({ success: true, data: result });
  }),
);

export default router;
