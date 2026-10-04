import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import { logger } from '../utils/logger';
import { MarketplaceApiError, MarketplaceCode } from './types';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * HTTP-клиент с повтором при 429/5xx (идемпотентные запросы) и учётом
 * заголовков ограничения скорости площадок (Retry-After, X-Ratelimit-Retry).
 */
export function createHttp(code: MarketplaceCode, baseURL: string, headers: Record<string, string>): AxiosInstance {
  const instance = axios.create({ baseURL, headers: { 'Content-Type': 'application/json', ...headers }, timeout: 30_000 });

  instance.interceptors.response.use(undefined, async (error: AxiosError) => {
    const cfg = error.config as (AxiosRequestConfig & { __retry?: number; __idempotent?: boolean }) | undefined;
    const status = error.response?.status;
    const retryable = status === 429 || status === 420 || (status !== undefined && status >= 500);
    const attempt = cfg?.__retry ?? 0;
    const idempotent = cfg?.__idempotent ?? ['get', 'put', 'delete'].includes((cfg?.method ?? 'get').toLowerCase());

    if (cfg && retryable && idempotent && attempt < 3) {
      const h = error.response?.headers ?? {};
      const retryAfter = Number(h['x-ratelimit-retry'] ?? h['retry-after']);
      const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1000 * 2 ** attempt;
      cfg.__retry = attempt + 1;
      logger.warn(`[${code}] ${status} — повтор через ${delay} мс`, { url: cfg.url, attempt: cfg.__retry });
      await sleep(Math.min(delay, 60_000));
      return instance.request(cfg);
    }

    const data = error.response?.data as Record<string, unknown> | undefined;
    const message =
      (data && (String(data['message'] ?? data['detail'] ?? data['title'] ?? data['errorText'] ?? '') || undefined)) ||
      error.message;
    throw new MarketplaceApiError(`${code}: ${message}`, code, status, data);
  });

  return instance;
}

/** Помечает POST-запрос «только чтение» как безопасный для повтора. */
export const readOnly = <T extends AxiosRequestConfig>(cfg: T = {} as T) => ({ ...cfg, __idempotent: true });

export const chunk = <T>(arr: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};
