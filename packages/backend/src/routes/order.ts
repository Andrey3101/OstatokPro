import { Router } from 'express';
import { orderController } from '../controllers/orderController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Применяем аутентификацию ко всем маршрутам
router.use(authMiddleware.authenticate);

// Получение списка заказов
router.get('/', orderController.getOrders);

// Получение заказа по ID
router.get('/:id', orderController.getOrderById);

// Создание нового заказа
router.post('/', orderController.createOrder);

// Обновление заказа
router.put('/:id', orderController.updateOrder);

// Удаление заказа
router.delete('/:id', orderController.deleteOrder);

// Массовое удаление заказов
router.delete('/bulk', orderController.bulkDeleteOrders);

export default router; 