import { z } from 'zod';

// Enum для типов складов
export enum WarehouseType {
  MAIN = 'main',
  DISTRIBUTION = 'distribution',
  RETAIL = 'retail',
  COLD_STORAGE = 'cold_storage',
  HAZARDOUS = 'hazardous'
}

// Enum для типов локаций
export enum LocationType {
  AISLE = 'aisle',
  SHELF = 'shelf',
  BIN = 'bin',
  PALLET = 'pallet',
  FREEZER = 'freezer',
  REFRIGERATOR = 'refrigerator'
}

// Схема для склада
export const WarehouseSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, 'Название склада обязательно'),
  address: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  type: z.nativeEnum(WarehouseType).default(WarehouseType.MAIN),
  capacity: z.number().positive().optional(),
  isActive: z.boolean().default(true),
  companyId: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для локации
export const LocationSchema = z.object({
  id: z.string().uuid(),
  warehouseId: z.string().uuid(),
  name: z.string().min(1, 'Название локации обязательно'),
  description: z.string().optional(),
  type: z.nativeEnum(LocationType).default(LocationType.BIN),
  capacity: z.number().positive().optional(),
  isActive: z.boolean().default(true),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для создания склада
export const CreateWarehouseSchema = WarehouseSchema.omit({
  id: true,
  companyId: true,
  createdAt: true,
  updatedAt: true
});

// Схема для обновления склада
export const UpdateWarehouseSchema = CreateWarehouseSchema.partial();

// Схема для создания локации
export const CreateLocationSchema = LocationSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

// Схема для обновления локации
export const UpdateLocationSchema = CreateLocationSchema.partial();

// Типы
export type Warehouse = z.infer<typeof WarehouseSchema>;
export type Location = z.infer<typeof LocationSchema>;
export type CreateWarehouseRequest = z.infer<typeof CreateWarehouseSchema>;
export type UpdateWarehouseRequest = z.infer<typeof UpdateWarehouseSchema>;
export type CreateLocationRequest = z.infer<typeof CreateLocationSchema>;
export type UpdateLocationRequest = z.infer<typeof UpdateLocationSchema>;

// Схемы для валидации
export const WarehouseFiltersSchema = z.object({
  search: z.string().optional(),
  type: z.nativeEnum(WarehouseType).optional(),
  isActive: z.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const LocationFiltersSchema = z.object({
  warehouseId: z.string().uuid().optional(),
  type: z.nativeEnum(LocationType).optional(),
  isActive: z.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export type WarehouseFilters = z.infer<typeof WarehouseFiltersSchema>;
export type LocationFilters = z.infer<typeof LocationFiltersSchema>; 