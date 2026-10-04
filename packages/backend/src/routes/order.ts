import { Router } from 'express';
import { orderController as c } from '../controllers/orderController';
import { authMiddleware } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(authMiddleware.authenticate);

router.get('/', asyncHandler(c.list));
router.get('/:id', asyncHandler(c.get));

export default router;
