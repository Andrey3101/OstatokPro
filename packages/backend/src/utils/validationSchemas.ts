import { z } from 'zod';

// Базовые схемы
export const IdSchema = z.string().min(1).max(100).regex(/^[a-zA-Z0-9-_]+$/);
export const EmailSchema = z.string().email().toLowerCase().trim();
export const PasswordSchema = z.string()
  .min(8, 'Пароль должен содержать минимум 8 символов')
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Пароль должен содержать минимум одну строчную букву, одну заглавную букву и одну цифру');

// Схемы для аутентификации
export const LoginSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Пароль обязателен')
});

export const RegisterSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  firstName: z.string().min(2, 'Имя должно содержать минимум 2 символа').max(50).trim(),
  lastName: z.string().min(2, 'Фамилия должна содержать минимум 2 символа').max(50).trim()
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Текущий пароль обязателен'),
  newPassword: PasswordSchema
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh токен обязателен')
});

export const ForgotPasswordSchema = z.object({
  email: EmailSchema
});

export const ResetPasswordSchema = z.object({
  token: z.string().min(1, 'Токен обязателен'),
  newPassword: PasswordSchema
});

// Схемы для профиля
export const UpdateProfileSchema = z.object({
  firstName: z.string().min(2).max(50).trim().optional(),
  lastName: z.string().min(2).max(50).trim().optional(),
  email: EmailSchema.optional()
});

// Схемы для компаний
export const SwitchCompanySchema = z.object({
  companyId: IdSchema
});

// Схемы для товаров
export const CreateProductSchema = z.object({
  name: z.string().min(2, 'Название должно содержать минимум 2 символа').max(100).trim(),
  sku: z.string().min(1).max(50).regex(/^[A-Z0-9-_]+$/, 'SKU может содержать только заглавные буквы, цифры, дефисы и подчеркивания'),
  price: z.number().positive('Цена должна быть положительным числом'),
  description: z.string().max(1000).optional(),
  barcode: z.string().min(8).max(20).optional(),
  category: z.string().max(100).optional(),
  brand: z.string().max(100).optional(),
  weight: z.number().positive().optional(),
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive()
  }).optional()
});

export const UpdateProductSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  price: z.number().positive().optional(),
  description: z.string().max(1000).optional(),
  category: z.string().max(100).optional(),
  brand: z.string().max(100).optional()
});

// Схемы для складов
export const CreateWarehouseSchema = z.object({
  name: z.string().min(2, 'Название склада должно содержать минимум 2 символа').max(100).trim(),
  address: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  country: z.string().length(2, 'Код страны должен содержать 2 символа').optional(),
  type: z.enum(['MAIN', 'BRANCH', 'TEMPORARY', 'FULFILLMENT']).optional(),
  capacity: z.number().positive().optional()
});

export const UpdateWarehouseSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  country: z.string().length(2).optional(),
  type: z.enum(['MAIN', 'BRANCH', 'TEMPORARY', 'FULFILLMENT']).optional(),
  capacity: z.number().positive().optional()
});

// Схемы для заказов
export const CreateOrderSchema = z.object({
  orderNumber: z.string().min(1, 'Номер заказа обязателен').max(50).trim(),
  customerId: IdSchema.optional(),
  items: z.array(z.object({
    productId: IdSchema,
    quantity: z.number().positive('Количество должно быть положительным числом'),
    price: z.number().positive('Цена должна быть положительным числом')
  })).min(1, 'Заказ должен содержать минимум один товар'),
  totalAmount: z.number().positive('Общая сумма должна быть положительным числом'),
  shippingCost: z.number().min(0).optional(),
  notes: z.string().max(500).optional()
});

export const UpdateOrderSchema = z.object({
  status: z.enum(['NEW', 'CONFIRMED', 'PROCESSING', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED']).optional(),
  notes: z.string().max(500).optional()
});

// Схемы для клиентов
export const CreateCustomerSchema = z.object({
  firstName: z.string().min(2, 'Имя должно содержать минимум 2 символа').max(50).trim(),
  lastName: z.string().min(2, 'Фамилия должна содержать минимум 2 символа').max(50).trim(),
  email: EmailSchema.optional(),
  phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/, 'Введите корректный номер телефона').optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  country: z.string().length(2).optional()
});

export const UpdateCustomerSchema = z.object({
  firstName: z.string().min(2).max(50).trim().optional(),
  lastName: z.string().min(2).max(50).trim().optional(),
  email: EmailSchema.optional(),
  phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/).optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  country: z.string().length(2).optional()
});

// Схемы для пагинации и фильтрации
export const PaginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(100).default(20),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc')
});

export const SearchSchema = z.object({
  search: z.string().max(200).optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  status: z.string().optional(),
  category: z.string().optional()
});

// Схемы для сканирования
export const CreateScanSessionSchema = z.object({
  type: z.enum(['INVENTORY', 'RECEIVING', 'SHIPPING', 'TRANSFER']),
  warehouseId: IdSchema.optional(),
  notes: z.string().max(500).optional()
});

export const CreateScanOperationSchema = z.object({
  productId: IdSchema,
  operationType: z.enum(['RECEIVE', 'SHIP', 'MOVE', 'INVENTORY', 'ADJUSTMENT']),
  quantity: z.number().int().positive('Количество должно быть положительным целым числом'),
  fromLocationId: IdSchema.optional(),
  toLocationId: IdSchema.optional(),
  notes: z.string().max(500).optional()
});

// Схемы для логистики
export const CreateLogisticsProviderSchema = z.object({
  name: z.string().min(2, 'Название провайдера должно содержать минимум 2 символа').max(100).trim(),
  type: z.enum(['COURIER', 'PICKUP', 'POST', 'EXPRESS', 'FULFILLMENT']),
  apiKey: z.string().max(200).optional(),
  contactPerson: z.string().max(100).optional(),
  phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/).optional(),
  email: EmailSchema.optional(),
  address: z.string().max(200).optional()
});

export const CreateShipmentSchema = z.object({
  orderId: IdSchema,
  providerId: IdSchema.optional(),
  trackingNumber: z.string().max(100).optional(),
  cost: z.number().min(0).optional(),
  weight: z.number().positive().optional(),
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive()
  }).optional(),
  recipientAddress: z.string().max(200).optional(),
  recipientPhone: z.string().regex(/^\+?[\d\s\-\(\)]+$/).optional(),
  recipientName: z.string().max(100).optional()
});

// Схемы для автоматизации
export const CreateAutomationRuleSchema = z.object({
  name: z.string().min(2, 'Название правила должно содержать минимум 2 символа').max(100).trim(),
  type: z.enum(['LOW_STOCK', 'REORDER', 'PROFIT_ALERT', 'SHIPMENT_DEADLINE', 'INVENTORY_CHECK', 'CUSTOM']),
  conditions: z.record(z.any()).refine((val) => typeof val === 'object' && val !== null, 'Условия должны быть объектом'),
  actions: z.record(z.any()).refine((val) => typeof val === 'object' && val !== null, 'Действия должны быть объектом'),
  priority: z.number().int().min(1).max(10).default(5),
  isActive: z.boolean().default(true)
});

// Схемы для аналитики
export const AnalyticsQuerySchema = z.object({
  period: z.enum(['daily', 'weekly', 'monthly', 'quarterly', 'yearly']).default('monthly'),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  groupBy: z.enum(['product', 'category', 'warehouse', 'customer']).optional(),
  filters: z.record(z.any()).optional()
});

// Экспорт всех схем
export const ValidationSchemas = {
  // Аутентификация
  LoginSchema,
  RegisterSchema,
  ChangePasswordSchema,
  RefreshTokenSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  
  // Профиль
  UpdateProfileSchema,
  
  // Компании
  SwitchCompanySchema,
  
  // Товары
  CreateProductSchema,
  UpdateProductSchema,
  
  // Склады
  CreateWarehouseSchema,
  UpdateWarehouseSchema,
  
  // Заказы
  CreateOrderSchema,
  UpdateOrderSchema,
  
  // Клиенты
  CreateCustomerSchema,
  UpdateCustomerSchema,
  
  // Пагинация и поиск
  PaginationSchema,
  SearchSchema,
  
  // Сканирование
  CreateScanSessionSchema,
  CreateScanOperationSchema,
  
  // Логистика
  CreateLogisticsProviderSchema,
  CreateShipmentSchema,
  
  // Автоматизация
  CreateAutomationRuleSchema,
  
  // Аналитика
  AnalyticsQuerySchema
};

// Утилиты для валидации
export const validateSchema = <T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; errors: z.ZodError } => {
  try {
    const validatedData = schema.parse(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: error };
    }
    throw error;
  }
};

export const validateSchemaAsync = async <T>(schema: z.ZodSchema<T>, data: unknown): Promise<{ success: true; data: T } | { success: false; errors: z.ZodError }> => {
  try {
    const validatedData = await schema.parseAsync(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: error };
    }
    throw error;
  }
}; 