import { z } from 'zod';
import { 
  LoginSchema, 
  RegisterSchema, 
  UpdateProfileSchema,
  ChangePasswordSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema
} from '@ostatokpro/shared';

// Схемы валидации для мобильного приложения
export const MobileLoginSchema = LoginSchema.extend({
  companyId: z.string().optional(),
});

export const MobileRegisterSchema = RegisterSchema.extend({
  companyId: z.string().optional(),
});

// Схема для сканирования штрих-кода
export const BarcodeScanSchema = z.object({
  barcode: z.string().min(1, 'Штрих-код обязателен'),
  sessionId: z.string().min(1, 'ID сессии обязателен'),
  location: z.string().optional(),
  quantity: z.number().int().positive().default(1),
});

// Схема для создания сессии сканирования
export const ScanSessionSchema = z.object({
  type: z.enum(['RECEIVING', 'SHIPPING', 'INVENTORY'], {
    errorMap: () => ({ message: 'Тип сессии должен быть RECEIVING, SHIPPING или INVENTORY' })
  }),
  warehouseId: z.string().optional(),
  notes: z.string().optional(),
});

// Схема для обновления остатков
export const InventoryUpdateSchema = z.object({
  productId: z.string().min(1, 'ID продукта обязателен'),
  quantity: z.number().int().min(0, 'Количество должно быть неотрицательным'),
  warehouseId: z.string().min(1, 'ID склада обязателен'),
  reason: z.string().optional(),
});

// Схема для поиска продуктов
export const ProductSearchSchema = z.object({
  query: z.string().min(1, 'Поисковый запрос обязателен'),
  category: z.string().optional(),
  brand: z.string().optional(),
  inStock: z.boolean().optional(),
  limit: z.number().int().positive().max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

// Схема для создания заказа
export const OrderCreateSchema = z.object({
  customerName: z.string().min(1, 'Имя клиента обязательно'),
  customerPhone: z.string().optional(),
  customerEmail: z.string().email().optional(),
  items: z.array(z.object({
    productId: z.string().min(1, 'ID продукта обязателен'),
    quantity: z.number().int().positive('Количество должно быть положительным'),
    price: z.number().positive('Цена должна быть положительной'),
  })).min(1, 'Заказ должен содержать хотя бы один товар'),
  totalAmount: z.number().positive('Общая сумма должна быть положительной'),
  notes: z.string().optional(),
});

// Функция для валидации данных
export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.errors.map(err => err.message).join(', ');
      throw new Error(`Ошибка валидации: ${errorMessages}`);
    }
    throw error;
  }
}

// Функция для безопасной валидации (возвращает результат вместо исключения)
export function safeValidate<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean;
  data?: T;
  errors?: string[];
} {
  try {
    const validatedData = schema.parse(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.errors.map(err => err.message);
      return { success: false, errors };
    }
    return { success: false, errors: ['Неизвестная ошибка валидации'] };
  }
}

// Функция для валидации формы
export function validateForm<T>(schema: z.ZodSchema<T>, formData: Record<string, any>): {
  isValid: boolean;
  errors: Record<string, string>;
  data?: T;
} {
  try {
    const validatedData = schema.parse(formData);
    return { isValid: true, errors: {}, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.errors.forEach(err => {
        const field = err.path.join('.');
        errors[field] = err.message;
      });
      return { isValid: false, errors };
    }
    return { isValid: false, errors: { general: 'Неизвестная ошибка валидации' } };
  }
}

// Утилиты для валидации отдельных полей
export const fieldValidators = {
  email: (email: string) => {
    const result = z.string().email().safeParse(email);
    return result.success ? null : result.error.errors[0].message;
  },
  
  password: (password: string) => {
    const result = z.string().min(8, 'Пароль должен содержать минимум 8 символов').safeParse(password);
    return result.success ? null : result.error.errors[0].message;
  },
  
  phone: (phone: string) => {
    const result = z.string().regex(/^[\+]?[1-9][\d]{0,15}$/, 'Неверный формат телефона').safeParse(phone);
    return result.success ? null : result.error.errors[0].message;
  },
  
  barcode: (barcode: string) => {
    const result = z.string().min(1, 'Штрих-код обязателен').safeParse(barcode);
    return result.success ? null : result.error.errors[0].message;
  },
  
  quantity: (quantity: number) => {
    const result = z.number().int().positive('Количество должно быть положительным').safeParse(quantity);
    return result.success ? null : result.error.errors[0].message;
  },
  
  price: (price: number) => {
    const result = z.number().positive('Цена должна быть положительной').safeParse(price);
    return result.success ? null : result.error.errors[0].message;
  },
};

// Экспорт всех схем
export {
  LoginSchema,
  RegisterSchema,
  UpdateProfileSchema,
  ChangePasswordSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
}; 