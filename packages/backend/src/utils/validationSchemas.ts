import { z } from 'zod';

// Схемы валидации для аутентификации
export const authSchemas = {
  register: z.object({
    email: z.string().email('Некорректный email адрес').min(1, 'Email обязателен'),
    password: z.string()
      .min(8, 'Пароль должен содержать минимум 8 символов')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Пароль должен содержать заглавную букву, строчную букву и цифру'),
    name: z.string().min(1, 'Имя обязательно').max(100, 'Имя слишком длинное'),
    companyName: z.string().min(1, 'Название компании обязательно').max(200, 'Название компании слишком длинное').optional()
  }),

  login: z.object({
    email: z.string().email('Некорректный email адрес'),
    password: z.string().min(1, 'Пароль обязателен')
  }),

  changePassword: z.object({
    currentPassword: z.string().min(1, 'Текущий пароль обязателен'),
    newPassword: z.string()
      .min(8, 'Пароль должен содержать минимум 8 символов')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Пароль должен содержать заглавную букву, строчную букву и цифру')
  })
};

// Схемы валидации для товаров
export const productSchemas = {
  create: z.object({
    sku: z.string()
      .min(1, 'SKU обязателен')
      .max(100, 'SKU слишком длинный')
      .regex(/^[A-Za-z0-9_-]+$/, 'SKU может содержать только буквы, цифры, дефисы и подчеркивания'),
    name: z.string()
      .min(1, 'Название товара обязательно')
      .max(255, 'Название товара слишком длинное'),
    barcode: z.string()
      .regex(/^[0-9]{8,13}$/, 'Штрих-код должен содержать 8-13 цифр'),
    description: z.string().max(1000, 'Описание слишком длинное').optional(),
    costPrice: z.number()
      .positive('Цена должна быть положительной')
      .max(999999.99, 'Цена слишком высокая')
      .optional(),
    sellingPrice: z.number()
      .positive('Цена должна быть положительной')
      .max(999999.99, 'Цена слишком высокая')
      .optional()
  }),

  update: z.object({
    name: z.string()
      .min(1, 'Название товара обязательно')
      .max(255, 'Название товара слишком длинное')
      .optional(),
    description: z.string().max(1000, 'Описание слишком длинное').optional(),
    costPrice: z.number()
      .positive('Цена должна быть положительной')
      .max(999999.99, 'Цена слишком высокая')
      .optional(),
    sellingPrice: z.number()
      .positive('Цена должна быть положительной')
      .max(999999.99, 'Цена слишком высокая')
      .optional()
  })
};

// Схемы валидации для сканирования
export const scanSchemas = {
  createSession: z.object({
    name: z.string().min(1, 'Название сессии обязательно').max(100, 'Название слишком длинное'),
    description: z.string().max(500, 'Описание слишком длинное').optional(),
    warehouseId: z.string().min(1, 'ID склада обязателен').optional(),
    type: z.enum(['INVENTORY', 'RECEIVING', 'SHIPPING', 'RETURN', 'WRITE_OFF'], {
      errorMap: () => ({ message: 'Тип сессии: INVENTORY, RECEIVING, SHIPPING, RETURN или WRITE_OFF' })
    }).optional()
  }),

  addScan: z.object({
    sessionId: z.string().min(1, 'ID сессии обязателен'),
    barcode: z.string()
      .min(1, 'Штрих-код обязателен')
      .max(300, 'Слишком длинный код')
      // EAN/UPC/Code128 и коды маркировки «Честный знак» (DataMatrix, включая разделитель GS)
      .regex(/^[\x1d\x20-\x7e]+$/, 'Некорректный формат штрих-кода'),
    quantity: z.number()
      .int('Количество должно быть целым числом')
      .positive('Количество должно быть положительным')
      .max(10000, 'Количество слишком большое')
      .optional(),
    location: z.string().max(100, 'Локация слишком длинная').optional()
  })
};

// Схемы валидации для маркетплейсов
export const marketplaceSchemas = {
  createIntegration: z.object({
    type: z.enum(['OZON', 'WILDBERRIES', 'YANDEX_MARKET'], {
      errorMap: () => ({ message: 'Тип маркетплейса должен быть OZON, WILDBERRIES или YANDEX_MARKET' })
    }),
    name: z.string().min(1, 'Название интеграции обязательно').max(100, 'Название слишком длинное'),
    apiKey: z.string().min(1, 'API ключ обязателен').max(500, 'API ключ слишком длинный'),
    apiSecret: z.string().min(1, 'API секрет обязателен').max(500, 'API секрет слишком длинный'),
    campaignId: z.string().max(100, 'Campaign ID слишком длинный').optional()
  }),

  testConnection: z.object({
    apiKey: z.string().min(1, 'API ключ обязателен'),
    apiSecret: z.string().min(1, 'API секрет обязателен'),
    campaignId: z.string().optional()
  })
};

// Схемы валидации для инвентаря
export const inventorySchemas = {
  updateStock: z.object({
    productId: z.string().min(1, 'ID товара обязателен'),
    quantity: z.number()
      .int('Количество должно быть целым числом')
      .min(0, 'Количество не может быть отрицательным')
      .max(100000, 'Количество слишком большое'),
    location: z.string().max(100, 'Локация слишком длинная').optional()
  })
};

// Схемы валидации для заказов
export const orderSchemas = {
  create: z.object({
    customerName: z.string().min(1, 'Имя клиента обязательно').max(100, 'Имя слишком длинное'),
    customerEmail: z.string().email('Некорректный email клиента').optional(),
    customerPhone: z.string().max(20, 'Телефон слишком длинный').optional(),
    items: z.array(z.object({
      productId: z.string().min(1, 'ID товара обязателен'),
      quantity: z.number().int().positive('Количество должно быть положительным'),
      price: z.number().positive('Цена должна быть положительной')
    })).min(1, 'Заказ должен содержать хотя бы один товар')
  })
};

// Общие схемы валидации
export const commonSchemas = {
  pagination: z.object({
    page: z.string().regex(/^\d+$/, 'Страница должна быть числом').transform(Number).refine(n => n > 0, 'Страница должна быть больше 0').optional(),
    limit: z.string().regex(/^\d+$/, 'Лимит должен быть числом').transform(Number).refine(n => n > 0 && n <= 100, 'Лимит должен быть от 1 до 100').optional(),
    sortBy: z.string().max(50, 'Поле сортировки слишком длинное').optional(),
    sortOrder: z.enum(['asc', 'desc']).optional()
  }),

  idParam: z.object({
    id: z.string().min(1, 'ID обязателен').max(50, 'ID слишком длинный')
  })
};

// Функция для валидации данных
export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message,
        code: err.code
      }));
      throw new Error(`Validation error: ${JSON.stringify(errorMessages)}`);
    }
    throw error;
  }
}

// Функция для безопасной валидации (возвращает результат вместо исключения)
export function safeValidateData<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean;
  data?: T;
  errors?: z.ZodError['errors'];
} {
  try {
    const result = schema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: error.errors };
    }
    return { success: false, errors: [{ message: 'Unknown validation error', path: [], code: 'custom' }] };
  }
}