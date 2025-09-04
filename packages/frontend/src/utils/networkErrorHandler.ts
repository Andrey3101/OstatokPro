import { errorHandler, ErrorType, AppError } from './errorHandler';

// Типы сетевых ошибок
export enum NetworkErrorType {
  TIMEOUT = 'TIMEOUT',
  CONNECTION_REFUSED = 'CONNECTION_REFUSED',
  DNS_ERROR = 'DNS_ERROR',
  SSL_ERROR = 'SSL_ERROR',
  CORS_ERROR = 'CORS_ERROR',
  RATE_LIMIT = 'RATE_LIMIT',
  SERVER_ERROR = 'SERVER_ERROR',
  UNKNOWN = 'UNKNOWN'
}

// Интерфейс для сетевой ошибки
export interface NetworkError extends AppError {
  networkType: NetworkErrorType;
  retryable: boolean;
  retryAfter?: number; // в секундах
  endpoint?: string;
  method?: string;
}

// Класс для обработки сетевых ошибок
export class NetworkErrorHandler {
  private static instance: NetworkErrorHandler;
  private retryQueue: Map<string, { count: number; lastRetry: number; maxRetries: number }> = new Map();
  private maxRetries = 3;
  private retryDelay = 1000; // 1 секунда

  private constructor() {
    this.setupNetworkMonitoring();
  }

  public static getInstance(): NetworkErrorHandler {
    if (!NetworkErrorHandler.instance) {
      NetworkErrorHandler.instance = new NetworkErrorHandler();
    }
    return NetworkErrorHandler.instance;
  }

  // Обработка сетевых ошибок
  public handleNetworkError(error: any, context?: string): NetworkError {
    const networkError: NetworkError = {
      type: ErrorType.NETWORK,
      message: 'Ошибка сети',
      networkType: NetworkErrorType.UNKNOWN,
      retryable: false,
      timestamp: Date.now(),
      details: error
    };

    // Определяем тип сетевой ошибки
    if (error.code) {
      switch (error.code) {
        case 'ECONNABORTED':
        case 'ETIMEDOUT':
          networkError.networkType = NetworkErrorType.TIMEOUT;
          networkError.message = 'Превышено время ожидания ответа от сервера';
          networkError.retryable = true;
          break;

        case 'ECONNREFUSED':
          networkError.networkType = NetworkErrorType.CONNECTION_REFUSED;
          networkError.message = 'Соединение с сервером отклонено';
          networkError.retryable = true;
          break;

        case 'ENOTFOUND':
        case 'ENODATA':
          networkError.networkType = NetworkErrorType.DNS_ERROR;
          networkError.message = 'Не удалось найти сервер';
          networkError.retryable = false;
          break;

        case 'UNABLE_TO_VERIFY_LEAF_SIGNATURE':
        case 'CERT_HAS_EXPIRED':
          networkError.networkType = NetworkErrorType.SSL_ERROR;
          networkError.message = 'Ошибка SSL сертификата';
          networkError.retryable = false;
          break;

        default:
          networkError.networkType = NetworkErrorType.UNKNOWN;
          networkError.message = `Неизвестная ошибка сети: ${error.code}`;
          networkError.retryable = false;
      }
    } else if (error.response) {
      // HTTP ошибки
      const { status, data } = error.response;
      
      if (status === 429) {
        networkError.networkType = NetworkErrorType.RATE_LIMIT;
        networkError.message = 'Слишком много запросов. Попробуйте позже.';
        networkError.retryable = true;
        networkError.retryAfter = this.extractRetryAfter(error.response.headers);
      } else if (status >= 500) {
        networkError.networkType = NetworkErrorType.SERVER_ERROR;
        networkError.message = 'Ошибка сервера. Попробуйте позже.';
        networkError.retryable = true;
      } else {
        networkError.type = ErrorType.CLIENT;
        networkError.message = data?.error?.message || `HTTP ${status}`;
        networkError.retryable = false;
      }

      networkError.details = {
        status,
        data,
        url: error.config?.url,
        method: error.config?.method
      };
    } else if (error.request) {
      // Ошибка сети без ответа
      networkError.message = 'Нет ответа от сервера. Проверьте подключение к интернету.';
      networkError.retryable = true;
      networkError.details = {
        request: error.request,
        url: error.config?.url
      };
    }

    // Добавляем контекст
    if (context) {
      networkError.details = { ...networkError.details, context };
    }

    // Добавляем информацию о запросе
    if (error.config) {
      networkError.endpoint = error.config.url;
      networkError.method = error.config.method;
    }

    this.logNetworkError(networkError);
    return networkError;
  }

  // Извлечение времени ожидания из заголовков
  private extractRetryAfter(headers: any): number | undefined {
    const retryAfter = headers['retry-after'];
    if (retryAfter) {
      const seconds = parseInt(retryAfter, 10);
      return isNaN(seconds) ? undefined : seconds;
    }
    return undefined;
  }

  // Проверка возможности повторной попытки
  public canRetry(endpoint: string): boolean {
    const retryInfo = this.retryQueue.get(endpoint);
    if (!retryInfo) {
      return true;
    }

    const now = Date.now();
    const timeSinceLastRetry = now - retryInfo.lastRetry;
    
    // Проверяем, прошло ли достаточно времени с последней попытки
    if (timeSinceLastRetry < this.retryDelay) {
      return false;
    }

    // Проверяем, не превышено ли максимальное количество попыток
    return retryInfo.count < this.maxRetries;
  }

  // Регистрация попытки повторного запроса
  public registerRetry(endpoint: string): void {
    const retryInfo = this.retryQueue.get(endpoint);
    const now = Date.now();

    if (retryInfo) {
      retryInfo.count++;
      retryInfo.lastRetry = now;
    } else {
      this.retryQueue.set(endpoint, {
        count: 1,
        lastRetry: now,
        maxRetries: this.maxRetries
      });
    }
  }

  // Сброс счетчика попыток для успешного запроса
  public resetRetryCount(endpoint: string): void {
    this.retryQueue.delete(endpoint);
  }

  // Получение задержки перед следующей попыткой
  public getRetryDelay(endpoint: string): number {
    const retryInfo = this.retryQueue.get(endpoint);
    if (!retryInfo) {
      return this.retryDelay;
    }

    const now = Date.now();
    const timeSinceLastRetry = now - retryInfo.lastRetry;
    
    if (timeSinceLastRetry < this.retryDelay) {
      return this.retryDelay - timeSinceLastRetry;
    }

    return 0;
  }

  // Логирование сетевой ошибки
  private logNetworkError(error: NetworkError): void {
    const logData = {
      type: error.networkType,
      message: error.message,
      retryable: error.retryable,
      endpoint: error.endpoint,
      method: error.method,
      timestamp: new Date(error.timestamp).toISOString(),
      details: error.details
    };

    if (error.retryable) {
      console.warn('Retryable network error', logData);
    } else {
      console.error('Non-retryable network error', logData);
    }
  }

  // Настройка мониторинга сети
  private setupNetworkMonitoring(): void {
    // Мониторинг состояния сети
    if ('navigator' in window && 'onLine' in navigator) {
      window.addEventListener('online', () => {
        console.log('Network connection restored');
        this.handleNetworkRestored();
      });

      window.addEventListener('offline', () => {
        console.warn('Network connection lost');
        this.handleNetworkLost();
      });
    }

    // Мониторинг качества соединения
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      if (connection) {
        connection.addEventListener('change', () => {
          this.handleConnectionChange(connection);
        });
      }
    }
  }

  // Обработка восстановления сети
  private handleNetworkRestored(): void {
    // Можно добавить логику для повторной отправки отложенных запросов
    console.log('Network restored, retrying failed requests...');
  }

  // Обработка потери сети
  private handleNetworkLost(): void {
    console.warn('Network lost, requests will be queued');
  }

  // Обработка изменения качества соединения
  private handleConnectionChange(connection: any): void {
    console.log('Connection quality changed:', {
      effectiveType: connection.effectiveType,
      downlink: connection.downlink,
      rtt: connection.rtt
    });
  }

  // Создание пользовательского сообщения об ошибке
  public createUserMessage(error: NetworkError): string {
    switch (error.networkType) {
      case NetworkErrorType.TIMEOUT:
        return 'Сервер не отвечает. Проверьте подключение к интернету и попробуйте снова.';
      
      case NetworkErrorType.CONNECTION_REFUSED:
        return 'Не удается подключиться к серверу. Попробуйте позже.';
      
      case NetworkErrorType.DNS_ERROR:
        return 'Не удается найти сервер. Проверьте подключение к интернету.';
      
      case NetworkErrorType.SSL_ERROR:
        return 'Ошибка безопасности соединения. Обратитесь к администратору.';
      
      case NetworkErrorType.CORS_ERROR:
        return 'Ошибка доступа к ресурсу. Обратитесь к администратору.';
      
      case NetworkErrorType.RATE_LIMIT:
        return `Слишком много запросов. Попробуйте через ${error.retryAfter || 60} секунд.`;
      
      case NetworkErrorType.SERVER_ERROR:
        return 'Ошибка сервера. Попробуйте позже.';
      
      default:
        return 'Проблемы с подключением к серверу. Проверьте интернет-соединение.';
    }
  }

  // Получение статистики сетевых ошибок
  public getNetworkStats(): {
    totalErrors: number;
    retryableErrors: number;
    nonRetryableErrors: number;
    retryQueueSize: number;
  } {
    let totalErrors = 0;
    let retryableErrors = 0;
    let nonRetryableErrors = 0;

    // Здесь можно добавить логику подсчета ошибок из логов

    return {
      totalErrors,
      retryableErrors,
      nonRetryableErrors,
      retryQueueSize: this.retryQueue.size
    };
  }

  // Очистка старых записей о попытках
  public cleanupRetryQueue(): void {
    const now = Date.now();
    const maxAge = 5 * 60 * 1000; // 5 минут

    for (const [endpoint, retryInfo] of this.retryQueue.entries()) {
      if (now - retryInfo.lastRetry > maxAge) {
        this.retryQueue.delete(endpoint);
      }
    }
  }
}

// Экспорт экземпляра
export const networkErrorHandler = NetworkErrorHandler.getInstance();

// Утилиты для работы с сетевыми ошибками
export const isRetryableError = (error: NetworkError): boolean => {
  return error.retryable;
};

export const shouldRetryRequest = (error: NetworkError, endpoint: string): boolean => {
  return error.retryable && networkErrorHandler.canRetry(endpoint);
};

export const getRetryDelay = (endpoint: string): number => {
  return networkErrorHandler.getRetryDelay(endpoint);
}; 