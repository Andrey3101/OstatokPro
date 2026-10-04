import axios from 'axios';
import crypto from 'crypto';
import { config } from '../config';

/**
 * Клиент ЮKassa API v3 (https://yookassa.ru/developers/api).
 * Данные карт на наш сервер не попадают: пользователь оплачивает на странице ЮKassa
 * (confirmation.type = redirect), что снимает требования PCI DSS к OstatokPro.
 */
const http = axios.create({ baseURL: 'https://api.yookassa.ru/v3', timeout: 20_000 });

function auth() {
  if (!config.yookassa.shopId || !config.yookassa.secretKey) {
    throw Object.assign(new Error('Платежи не настроены (YOOKASSA_SHOP_ID / YOOKASSA_SECRET_KEY)'), { statusCode: 503, code: 'PAYMENTS_DISABLED' });
  }
  return { username: config.yookassa.shopId, password: config.yookassa.secretKey };
}

export interface YooPayment {
  id: string;
  status: 'pending' | 'waiting_for_capture' | 'succeeded' | 'canceled';
  paid: boolean;
  amount: { value: string; currency: string };
  confirmation?: { type: string; confirmation_url?: string };
  metadata?: Record<string, string>;
  payment_method?: { type?: string; title?: string };
  cancellation_details?: { reason?: string };
}

export async function createPayment(params: {
  amountRub: number;
  description: string;
  returnUrl: string;
  metadata: Record<string, string>;
  idempotenceKey: string;
  /** e-mail для чека (54-ФЗ), если в магазине подключены чеки ЮKassa */
  receiptEmail?: string;
}): Promise<YooPayment> {
  const body = {
    amount: { value: params.amountRub.toFixed(2), currency: 'RUB' },
    capture: true,
    confirmation: { type: 'redirect', return_url: params.returnUrl },
    description: params.description.slice(0, 128),
    metadata: params.metadata,
    ...(params.receiptEmail
      ? {
          receipt: {
            customer: { email: params.receiptEmail },
            items: [
              {
                description: params.description.slice(0, 128),
                quantity: '1.00',
                amount: { value: params.amountRub.toFixed(2), currency: 'RUB' },
                vat_code: 1, // без НДС; поменяйте при работе с НДС
                payment_subject: 'service',
                payment_mode: 'full_payment',
              },
            ],
          },
        }
      : {}),
  };
  const { data } = await http.post<YooPayment>('/payments', body, { auth: auth(), headers: { 'Idempotence-Key': params.idempotenceKey } });
  return data;
}

export async function getPayment(id: string): Promise<YooPayment> {
  const { data } = await http.get<YooPayment>(`/payments/${encodeURIComponent(id)}`, { auth: auth() });
  return data;
}

/** Диапазоны IP, с которых ЮKassa отправляет HTTP-уведомления. */
const YOOKASSA_V4_CIDRS = ['185.71.76.0/27', '185.71.77.0/27', '77.75.153.0/25', '77.75.156.11/32', '77.75.156.35/32', '77.75.154.128/25'];

function ipv4ToInt(ip: string): number {
  return ip.split('.').reduce((acc, oct) => (acc << 8) + Number(oct), 0) >>> 0;
}

export function isYookassaIp(rawIp: string | undefined): boolean {
  if (!rawIp) return false;
  const ip = rawIp.replace(/^::ffff:/, '');
  if (ip.includes(':')) return ip.toLowerCase().startsWith('2a02:5180:');
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return false;
  const n = ipv4ToInt(ip);
  return YOOKASSA_V4_CIDRS.some((cidr) => {
    const [base, bits] = cidr.split('/');
    const mask = bits === '32' ? 0xffffffff : (~((1 << (32 - Number(bits))) - 1)) >>> 0;
    return (n & mask) === (ipv4ToInt(base!) & mask);
  });
}

export const newIdempotenceKey = () => crypto.randomUUID();
