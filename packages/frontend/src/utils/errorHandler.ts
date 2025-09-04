import { logger } from './logger';

// Типы ошибок
export enum ErrorType {
  NETWORK = 'NETWORK',
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  VALIDATION = 'VALIDATION',
  SERVER = 'SERVER',
  CLIENT = 'CLIENT',
  UNKNOWN = 'UNKNOWN'
}

// Интерфейс для ошибки
export interface AppError {
  type: ErrorType;
  message: string;
  code?: string;
  details?: any;
  timestamp: number;
  userId?: string;
  requestId?: string;
}

// Класс для обработки ошибок
export class ErrorHandler {
  private static instance: ErrorHandler;
  private errorQueue: AppError[] = [];
  private maxQueueSize = 100;

  private constructor() {
    // Инициализация обработчика ошибок
    this.setupGlobalErrorHandlers();
  }

  public static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }

  // Обработка ошибок API
  public handleApiError(error: any, context?: string): AppError {
    const appError: AppError = {
      type: ErrorType.UNKNOWN,
      message: 'Неизвестная ошибка',
      timestamp: Date.now(),
      details: error
    };

    if (error.response) {
      // Ошибка от сервера
      const { status, data } = error.response;
      
      appError.type = this.getErrorTypeFromStatus(status);
      appError.message = data?.error?.message || data?.message || `HTTP ${status}`;
      appError.code = data?.error?.code || `HTTP_${status}`;
      appError.details = {
        status,
        data,
        url: error.config?.url,
        method: error.config?.method
      };
    } else if (error.request) {
      // Ошибка сети
      appError.type = ErrorType.NETWORK;
      appError.message = 'Ошибка сети. Проверьте подключение к интернету.';
      appError.code = 'NETWORK_ERROR';
      appError.details = {
        request: error.request,
        url: error.config?.url
      };
    } else {
      // Ошибка клиента
      appError.type = ErrorType.CLIENT;
      appError.message = error.message || 'Ошибка клиента';
      appError.code = 'CLIENT_ERROR';
    }

    // Добавляем контекст
    if (context) {
      appError.details = { ...appError.details, context };
    }

    this.logError(appError);
    this.addToQueue(appError);

    return appError;
  }

  // Обработка ошибок валидации
  public handleValidationError(errors: any, field?: string): AppError {
    const appError: AppError = {
      type: ErrorType.VALIDATION,
      message: field ? `Ошибка валидации поля "${field}"` : 'Ошибка валидации данных',
      code: 'VALIDATION_ERROR',
      timestamp: Date.now(),
      details: errors
    };

    this.logError(appError);
    this.addToQueue(appError);

    return appError;
  }

  // Обработка ошибок аутентификации
  public handleAuthError(error: any): AppError {
    const appError: AppError = {
      type: ErrorType.AUTHENTICATION,
      message: 'Ошибка аутентификации',
      code: 'AUTH_ERROR',
      timestamp: Date.now(),
      details: error
    };

    if (error.response?.status === 401) {
      appError.message = 'Неверные учетные данные';
      appError.code = 'INVALID_CREDENTIALS';
    } else if (error.response?.status === 403) {
      appError.type = ErrorType.AUTHORIZATION;
      appError.message = 'Доступ запрещен';
      appError.code = 'ACCESS_DENIED';
    }

    this.logError(appError);
    this.addToQueue(appError);

    return appError;
  }

  // Получение типа ошибки по HTTP статусу
  private getErrorTypeFromStatus(status: number): ErrorType {
    if (status >= 500) {
      return ErrorType.SERVER;
    } else if (status === 401) {
      return ErrorType.AUTHENTICATION;
    } else if (status === 403) {
      return ErrorType.AUTHORIZATION;
    } else if (status === 422) {
      return ErrorType.VALIDATION;
    } else if (status >= 400) {
      return ErrorType.CLIENT;
    }
    return ErrorType.UNKNOWN;
  }

  // Логирование ошибки
  private logError(error: AppError): void {
    const logData = {
      type: error.type,
      message: error.message,
      code: error.code,
      timestamp: new Date(error.timestamp).toISOString(),
      details: error.details
    };

    switch (error.type) {
      case ErrorType.NETWORK:
        logger.warn('Network error', logData);
        break;
      case ErrorType.AUTHENTICATION:
      case ErrorType.AUTHORIZATION:
        logger.warn('Authentication error', logData);
        break;
      case ErrorType.VALIDATION:
        logger.info('Validation error', logData);
        break;
      case ErrorType.SERVER:
        logger.error('Server error', logData);
        break;
      case ErrorType.CLIENT:
        logger.warn('Client error', logData);
        break;
      default:
        logger.error('Unknown error', logData);
    }
  }

  // Добавление ошибки в очередь
  private addToQueue(error: AppError): void {
    this.errorQueue.push(error);
    
    // Ограничиваем размер очереди
    if (this.errorQueue.length > this.maxQueueSize) {
      this.errorQueue.shift();
    }
  }

  // Получение всех ошибок из очереди
  public getErrors(): AppError[] {
    return [...this.errorQueue];
  }

  // Очистка очереди ошибок
  public clearErrors(): void {
    this.errorQueue = [];
  }

  // Настройка глобальных обработчиков ошибок
  private setupGlobalErrorHandlers(): void {
    // Обработка необработанных ошибок
    window.addEventListener('error', (event) => {
      const error: AppError = {
        type: ErrorType.CLIENT,
        message: event.message || 'Необработанная ошибка',
        code: 'UNHANDLED_ERROR',
        timestamp: Date.now(),
        details: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          error: event.error
        }
      };

      this.logError(error);
      this.addToQueue(error);
    });

    // Обработка необработанных промисов
    window.addEventListener('unhandledrejection', (event) => {
      const error: AppError = {
        type: ErrorType.CLIENT,
        message: 'Необработанная ошибка промиса',
        code: 'UNHANDLED_PROMISE_REJECTION',
        timestamp: Date.now(),
        details: {
          reason: event.reason
        }
      };

      this.logError(error);
      this.addToQueue(error);
    });
  }

  // Отправка ошибок на сервер
  public async sendErrorsToServer(): Promise<void> {
    if (this.errorQueue.length === 0) {
      return;
    }

    try {
      const errors = this.getErrors();
      
      // Отправляем ошибки на сервер для анализа
      await fetch('/api/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ errors })
      });

      // Очищаем очередь после успешной отправки
      this.clearErrors();
    } catch (error) {
      logger.error('Failed to send errors to server', { error });
    }
  }

  // Периодическая отправка ошибок на сервер
  public startErrorReporting(intervalMs: number = 60000): void {
    setInterval(() => {
      this.sendErrorsToServer();
    }, intervalMs);
  }

  // Создание пользовательского сообщения об ошибке
  public createUserMessage(error: AppError): string {
    switch (error.type) {
      case ErrorType.NETWORK:
        return 'Проблемы с подключением к серверу. Проверьте интернет-соединение.';
      case ErrorType.AUTHENTICATION:
        return 'Ошибка входа. Проверьте логин и пароль.';
      case ErrorType.AUTHORIZATION:
        return 'Недостаточно прав для выполнения операции.';
      case ErrorType.VALIDATION:
        return 'Проверьте правильность введенных данных.';
      case ErrorType.SERVER:
        return 'Ошибка сервера. Попробуйте позже.';
      case ErrorType.CLIENT:
        return 'Ошибка приложения. Обновите страницу.';
      default:
        return 'Произошла неизвестная ошибка.';
    }
  }
}

// Экспорт экземпляра
export const errorHandler = ErrorHandler.getInstance();

// Утилиты для работы с ошибками
export const createError = (type: ErrorType, message: string, code?: string, details?: any): AppError => {
  return {
    type,
    message,
    code,
    details,
    timestamp: Date.now()
  };
};

export const isNetworkError = (error: any): boolean => {
  return !error.response && error.request;
};

export const isServerError = (error: any): boolean => {
  return error.response?.status >= 500;
};

export const isClientError = (error: any): boolean => {
  return error.response?.status >= 400 && error.response?.status < 500;
}; 