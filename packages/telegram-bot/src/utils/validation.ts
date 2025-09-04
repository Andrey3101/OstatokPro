import { ValidationResult, ValidationRule, BotError } from '../types';
import { logger } from './logger';

export class ValidationService {
  // Валидация Telegram ID
  static validateTelegramId(telegramId: string): ValidationResult {
    const errors: string[] = [];
    
    if (!telegramId) {
      errors.push('Telegram ID обязателен');
      return { isValid: false, errors };
    }
    
    const telegramIdRegex = /^\d{6,15}$/;
    if (!telegramIdRegex.test(telegramId)) {
      errors.push('Неверный формат Telegram ID');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data: telegramId
    };
  }

  // Валидация email
  static validateEmail(email: string): ValidationResult {
    const errors: string[] = [];
    
    if (!email) {
      errors.push('Email обязателен');
      return { isValid: false, errors };
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      errors.push('Неверный формат email');
    }
    
    if (email.length > 254) {
      errors.push('Email слишком длинный');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data: email.toLowerCase()
    };
  }

  // Валидация текстового сообщения
  static validateTextMessage(text: string, maxLength: number = 4096): ValidationResult {
    const errors: string[] = [];
    
    if (!text) {
      errors.push('Текст сообщения обязателен');
      return { isValid: false, errors };
    }
    
    if (text.length > maxLength) {
      errors.push(`Текст слишком длинный (максимум ${maxLength} символов)`);
    }
    
    // Проверка на XSS
    const xssPattern = /<script|javascript:|on\w+\s*=|data:text\/html/i;
    if (xssPattern.test(text)) {
      errors.push('Обнаружен потенциально опасный контент');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data: text.trim()
    };
  }

  // Валидация callback данных
  static validateCallbackData(data: string): ValidationResult {
    const errors: string[] = [];
    
    if (!data) {
      errors.push('Callback данные обязательны');
      return { isValid: false, errors };
    }
    
    if (data.length > 64) {
      errors.push('Callback данные слишком длинные');
    }
    
    // Проверка на допустимые символы
    const validPattern = /^[a-zA-Z0-9_\-:]+$/;
    if (!validPattern.test(data)) {
      errors.push('Callback данные содержат недопустимые символы');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data
    };
  }

  // Валидация числовых параметров
  static validateNumber(value: any, min?: number, max?: number): ValidationResult {
    const errors: string[] = [];
    
    if (value === undefined || value === null) {
      errors.push('Числовое значение обязательно');
      return { isValid: false, errors };
    }
    
    const num = Number(value);
    if (isNaN(num)) {
      errors.push('Значение должно быть числом');
      return { isValid: false, errors };
    }
    
    if (min !== undefined && num < min) {
      errors.push(`Значение должно быть не меньше ${min}`);
    }
    
    if (max !== undefined && num > max) {
      errors.push(`Значение должно быть не больше ${max}`);
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data: num
    };
  }

  // Валидация объекта по правилам
  static validateObject(data: any, rules: ValidationRule[]): ValidationResult {
    const errors: string[] = [];
    const validatedData: any = {};
    
    for (const rule of rules) {
      const value = data[rule.field];
      
      // Проверка обязательности
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(`Поле "${rule.field}" обязательно`);
        continue;
      }
      
      // Если поле не обязательное и пустое, пропускаем
      if (!rule.required && (value === undefined || value === null || value === '')) {
        continue;
      }
      
      // Валидация по типу
      if (rule.type) {
        const typeValidation = this.validateByType(value, rule.type);
        if (!typeValidation.isValid) {
          errors.push(...typeValidation.errors.map(err => `${rule.field}: ${err}`));
          continue;
        }
        validatedData[rule.field] = typeValidation.data;
      } else {
        validatedData[rule.field] = value;
      }
      
      // Проверка длины для строк
      if (typeof validatedData[rule.field] === 'string') {
        if (rule.minLength && validatedData[rule.field].length < rule.minLength) {
          errors.push(`Поле "${rule.field}" должно содержать минимум ${rule.minLength} символов`);
        }
        
        if (rule.maxLength && validatedData[rule.field].length > rule.maxLength) {
          errors.push(`Поле "${rule.field}" должно содержать максимум ${rule.maxLength} символов`);
        }
      }
      
      // Проверка по паттерну
      if (rule.pattern && typeof validatedData[rule.field] === 'string') {
        if (!rule.pattern.test(validatedData[rule.field])) {
          errors.push(`Поле "${rule.field}" не соответствует требуемому формату`);
        }
      }
      
      // Кастомная валидация
      if (rule.custom && !rule.custom(validatedData[rule.field])) {
        errors.push(`Поле "${rule.field}" не прошло кастомную валидацию`);
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data: validatedData
    };
  }

  // Валидация по типу
  private static validateByType(value: any, type: string): ValidationResult {
    const errors: string[] = [];
    
    switch (type) {
      case 'string':
        if (typeof value !== 'string') {
          errors.push('Значение должно быть строкой');
        }
        break;
        
      case 'number':
        const num = Number(value);
        if (isNaN(num)) {
          errors.push('Значение должно быть числом');
        } else {
          return { isValid: true, errors: [], data: num };
        }
        break;
        
      case 'email':
        return this.validateEmail(value);
        
      case 'telegram_id':
        return this.validateTelegramId(value);
        
      default:
        errors.push(`Неизвестный тип валидации: ${type}`);
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data: value
    };
  }

  // Санитизация текста
  static sanitizeText(text: string): string {
    if (!text) return '';
    
    return text
      .replace(/[<>]/g, '') // Удаляем угловые скобки
      .replace(/javascript:/gi, '') // Удаляем javascript:
      .replace(/on\w+\s*=/gi, '') // Удаляем обработчики событий
      .trim();
  }

  // Валидация команды
  static validateCommand(command: string): ValidationResult {
    const errors: string[] = [];
    
    if (!command) {
      errors.push('Команда обязательна');
      return { isValid: false, errors };
    }
    
    if (!command.startsWith('/')) {
      errors.push('Команда должна начинаться с /');
    }
    
    const commandPattern = /^\/[a-zA-Z0-9_]+$/;
    if (!commandPattern.test(command)) {
      errors.push('Команда содержит недопустимые символы');
    }
    
    if (command.length > 32) {
      errors.push('Команда слишком длинная');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data: command.toLowerCase()
    };
  }

  // Валидация параметров команды
  static validateCommandArgs(args: string[]): ValidationResult {
    const errors: string[] = [];
    
    if (!Array.isArray(args)) {
      errors.push('Аргументы должны быть массивом');
      return { isValid: false, errors };
    }
    
    // Проверяем каждый аргумент
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (typeof arg !== 'string') {
        errors.push(`Аргумент ${i + 1} должен быть строкой`);
        continue;
      }
      
      if (arg.length > 100) {
        errors.push(`Аргумент ${i + 1} слишком длинный`);
      }
      
      // Проверка на XSS
      const xssPattern = /<script|javascript:|on\w+\s*=/i;
      if (xssPattern.test(arg)) {
        errors.push(`Аргумент ${i + 1} содержит потенциально опасный контент`);
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      data: args.map(arg => this.sanitizeText(arg))
    };
  }

  // Создание ошибки валидации
  static createValidationError(message: string, field?: string): BotError {
    const error = new Error(message) as BotError;
    error.code = 'VALIDATION_ERROR';
    error.statusCode = 400;
    error.userMessage = field ? `Ошибка в поле "${field}": ${message}` : message;
    return error;
  }

  // Логирование ошибок валидации
  static logValidationError(validation: ValidationResult, context: string): void {
    if (!validation.isValid) {
      logger.warn('Validation failed', {
        context,
        errors: validation.errors,
        data: validation.data
      });
    }
  }
}

// Экспорт утилитарных функций
export const validateTelegramId = ValidationService.validateTelegramId;
export const validateEmail = ValidationService.validateEmail;
export const validateTextMessage = ValidationService.validateTextMessage;
export const validateCallbackData = ValidationService.validateCallbackData;
export const validateNumber = ValidationService.validateNumber;
export const validateObject = ValidationService.validateObject;
export const sanitizeText = ValidationService.sanitizeText;
export const validateCommand = ValidationService.validateCommand;
export const validateCommandArgs = ValidationService.validateCommandArgs; 