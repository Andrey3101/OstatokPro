import { apiClient } from './apiClient';

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  icon: string;
  supportedCurrencies: string[];
  isAvailable: boolean;
}

export interface CreatePaymentRequest {
  planId: string;
  paymentMethod: string;
  cardData?: {
    number: string;
    expMonth: number;
    expYear: number;
    cvv: string;
    holderName: string;
  };
}

export interface PaymentResponse {
  success: boolean;
  data?: {
    paymentId: string;
    paymentUrl?: string;
    amount: number;
    currency: string;
    planId: string;
    planName: string;
    status: string;
  };
  error?: {
    message: string;
  };
}

export interface PaymentStatusResponse {
  success: boolean;
  data?: {
    id: string;
    status: string;
    amount: number;
    currency: string;
    description: string;
    paymentMethod: string;
    createdAt: string;
    paidAt?: string;
    expiresAt?: string;
    paymentUrl?: string;
  };
  error?: {
    message: string;
  };
}

export interface UserPayment {
  id: string;
  status: string;
  amount: number;
  currency: string;
  description: string;
  paymentMethod: string;
  createdAt: string;
  paidAt?: string;
  subscription?: {
    planName: string;
    planId: string;
  };
}

export interface UserPaymentsResponse {
  success: boolean;
  data?: {
    payments: UserPayment[];
    pagination: {
      limit: number;
      offset: number;
      total: number;
    };
  };
  error?: {
    message: string;
  };
}

class PaymentService {
  /**
   * Получить доступные методы оплаты
   */
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    try {
      const response = await apiClient.get<{ success: boolean; data: { methods: PaymentMethod[] } }>('/payments/methods');
      return response.data.data.methods;
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      return [];
    }
  }

  /**
   * Создать платеж за подписку
   */
  async createSubscriptionPayment(request: CreatePaymentRequest): Promise<PaymentResponse> {
    try {
      const response = await apiClient.post<PaymentResponse>('/payments/subscription', request);
      return response.data;
    } catch (error: any) {
      console.error('Error creating subscription payment:', error);
      return {
        success: false,
        error: {
          message: error.response?.data?.error?.message || 'Ошибка при создании платежа'
        }
      };
    }
  }

  /**
   * Получить статус платежа
   */
  async getPaymentStatus(paymentId: string): Promise<PaymentStatusResponse> {
    try {
      const response = await apiClient.get<PaymentStatusResponse>(`/payments/${paymentId}/status`);
      return response.data;
    } catch (error: any) {
      console.error('Error fetching payment status:', error);
      return {
        success: false,
        error: {
          message: error.response?.data?.error?.message || 'Ошибка при получении статуса платежа'
        }
      };
    }
  }

  /**
   * Получить платежи пользователя
   */
  async getUserPayments(limit: number = 10, offset: number = 0): Promise<UserPaymentsResponse> {
    try {
      const response = await apiClient.get<UserPaymentsResponse>(`/payments/user?limit=${limit}&offset=${offset}`);
      return response.data;
    } catch (error: any) {
      console.error('Error fetching user payments:', error);
      return {
        success: false,
        error: {
          message: error.response?.data?.error?.message || 'Ошибка при получении платежей'
        }
      };
    }
  }

  /**
   * Отменить платеж
   */
  async cancelPayment(paymentId: string): Promise<{ success: boolean; error?: { message: string } }> {
    try {
      const response = await apiClient.post<{ success: boolean; error?: { message: string } }>(`/payments/${paymentId}/cancel`);
      return response.data;
    } catch (error: any) {
      console.error('Error cancelling payment:', error);
      return {
        success: false,
        error: {
          message: error.response?.data?.error?.message || 'Ошибка при отмене платежа'
        }
      };
    }
  }

  /**
   * Валидация номера карты (алгоритм Луна)
   */
  validateCardNumber(number: string): boolean {
    const digits = number.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return false;

    let sum = 0;
    let isEven = false;

    for (let i = digits.length - 1; i >= 0; i--) {
      let digit = parseInt(digits[i]);

      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }

      sum += digit;
      isEven = !isEven;
    }

    return sum % 10 === 0;
  }

  /**
   * Определить тип карты по номеру
   */
  detectCardBrand(number: string): string {
    const digits = number.replace(/\D/g, '');
    
    if (digits.startsWith('4')) return 'Visa';
    if (digits.startsWith('5') || digits.startsWith('2')) return 'MasterCard';
    if (digits.startsWith('3')) return 'American Express';
    if (digits.startsWith('6')) return 'Discover';
    if (digits.startsWith('2200') || digits.startsWith('2201') || digits.startsWith('2202') || digits.startsWith('2203') || digits.startsWith('2204')) return 'МИР';
    
    return 'Unknown';
  }

  /**
   * Форматирование номера карты
   */
  formatCardNumber(number: string): string {
    const digits = number.replace(/\D/g, '');
    const groups = digits.match(/.{1,4}/g) || [];
    return groups.join(' ');
  }

  /**
   * Форматирование срока действия карты
   */
  formatExpiryDate(expiry: string): string {
    const digits = expiry.replace(/\D/g, '');
    if (digits.length >= 2) {
      return digits.substring(0, 2) + '/' + digits.substring(2, 4);
    }
    return digits;
  }

  /**
   * Проверка срока действия карты
   */
  validateExpiryDate(month: string, year: string): boolean {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear() % 100;
    const currentMonth = currentDate.getMonth() + 1;

    const expMonth = parseInt(month);
    const expYear = parseInt(year);

    if (expMonth < 1 || expMonth > 12) return false;
    if (expYear < currentYear) return false;
    if (expYear === currentYear && expMonth < currentMonth) return false;

    return true;
  }

  /**
   * Проверка CVV
   */
  validateCVV(cvv: string, cardBrand: string): boolean {
    const length = cardBrand === 'American Express' ? 4 : 3;
    return /^\d{3,4}$/.test(cvv) && cvv.length === length;
  }

  /**
   * Открыть платежную страницу
   */
  openPaymentPage(paymentUrl: string): void {
    if (paymentUrl) {
      window.open(paymentUrl, '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes');
    }
  }

  /**
   * Проверить статус платежа с интервалом
   */
  async pollPaymentStatus(paymentId: string, onStatusChange: (status: string) => void, maxAttempts: number = 30): Promise<void> {
    let attempts = 0;
    
    const poll = async () => {
      if (attempts >= maxAttempts) {
        console.warn('Payment status polling timeout');
        return;
      }

      try {
        const response = await this.getPaymentStatus(paymentId);
        if (response.success && response.data) {
          onStatusChange(response.data.status);
          
          if (response.data.status === 'COMPLETED' || response.data.status === 'FAILED' || response.data.status === 'CANCELLED') {
            return; // Остановить опрос
          }
        }
      } catch (error) {
        console.error('Error polling payment status:', error);
      }

      attempts++;
      setTimeout(poll, 2000); // Проверяем каждые 2 секунды
    };

    poll();
  }
}

export const paymentService = new PaymentService();
