import { Router } from 'express';
import { inventoryController as c } from '../controllers/inventoryController';
import { authMiddleware } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
const editor = authMiddleware.requireRole(['ADMIN', 'MANAGER', 'EMPLOYEE']);
router.use(authMiddleware.authenticate);

router.get('/', asyncHandler(c.list));
router.get('/stats/overview', asyncHandler(c.stats));
router.get('/alerts/:kind', asyncHandler(c.alerts)); // low-stock | out-of-stock
router.get('/:id', asyncHandler(c.get));
router.get('/:id/movements', asyncHandler(c.movements));
router.put('/:id', editor, asyncHandler(c.update));
router.post('/:id/adjust', editor, asyncHandler(c.adjust));
router.post('/:id/reserve', editor, asyncHandler(c.reserve));
router.post('/:id/unreserve', editor, asyncHandler(c.unreserve));

export default router;
