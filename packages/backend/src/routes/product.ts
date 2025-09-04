import { Router } from 'express';
import { productController } from '../controllers/productController';
import { authMiddleware } from '../middleware/authMiddleware';
import { generalLimiter } from '../middleware/rateLimit';

const router = Router();

// Применяем аутентификацию ко всем маршрутам
router.use(authMiddleware.authenticate);

// Получение списка продуктов
router.get('/', generalLimiter, productController.getAllProducts as any);

// Получение продукта по ID
router.get('/:id', generalLimiter, productController.getProductById as any);

// Создание нового продукта
router.post('/', generalLimiter, productController.createProduct as any);

// Обновление продукта
router.put('/:id', generalLimiter, productController.updateProduct as any);

// Удаление продукта
router.delete('/:id', generalLimiter, productController.deleteProduct as any);

export default router; 