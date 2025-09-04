import express from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { validateRequest, sanitizeRequest, validateParams } from '../middleware/zodValidation';
import { warehouseController } from '../controllers/warehouseController';
import { z } from 'zod';

// Схемы валидации для warehouse
const WarehouseSchema = z.object({
  name: z.string().min(1, 'Название склада обязательно'),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  type: z.string().optional(),
  capacity: z.number().positive().optional(),
  description: z.string().optional(),
});

const WarehouseIdSchema = z.object({
  id: z.string().min(1, 'ID склада обязателен'),
});

const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
});

const router = express.Router();

// Аутентификация для всех маршрутов
router.use(authMiddleware.authenticate);

// Получить все склады пользователя
router.get('/', 
  validateRequest(PaginationSchema),
  warehouseController.getWarehouses
);

// Создать новый склад
router.post('/',
  sanitizeRequest(),
  validateRequest(WarehouseSchema),
  warehouseController.createWarehouse
);

// Получить склад по ID
router.get('/:id',
  validateParams(WarehouseIdSchema),
  warehouseController.getWarehouses
);

// Обновить склад
router.put('/:id',
  validateParams(WarehouseIdSchema),
  sanitizeRequest(),
  validateRequest(WarehouseSchema.partial()),
  warehouseController.updateWarehouse
);

// Удалить склад
router.delete('/:id',
  validateParams(WarehouseIdSchema),
  warehouseController.deleteWarehouse
);

// Получить локации склада
router.get('/:id/locations',
  validateParams(WarehouseIdSchema),
  validateRequest(PaginationSchema),
  warehouseController.getWarehouseLocations
);

// Создать локацию в складе
router.post('/:id/locations',
  validateParams(WarehouseIdSchema),
  sanitizeRequest(),
  validateRequest(WarehouseSchema),
  warehouseController.createLocation
);

// Получить статистику склада
router.get('/:id/statistics',
  validateParams(WarehouseIdSchema),
  warehouseController.getWarehouseStats
);

export default router; 