import { Router } from 'express';
import { customersController } from '../controllers/customersController';
import { authMiddleware } from '../middleware/authMiddleware';
// import { validationMiddleware } from '../middleware/validation';

const router = Router();

// Применяем аутентификацию ко всем маршрутам
router.use(authMiddleware.authenticate);

// Получение списка клиентов
router.get('/', customersController.getCustomers);

// Получение клиента по ID
router.get('/:id', customersController.getCustomerById);

// Создание нового клиента
router.post('/', customersController.createCustomer);

// Обновление клиента
router.put('/:id', customersController.updateCustomer);

// Удаление клиента
router.delete('/:id', customersController.deleteCustomer);

// Получение статистики клиентов
router.get('/stats/overview', customersController.getCustomerStats);

export default router; 