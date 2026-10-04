import { Router } from 'express';
import { notificationController as c } from '../controllers/notificationController';
import { authMiddleware } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(authMiddleware.authenticate);

router.get('/', asyncHandler(c.list));
router.get('/unread', asyncHandler(c.list));
router.post('/read-all', asyncHandler(c.markAllRead));
router.patch('/:id/read', asyncHandler(c.markRead));
router.delete('/:id', asyncHandler(c.remove));

export default router;
