import { Router } from 'express';
import { productController } from '../controllers/productController';
import { authMiddleware } from '../middleware/authMiddleware';
import { apiRateLimit } from '../middleware/rateLimit';

const router = Router();

// Применяем аутентификацию ко всем маршрутам
router.use(authMiddleware.authenticate);

// Получение списка продуктов
router.get('/', apiRateLimit, productController.getAllProducts as any);

// Получение продукта по ID
router.get('/:id', apiRateLimit, productController.getProductById as any);

// Создание нового продукта
router.post('/', apiRateLimit, productController.createProduct as any);

// Обновление продукта
router.put('/:id', apiRateLimit, productController.updateProduct as any);

// Удаление продукта
router.delete('/:id', apiRateLimit, productController.deleteProduct as any);

export default router; 