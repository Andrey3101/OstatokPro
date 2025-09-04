import { Router } from 'express';
import { notificationController } from '../controllers/notificationController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Применяем аутентификацию ко всем маршрутам
router.use(authMiddleware.authenticate);

// Получение списка уведомлений
router.get('/', notificationController.getNotifications);

// Получение уведомления по ID
router.get('/:id', notificationController.getNotificationById);

// Создание нового уведомления
router.post('/', notificationController.createNotification);

// Обновление уведомления
router.put('/:id', notificationController.updateNotification);

// Удаление уведомления
router.delete('/:id', notificationController.deleteNotification);

// Отметка уведомления как прочитанного
router.patch('/:id/read', notificationController.markAsRead);

// Получение непрочитанных уведомлений
router.get('/unread/list', notificationController.getUnreadNotifications);

export default router; 