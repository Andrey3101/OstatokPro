import { AxiosError } from 'axios';
import { logger } from './logger';
import { AppError, ErrorFactory, MarketplaceErrorCode } from './errorTypes';


// Класс для обработки ошибок маркетплейсов
export class MarketplaceErrorHandler {
  // Обработка ошибок Ozon API
  static handleOzonError(error: AxiosError): AppError {
    const status = error.response?.status;
    const data = error.response?.data as any;

    logger.error('Ozon API error', {
      status,
      data,
      url: error.config?.url,
      method: error.config?.method
    });

    switch (status) {
      case 400:
        return ErrorFactory.marketplaceError(
          'Ozon',
          'API Request',
          MarketplaceErrorCode.INVALID_PRODUCT_DATA,
          data?.message || 'Invalid request data',
          false
        );
      
      case 401:
        return ErrorFactory.marketplaceError(
          'Ozon',
          'Authentication',
          MarketplaceErrorCode.INVALID_CREDENTIALS,
          'Invalid API credentials',
          false
        );
      
      case 403:
        return ErrorFactory.marketplaceError(
          'Ozon',
          'Authorization',
          MarketplaceErrorCode.INVALID_CREDENTIALS,
          'Insufficient permissions',
          false
        );
      
      case 404:
        return ErrorFactory.marketplaceError(
          'Ozon',
          'Product',
          MarketplaceErrorCode.PRODUCT_NOT_FOUND,
          'Product not found',
          false
        );
      
      case 429:
        return ErrorFactory.marketplaceError(
          'Ozon',
          'Rate Limit',
          MarketplaceErrorCode.API_LIMIT_EXCEEDED,
          'API rate limit exceeded',
          true,
          60 // Retry after 1 minute
        );
      
      case 500:
      case 502:
      case 503:
      case 504:
        return ErrorFactory.marketplaceError(
          'Ozon',
          'Server',
          MarketplaceErrorCode.UNKNOWN_ERROR,
          'Ozon server error',
          true,
          30 // Retry after 30 seconds
        );
      
      default:
        return ErrorFactory.marketplaceError(
          'Ozon',
          'Unknown',
          MarketplaceErrorCode.UNKNOWN_ERROR,
          data?.message || 'Unknown Ozon API error',
          true
        );
    }
  }

  // Обработка ошибок Wildberries API
  static handleWildberriesError(error: AxiosError): AppError {
    const status = error.response?.status;
    const data = error.response?.data as any;

    logger.error('Wildberries API error', {
      status,
      data,
      url: error.config?.url,
      method: error.config?.method
    });

    switch (status) {
      case 400:
        return ErrorFactory.marketplaceError(
          'Wildberries',
          'API Request',
          MarketplaceErrorCode.INVALID_PRODUCT_DATA,
          data?.message || 'Invalid request data',
          false
        );
      
      case 401:
        return ErrorFactory.marketplaceError(
          'Wildberries',
          'Authentication',
          MarketplaceErrorCode.INVALID_CREDENTIALS,
          'Invalid API key',
          false
        );
      
      case 403:
        return ErrorFactory.marketplaceError(
          'Wildberries',
          'Authorization',
          MarketplaceErrorCode.INVALID_CREDENTIALS,
          'Insufficient permissions',
          false
        );
      
      case 404:
        return ErrorFactory.marketplaceError(
          'Wildberries',
          'Product',
          MarketplaceErrorCode.PRODUCT_NOT_FOUND,
          'Product not found',
          false
        );
      
      case 429:
        return ErrorFactory.marketplaceError(
          'Wildberries',
          'Rate Limit',
          MarketplaceErrorCode.API_LIMIT_EXCEEDED,
          'API rate limit exceeded',
          true,
          60
        );
      
      case 500:
      case 502:
      case 503:
      case 504:
        return ErrorFactory.marketplaceError(
          'Wildberries',
          'Server',
          MarketplaceErrorCode.UNKNOWN_ERROR,
          'Wildberries server error',
          true,
          30
        );
      
      default:
        return ErrorFactory.marketplaceError(
          'Wildberries',
          'Unknown',
          MarketplaceErrorCode.UNKNOWN_ERROR,
          data?.message || 'Unknown Wildberries API error',
          true
        );
    }
  }

  // Обработка ошибок Yandex.Market API
  static handleYandexMarketError(error: AxiosError): AppError {
    const status = error.response?.status;
    const data = error.response?.data as any;

    logger.error('Yandex.Market API error', {
      status,
      data,
      url: error.config?.url,
      method: error.config?.method
    });

    switch (status) {
      case 400:
        return ErrorFactory.marketplaceError(
          'Yandex.Market',
          'API Request',
          MarketplaceErrorCode.INVALID_PRODUCT_DATA,
          data?.message || 'Invalid request data',
          false
        );
      
      case 401:
        return ErrorFactory.marketplaceError(
          'Yandex.Market',
          'Authentication',
          MarketplaceErrorCode.INVALID_CREDENTIALS,
          'Invalid OAuth credentials',
          false
        );
      
      case 403:
        return ErrorFactory.marketplaceError(
          'Yandex.Market',
          'Authorization',
          MarketplaceErrorCode.INVALID_CREDENTIALS,
          'Insufficient permissions',
          false
        );
      
      case 404:
        return ErrorFactory.marketplaceError(
          'Yandex.Market',
          'Product',
          MarketplaceErrorCode.PRODUCT_NOT_FOUND,
          'Product not found',
          false
        );
      
      case 429:
        return ErrorFactory.marketplaceError(
          'Yandex.Market',
          'Rate Limit',
          MarketplaceErrorCode.API_LIMIT_EXCEEDED,
          'API rate limit exceeded',
          true,
          60
        );
      
      case 500:
      case 502:
      case 503:
      case 504:
        return ErrorFactory.marketplaceError(
          'Yandex.Market',
          'Server',
          MarketplaceErrorCode.UNKNOWN_ERROR,
          'Yandex.Market server error',
          true,
          30
        );
      
      default:
        return ErrorFactory.marketplaceError(
          'Yandex.Market',
          'Unknown',
          MarketplaceErrorCode.UNKNOWN_ERROR,
          data?.message || 'Unknown Yandex.Market API error',
          true
        );
    }
  }

  // Обработка сетевых ошибок
  static handleNetworkError(error: AxiosError, marketplace: string): AppError {
    logger.error(`${marketplace} network error`, {
      code: error.code,
      message: error.message,
      url: error.config?.url,
      method: error.config?.method
    });

    if (error.code === 'ECONNABORTED') {
      return ErrorFactory.marketplaceError(
        marketplace,
        'Network',
        MarketplaceErrorCode.TIMEOUT,
        'Request timeout',
        true,
        30
      );
    }

    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return ErrorFactory.marketplaceError(
        marketplace,
        'Network',
        MarketplaceErrorCode.NETWORK_ERROR,
        'Network connection failed',
        true,
        60
      );
    }

    return ErrorFactory.marketplaceError(
      marketplace,
      'Network',
      MarketplaceErrorCode.NETWORK_ERROR,
      error.message || 'Network error',
      true
    );
  }

  // Универсальная обработка ошибок маркетплейсов
  static handleError(error: any, marketplace: string, operation: string): AppError {
    if (error instanceof AppError) {
      return error;
    }

    if (error.isAxiosError) {
      const axiosError = error as AxiosError;
      
      if (axiosError.response) {
        // Обрабатываем ответы от API
        switch (marketplace) {
          case 'OZON':
            return this.handleOzonError(axiosError);
          case 'WILDBERRIES':
            return this.handleWildberriesError(axiosError);
          case 'YANDEX_MARKET':
            return this.handleYandexMarketError(axiosError);
          default:
            return this.handleGenericApiError(axiosError, marketplace, operation);
        }
      } else {
        // Обрабатываем сетевые ошибки
        return this.handleNetworkError(axiosError, marketplace);
      }
    }

    // Обрабатываем другие типы ошибок
    logger.error(`${marketplace} ${operation} error`, {
      error: error.message,
      stack: error.stack
    });

    return ErrorFactory.marketplaceError(
      marketplace,
      operation,
      MarketplaceErrorCode.UNKNOWN_ERROR,
      error.message || 'Unknown error',
      true
    );
  }

  // Обработка общих API ошибок
  private static handleGenericApiError(error: AxiosError, marketplace: string, operation: string): AppError {
    const status = error.response?.status;
    const data = error.response?.data as any;

    if (status && status >= 400 && status < 500) {
      return ErrorFactory.marketplaceError(
        marketplace,
        operation,
        MarketplaceErrorCode.INVALID_CREDENTIALS,
        data?.message || 'Client error',
        false
      );
    }

    if (status && status >= 500) {
      return ErrorFactory.marketplaceError(
        marketplace,
        operation,
        MarketplaceErrorCode.UNKNOWN_ERROR,
        data?.message || 'Server error',
        true,
        30
      );
    }

    return ErrorFactory.marketplaceError(
      marketplace,
      operation,
      MarketplaceErrorCode.UNKNOWN_ERROR,
      data?.message || 'Unknown API error',
      true
    );
  }

  // Проверка, можно ли повторить запрос
  static shouldRetry(error: AppError, attempt: number, maxAttempts: number): boolean {
    if (attempt >= maxAttempts) {
      return false;
    }

    if (!error.retryable) {
      return false;
    }

    // Экспоненциальная задержка
    const delay = Math.min(1000 * Math.pow(2, attempt), 30000); // Максимум 30 секунд
    const retryAfter = error.retryAfter || delay;

    return retryAfter > 0;
  }

  // Получение времени задержки для повтора
  static getRetryDelay(error: AppError, attempt: number): number {
    if (error.retryAfter) {
      return error.retryAfter * 1000; // Конвертируем в миллисекунды
    }

    // Экспоненциальная задержка
    return Math.min(1000 * Math.pow(2, attempt), 30000);
  }
}
