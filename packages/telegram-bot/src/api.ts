import axios, { AxiosError } from 'axios';
import { config } from './config';

/**
 * Клиент API OstatokPro для бота. Бот не хранит пароли и токены пользователей:
 * по telegramId он получает у бэкенда короткоживущий access-токен (X-Bot-Secret).
 */
const http = axios.create({ baseURL: config.apiBaseUrl, timeout: 15_000 });
const botHeaders = { 'X-Bot-Secret': config.botSecret };

interface Session {
  token: string;
  name: string | null;
  expires: number;
}
const sessions = new Map<string, Session>();
const SESSION_TTL_MS = 10 * 60 * 1000;

export class NotLinkedError extends Error {
  constructor() {
    super('Аккаунт не привязан');
  }
}

export function apiErrorMessage(error: unknown): string {
  const e = error as AxiosError<{ error?: { message?: string } }>;
  return e.response?.data?.error?.message ?? e.message ?? 'Ошибка запроса';
}

export async function linkAccount(token: string, telegramId: number, username?: string): Promise<{ name: string | null }> {
  const { data } = await http.post('/telegram/bot/link', { token, telegramId: String(telegramId), username }, { headers: botHeaders });
  sessions.delete(String(telegramId));
  return data.data;
}

export async function unlinkAccount(telegramId: number): Promise<number> {
  const { data } = await http.post('/telegram/bot/unlink', { telegramId: String(telegramId) }, { headers: botHeaders });
  sessions.delete(String(telegramId));
  return data.data.unlinked;
}

async function session(telegramId: number): Promise<Session> {
  const key = String(telegramId);
  const cached = sessions.get(key);
  if (cached && cached.expires > Date.now()) return cached;
  try {
    const { data } = await http.post('/telegram/bot/session', { telegramId: key }, { headers: botHeaders });
    const s = { token: data.data.accessToken as string, name: data.data.user?.name ?? null, expires: Date.now() + SESSION_TTL_MS };
    sessions.set(key, s);
    return s;
  } catch (error) {
    if ((error as AxiosError).response?.status === 404) throw new NotLinkedError();
    throw error;
  }
}

/** Запрос к API от имени привязанного пользователя. */
export async function userRequest<T>(telegramId: number, method: 'get' | 'post', url: string, body?: unknown): Promise<T> {
  const s = await session(telegramId);
  const { data } = await http.request<{ data: T }>({ method, url, data: body, headers: { Authorization: `Bearer ${s.token}` } });
  return data.data;
}

export async function userName(telegramId: number): Promise<string | null> {
  return (await session(telegramId)).name;
}
