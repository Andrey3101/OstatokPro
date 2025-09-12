// Типы ошибок системы
export enum ErrorType {
  VALIDATION = 'VALIDATION_ERROR',
  AUTHENTICATION = 'AUTHENTICATION_ERROR',
  AUTHORIZATION = 'AUTHORIZATION_ERROR',
  NOT_FOUND = 'NOT_FOUND_ERROR',
  CONFLICT = 'CONFLICT_ERROR',
  RATE_LIMIT = 'RATE_LIMIT_ERROR',
  MARKETPLACE = 'MARKETPLACE_ERROR',
  DATABASE = 'DATABASE_ERROR',
  EXTERNAL_API = 'EXTERNAL_API_ERROR',
  INTERNAL = 'INTERNAL_ERROR'
}

// Коды ошибок маркетплейсов
export enum MarketplaceErrorCode {
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  API_LIMIT_EXCEEDED = 'API_LIMIT_EXCEEDED',
  PRODUCT_NOT_FOUND = 'PRODUCT_NOT_FOUND',
  INVALID_PRODUCT_DATA = 'INVALID_PRODUCT_DATA',
  STOCK_UPDATE_FAILED = 'STOCK_UPDATE_FAILED',
  ORDER_NOT_FOUND = 'ORDER_NOT_FOUND',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

// Интерфейс для детализированных ошибок
export interface DetailedError {
  type: ErrorType;
  code: string;
  message: string;
  details?: any;
  field?: string;
  retryable?: boolean;
  retryAfter?: number;
  timestamp: Date;
  requestId?: string;
}

// Класс для кастомных ошибок
export class AppError extends Error {
  public readonly type: ErrorType;
  public readonly code: string;
  public readonly details?: any;
  public readonly field?: string;
  public readonly retryable: boolean;
  public readonly retryAfter?: number;
  public readonly timestamp: Date;
  public readonly requestId?: string;

  constructor(
    type: ErrorType,
    code: string,
    message: string,
    options: {
      details?: any;
      field?: string;
      retryable?: boolean;
      retryAfter?: number;
      requestId?: string;
    } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.code = code;
    this.details = options.details;
    this.field = options.field;
    this.retryable = options.retryable || false;
    this.retryAfter = options.retryAfter;
    this.timestamp = new Date();
    this.requestId = options.requestId;
  }

  toJSON(): DetailedError {
    return {
      type: this.type,
      code: this.code,
      message: this.message,
      details: this.details,
      field: this.field,
      retryable: this.retryable,
      retryAfter: this.retryAfter,
      timestamp: this.timestamp,
      requestId: this.requestId
    };
  }
}

// Фабрика ошибок
export class ErrorFactory {
  static validationError(message: string, field?: string, details?: any): AppError {
    return new AppError(
      ErrorType.VALIDATION,
      'VALIDATION_ERROR',
      message,
      { field, details }
    );
  }

  static authenticationError(message: string = 'Authentication failed'): AppError {
    return new AppError(
      ErrorType.AUTHENTICATION,
      'AUTHENTICATION_ERROR',
      message
    );
  }

  static authorizationError(message: string = 'Insufficient permissions'): AppError {
    return new AppError(
      ErrorType.AUTHORIZATION,
      'AUTHORIZATION_ERROR',
      message
    );
  }

  static notFoundError(resource: string, id?: string): AppError {
    const message = id ? `${resource} with ID ${id} not found` : `${resource} not found`;
    return new AppError(
      ErrorType.NOT_FOUND,
      'NOT_FOUND_ERROR',
      message,
      { details: { resource, id } }
    );
  }

  static conflictError(message: string, details?: any): AppError {
    return new AppError(
      ErrorType.CONFLICT,
      'CONFLICT_ERROR',
      message,
      { details }
    );
  }

  static rateLimitError(retryAfter: number): AppError {
    return new AppError(
      ErrorType.RATE_LIMIT,
      'RATE_LIMIT_ERROR',
      'Too many requests, please try again later',
      { retryable: true, retryAfter }
    );
  }

  static marketplaceError(
    marketplace: string,
    operation: string,
    code: MarketplaceErrorCode,
    message: string,
    retryable: boolean = false,
    retryAfter?: number
  ): AppError {
    return new AppError(
      ErrorType.MARKETPLACE,
      code,
      `${marketplace} ${operation} error: ${message}`,
      {
        details: { marketplace, operation },
        retryable,
        retryAfter
      }
    );
  }

  static databaseError(operation: string, originalError: any): AppError {
    return new AppError(
      ErrorType.DATABASE,
      'DATABASE_ERROR',
      `Database error during ${operation}`,
      { details: { operation, originalError: originalError.message } }
    );
  }

  static externalApiError(service: string, operation: string, originalError: any): AppError {
    return new AppError(
      ErrorType.EXTERNAL_API,
      'EXTERNAL_API_ERROR',
      `${service} API error during ${operation}`,
      {
        details: { service, operation, originalError: originalError.message },
        retryable: true
      }
    );
  }

  static internalError(message: string, details?: any): AppError {
    return new AppError(
      ErrorType.INTERNAL,
      'INTERNAL_ERROR',
      message,
      { details }
    );
  }
}

