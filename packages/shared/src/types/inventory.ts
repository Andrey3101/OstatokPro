import { z } from 'zod';

// Enum для статусов остатков
export enum InventoryStatus {
  IN_STOCK = 'in_stock',
  LOW_STOCK = 'low_stock',
  OUT_OF_STOCK = 'out_of_stock',
  OVERSTOCK = 'overstock'
}

// Схема для остатка
export const InventoryItemSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  productName: z.string(),
  sku: z.string(),
  currentStock: z.number().int().min(0),
  minStock: z.number().int().min(0).default(0),
  maxStock: z.number().int().min(0).optional(),
  reservedStock: z.number().int().min(0).default(0),
  availableStock: z.number().int().min(0),
  unit: z.string().default('шт'),
  location: z.string().optional(),
  warehouseId: z.string().uuid(),
  lastUpdated: z.date(),
  status: z.nativeEnum(InventoryStatus),
  companyId: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для обновления остатка
export const UpdateInventoryItemSchema = z.object({
  currentStock: z.number().int().min(0).optional(),
  minStock: z.number().int().min(0).optional(),
  maxStock: z.number().int().min(0).optional(),
  location: z.string().optional(),
  warehouseId: z.string().uuid().optional()
});

// Схема для резервирования товара
export const ReserveStockSchema = z.object({
  amount: z.number().int().positive('Количество должно быть положительным')
});

// Схемы для фильтрации
export const InventoryItemFiltersSchema = z.object({
  productId: z.string().uuid().optional(),
  warehouseId: z.string().uuid().optional(),
  status: z.nativeEnum(InventoryStatus).optional(),
  location: z.string().optional(),
  minStock: z.coerce.number().int().min(0).optional(),
  maxStock: z.coerce.number().int().min(0).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

// Схема для массового обновления
export const BulkUpdateInventoryItemSchema = z.object({
  updates: z.array(z.object({
    id: z.string().uuid(),
    data: UpdateInventoryItemSchema
  })).min(1, 'Должен быть хотя бы один элемент для обновления')
});

// Типы
export type InventoryItem = z.infer<typeof InventoryItemSchema>;
export type UpdateInventoryRequest = z.infer<typeof UpdateInventoryItemSchema>;
export type ReserveStockRequest = z.infer<typeof ReserveStockSchema>;
export type InventoryItemFilters = z.infer<typeof InventoryItemFiltersSchema>;
export type BulkUpdateInventoryItemRequest = z.infer<typeof BulkUpdateInventoryItemSchema>; 