import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

/** Единый формат ответа API OstatokPro. */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
  error?: { code?: string; message: string; details?: unknown };
}

const ACCESS_KEY = 'op.accessToken';
const REFRESH_KEY = 'op.refreshToken';

/**
 * Хранение токенов. Access-токен короткоживущий (15 мин); refresh-токен
 * инвалидируется на сервере при выходе и смене пароля (tokenVersion).
 */
export const tokenStore = {
  get access(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  set(tokens: { accessToken: string; refreshToken?: string }) {
    localStorage.setItem(ACCESS_KEY, tokens.accessToken);
    if (tokens.refreshToken) localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStore.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean; _attempt?: number };
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStore.refresh;
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
      `${apiClient.defaults.baseURL}/auth/refresh`,
      { refreshToken },
    );
    tokenStore.set(data.data);
    return data.data.accessToken;
  } catch {
    tokenStore.clear();
    return null;
  }
}

const IDEMPOTENT = new Set(['get', 'head', 'options']);

apiClient.interceptors.response.use(undefined, async (error: AxiosError) => {
  const original = error.config as RetriableConfig | undefined;
  if (!original) return Promise.reject(error);
  const status = error.response?.status;

  // Истёк access-токен — одно обновление на все параллельные запросы
  if (status === 401 && !original._retry && !original.url?.includes('/auth/')) {
    original._retry = true;
    refreshing ??= refreshAccessToken().finally(() => {
      refreshing = null;
    });
    const token = await refreshing;
    if (token) {
      original.headers.Authorization = `Bearer ${token}`;
      return apiClient(original);
    }
    if (!window.location.pathname.startsWith('/login')) window.location.assign('/login');
    return Promise.reject(error);
  }

  // Повтор только для безопасных запросов (GET) при сетевых сбоях и 502/503/504
  const method = (original.method ?? 'get').toLowerCase();
  const transient = !error.response || status === 502 || status === 503 || status === 504;
  const attempt = original._attempt ?? 0;
  if (transient && IDEMPOTENT.has(method) && attempt < 2) {
    original._attempt = attempt + 1;
    await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    return apiClient(original);
  }
  return Promise.reject(error);
});

/** Человекочитаемое сообщение об ошибке API. */
export function getErrorMessage(error: unknown, fallback = 'Произошла ошибка'): string {
  const e = error as AxiosError<{ error?: { message?: string } }>;
  if (e?.response?.data?.error?.message) return e.response.data.error.message;
  if (e?.code === 'ECONNABORTED') return 'Сервер не ответил вовремя';
  if (e?.message === 'Network Error') return 'Нет связи с сервером';
  return fallback;
}

export default apiClient;
