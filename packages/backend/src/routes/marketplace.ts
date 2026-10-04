import { Router } from 'express';
import { marketplaceController as c } from '../controllers/marketplaceController';
import { authMiddleware } from '../middleware/authMiddleware';
import { marketplaceRateLimit } from '../middleware/rateLimit';
import { asyncHandler } from '../utils/asyncHandler';
import { requireActivePlan } from '../billing/access';

const active = asyncHandler(requireActivePlan);

const router = Router();
const admin = authMiddleware.requireRole(['ADMIN', 'MANAGER']);

router.use(authMiddleware.authenticate);

// статические пути — до /:id
router.get('/', asyncHandler(c.list));
router.get('/stats', asyncHandler(c.stats));
router.post('/', admin, asyncHandler(c.create));
router.post('/sync-all', admin, active, marketplaceRateLimit, asyncHandler(c.syncAll));
router.post('/push-stocks', admin, active, marketplaceRateLimit, asyncHandler(c.pushStocks));

router.get('/:id', asyncHandler(c.get));
router.put('/:id', admin, asyncHandler(c.update));
router.delete('/:id', admin, asyncHandler(c.remove));
router.post('/:id/test', admin, marketplaceRateLimit, asyncHandler(c.test));
router.post('/:id/sync', admin, active, marketplaceRateLimit, asyncHandler(c.sync));

export default router;
