// Функции валидации для проекта OstatokPro

import { z } from 'zod';

/**
 * Валидация email адреса
 */
export function validateEmail(email: string): boolean {
  const emailSchema = z.string().email();
  try {
    emailSchema.parse(email);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация пароля
 */
export function validatePassword(password: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('Пароль должен содержать минимум 8 символов');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Пароль должен содержать хотя бы одну заглавную букву');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Пароль должен содержать хотя бы одну строчную букву');
  }
  
  if (!/\d/.test(password)) {
    errors.push('Пароль должен содержать хотя бы одну цифру');
  }
  
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Пароль должен содержать хотя бы один специальный символ');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Валидация номера телефона
 */
export function validatePhone(phone: string): boolean {
  const phoneSchema = z.string().regex(/^[+]?[1-9][\d]{0,15}$/);
  try {
    const cleaned = phone.replace(/\s/g, '');
    phoneSchema.parse(cleaned);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация SKU (артикула)
 */
export function validateSKU(sku: string): boolean {
  const skuSchema = z.string().min(1).max(100).regex(/^[a-zA-Z0-9\-_]+$/);
  try {
    skuSchema.parse(sku);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация цены
 */
export function validatePrice(price: number): boolean {
  const priceSchema = z.number().positive().max(999999999.99);
  try {
    priceSchema.parse(price);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация количества
 */
export function validateQuantity(quantity: number): boolean {
  const quantitySchema = z.number().int().min(0).max(999999);
  try {
    quantitySchema.parse(quantity);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация URL
 */
export function validateURL(url: string): boolean {
  const urlSchema = z.string().url();
  try {
    urlSchema.parse(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация UUID
 */
export function validateUUID(uuid: string): boolean {
  const uuidSchema = z.string().uuid();
  try {
    uuidSchema.parse(uuid);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация даты
 */
export function validateDate(date: string | Date): boolean {
  const dateSchema = z.date();
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    dateSchema.parse(dateObj);
    return !isNaN(dateObj.getTime());
  } catch {
    return false;
  }
}

/**
 * Валидация диапазона дат
 */
export function validateDateRange(startDate: string | Date, endDate: string | Date): boolean {
  const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
  const end = typeof endDate === 'string' ? new Date(endDate) : endDate;
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return false;
  }
  
  return start <= end;
}

/**
 * Валидация размера файла
 */
export function validateFileSize(size: number, maxSize: number): boolean {
  return size >= 0 && size <= maxSize;
}

/**
 * Валидация формата файла
 */
export function validateFileFormat(filename: string, allowedFormats: string[]): boolean {
  const extension = filename.split('.').pop()?.toLowerCase();
  return extension ? allowedFormats.includes(extension) : false;
}

/**
 * Валидация длины строки
 */
export function validateStringLength(str: string, min: number, max: number): boolean {
  const lengthSchema = z.string().min(min).max(max);
  try {
    lengthSchema.parse(str);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация массива
 */
export function validateArrayLength<T>(arr: T[], minLength: number, maxLength: number): boolean {
  const arraySchema = z.array(z.any()).min(minLength).max(maxLength);
  try {
    arraySchema.parse(arr);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация массива объектов
 */
export function validateArray<T>(arr: unknown, schema: z.ZodSchema<T>): T[] | null {
  try {
    return schema.array().parse(arr);
  } catch {
    return null;
  }
}

/**
 * Валидация объекта
 */
export function validateObjectKeys(obj: any, requiredKeys: string[]): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (!obj || typeof obj !== 'object') {
    errors.push('Значение должно быть объектом');
    return { isValid: false, errors };
  }
  
  for (const key of requiredKeys) {
    if (!(key in obj)) {
      errors.push(`Отсутствует обязательное поле: ${key}`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Валидация объекта с помощью схемы
 */
export function validateObject<T>(obj: unknown, schema: z.ZodSchema<T>): T | null {
  try {
    return schema.parse(obj);
  } catch {
    return null;
  }
}

/**
 * Валидация JSON строки
 */
export function validateJSON(jsonString: string): boolean {
  try {
    JSON.parse(jsonString);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация IP адреса
 */
export function validateIP(ip: string): boolean {
  const ipSchema = z.string().ip();
  try {
    ipSchema.parse(ip);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация порта
 */
export function validatePort(port: number): boolean {
  const portSchema = z.number().int().min(1).max(65535);
  try {
    portSchema.parse(port);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация доменного имени
 */
export function validateDomain(domain: string): boolean {
  const domainSchema = z.string().regex(/^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/);
  try {
    domainSchema.parse(domain);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация кода валюты
 */
export function validateCurrency(currency: string): boolean {
  const currencySchema = z.string().length(3).regex(/^[A-Z]{3}$/);
  try {
    currencySchema.parse(currency);
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация временной зоны
 */
export function validateTimezone(timezone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Валидация языка
 */
export function validateLanguage(language: string): boolean {
  const languageSchema = z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/);
  try {
    languageSchema.parse(language);
    return true;
  } catch {
    return false;
  }
}

/**
 * Комплексная валидация формы
 */
export function validateForm<T extends Record<string, any>>(
  data: T,
  rules: Record<keyof T, {
    required?: boolean;
    type?: 'string' | 'number' | 'boolean' | 'email' | 'url' | 'date';
    min?: number;
    max?: number;
    pattern?: RegExp;
    custom?: (value: any) => boolean;
  }>
): {
  isValid: boolean;
  errors: Record<keyof T, string[]>;
} {
  const errors: Record<keyof T, string[]> = {} as any;
  let isValid = true;
  
  for (const [field, rule] of Object.entries(rules)) {
    const fieldErrors: string[] = [];
    const value = data[field as keyof T];
    
    // Проверка обязательности
    if (rule.required && (value === undefined || value === null || value === '')) {
      fieldErrors.push('Поле обязательно для заполнения');
      isValid = false;
    }
    
    if (value !== undefined && value !== null && value !== '') {
      // Проверка типа
      if (rule.type) {
        switch (rule.type) {
          case 'email':
            if (!validateEmail(String(value))) {
              fieldErrors.push('Неверный формат email');
              isValid = false;
            }
            break;
          case 'url':
            if (!validateURL(String(value))) {
              fieldErrors.push('Неверный формат URL');
              isValid = false;
            }
            break;
          case 'date':
            if (!validateDate(value)) {
              fieldErrors.push('Неверный формат даты');
              isValid = false;
            }
            break;
        }
      }
      
      // Проверка длины/размера
      if (typeof value === 'string' && rule.min !== undefined && value.length < rule.min) {
        fieldErrors.push(`Минимальная длина: ${rule.min} символов`);
        isValid = false;
      }
      
      if (typeof value === 'string' && rule.max !== undefined && value.length > rule.max) {
        fieldErrors.push(`Максимальная длина: ${rule.max} символов`);
        isValid = false;
      }
      
      if (typeof value === 'number' && rule.min !== undefined && value < rule.min) {
        fieldErrors.push(`Минимальное значение: ${rule.min}`);
        isValid = false;
      }
      
      if (typeof value === 'number' && rule.max !== undefined && value > rule.max) {
        fieldErrors.push(`Максимальное значение: ${rule.max}`);
        isValid = false;
      }
      
      // Проверка паттерна
      if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
        fieldErrors.push('Значение не соответствует требуемому формату');
        isValid = false;
      }
      
      // Пользовательская валидация
      if (rule.custom && !rule.custom(value)) {
        fieldErrors.push('Значение не прошло пользовательскую валидацию');
        isValid = false;
      }
    }
    
    if (fieldErrors.length > 0) {
      errors[field as keyof T] = fieldErrors;
    }
  }
  
  return { isValid, errors };
} 