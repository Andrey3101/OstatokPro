import { Router } from 'express';
import { productController as c } from '../controllers/productController';
import { authMiddleware } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
const editor = authMiddleware.requireRole(['ADMIN', 'MANAGER']);
router.use(authMiddleware.authenticate);

router.get('/', asyncHandler(c.list));
router.get('/stats/overview', asyncHandler(c.stats));
router.get('/search', asyncHandler(c.findByBarcode)); // ?barcode=
router.post('/', editor, asyncHandler(c.create));
router.post('/bulk-delete', editor, asyncHandler(c.bulkRemove));
router.get('/:id', asyncHandler(c.get));
router.put('/:id', editor, asyncHandler(c.update));
router.delete('/:id', editor, asyncHandler(c.remove));
router.post('/:id/calculations', editor, asyncHandler(c.recalculate));

export default router;
