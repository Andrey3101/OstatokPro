import { z } from 'zod';
import { 
  LoginSchema, 
  RegisterSchema, 
  UpdateProfileSchema,
  ChangePasswordSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  ProductSchema,
  OrderSchema,
  CustomerSchema,
  WarehouseSchema,
  AutomationRuleSchema
} from '@ostatokpro/shared';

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
  
  quantity: (quantity: number) => {
    const result = z.number().int().positive('Количество должно быть положительным').safeParse(quantity);
    return result.success ? null : result.error.errors[0].message;
  },
  
  price: (price: number) => {
    const result = z.number().positive('Цена должна быть положительной').safeParse(price);
    return result.success ? null : result.error.errors[0].message;
  },
  
  required: (value: any, fieldName: string) => {
    const result = z.string().min(1, `${fieldName} обязательно`).safeParse(value);
    return result.success ? null : result.error.errors[0].message;
  },
  
  minLength: (value: string, min: number, fieldName: string) => {
    const result = z.string().min(min, `${fieldName} должен содержать минимум ${min} символов`).safeParse(value);
    return result.success ? null : result.error.errors[0].message;
  },
  
  maxLength: (value: string, max: number, fieldName: string) => {
    const result = z.string().max(max, `${fieldName} должен содержать максимум ${max} символов`).safeParse(value);
    return result.success ? null : result.error.errors[0].message;
  }
};

// Специализированные валидаторы для форм
export const formValidators = {
  // Валидация формы входа
  login: (data: { email: string; password: string }) => {
    return validateForm(LoginSchema, data);
  },
  
  // Валидация формы регистрации
  register: (data: { email: string; password: string; firstName: string; lastName: string }) => {
    return validateForm(RegisterSchema, data);
  },
  
  // Валидация формы обновления профиля
  updateProfile: (data: { firstName?: string; lastName?: string; email?: string }) => {
    return validateForm(UpdateProfileSchema, data);
  },
  
  // Валидация формы смены пароля
  changePassword: (data: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    return validateForm(ChangePasswordSchema, data);
  },
  
  // Валидация формы восстановления пароля
  forgotPassword: (data: { email: string }) => {
    return validateForm(ForgotPasswordSchema, data);
  },
  
  // Валидация формы сброса пароля
  resetPassword: (data: { token: string; password: string; confirmPassword: string }) => {
    return validateForm(ResetPasswordSchema, data);
  },
  
  // Валидация формы продукта
  product: (data: any) => {
    return validateForm(ProductSchema, data);
  },
  
  // Валидация формы заказа
  order: (data: any) => {
    return validateForm(OrderSchema, data);
  },
  
  // Валидация формы клиента
  customer: (data: any) => {
    return validateForm(CustomerSchema, data);
  },
  
  // Валидация формы склада
  warehouse: (data: any) => {
    return validateForm(WarehouseSchema, data);
  },
  
  // Валидация формы автоматизации
  automation: (data: any) => {
    return validateForm(AutomationRuleSchema, data);
  }
};

// Утилиты для валидации API ответов
export const apiValidators = {
  // Валидация успешного ответа
  successResponse: <T>(response: any): response is { success: true; data: T } => {
    return response && response.success === true && response.data !== undefined;
  },
  
  // Валидация ошибки
  errorResponse: (response: any): response is { success: false; error: { message: string; code: string } } => {
    return response && response.success === false && response.error;
  },
  
  // Валидация пагинированного ответа
  paginatedResponse: <T>(response: any): response is { 
    success: true; 
    data: T[]; 
    pagination: { page: number; limit: number; total: number; totalPages: number } 
  } => {
    return response && 
           response.success === true && 
           Array.isArray(response.data) && 
           response.pagination && 
           typeof response.pagination.total === 'number';
  }
};

// Экспорт всех схем для прямого использования
export {
  LoginSchema,
  RegisterSchema,
  UpdateProfileSchema,
  ChangePasswordSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  ProductSchema,
  OrderSchema,
  CustomerSchema,
  WarehouseSchema,
  AutomationRuleSchema
}; 