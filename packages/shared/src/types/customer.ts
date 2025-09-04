import { z } from 'zod';

// Enum для статусов клиентов
export enum CustomerStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  VIP = 'vip'
}

// Схема для клиента
export const CustomerSchema = z.object({
  id: z.string().uuid(),
  firstName: z.string().min(1, 'Имя обязательно'),
  lastName: z.string().min(1, 'Фамилия обязательна'),
  email: z.string().email('Неверный формат email'),
  phone: z.string().min(1, 'Телефон обязателен'),
  company: z.string().optional(),
  totalOrders: z.number().int().min(0).default(0),
  totalSpent: z.number().min(0).default(0),
  lastOrderDate: z.date().optional(),
  status: z.nativeEnum(CustomerStatus).default(CustomerStatus.ACTIVE),
  tags: z.array(z.string()).default([]),
  notes: z.string().optional(),
  companyId: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Схема для создания клиента
export const CreateCustomerSchema = CustomerSchema.omit({
  id: true,
  totalOrders: true,
  totalSpent: true,
  lastOrderDate: true,
  companyId: true,
  createdAt: true,
  updatedAt: true
});

// Схема для обновления клиента
export const UpdateCustomerSchema = CreateCustomerSchema.partial();

// Схемы для фильтрации
export const CustomerFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.nativeEnum(CustomerStatus).optional(),
  company: z.string().optional(),
  tags: z.array(z.string()).optional(),
  minOrders: z.coerce.number().int().min(0).optional(),
  maxOrders: z.coerce.number().int().min(0).optional(),
  minSpent: z.coerce.number().min(0).optional(),
  maxSpent: z.coerce.number().min(0).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

// Типы
export type Customer = z.infer<typeof CustomerSchema>;
export type CreateCustomerRequest = z.infer<typeof CreateCustomerSchema>;
export type UpdateCustomerRequest = z.infer<typeof UpdateCustomerSchema>;
export type CustomerFilters = z.infer<typeof CustomerFiltersSchema>; 