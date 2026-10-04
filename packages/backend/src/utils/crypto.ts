import crypto from 'crypto';
import { config } from '../config';

/**
 * Шифрование секретов (API-ключей маркетплейсов) на уровне приложения.
 * AES-256-GCM, формат: enc:v1:<iv base64>:<tag base64>:<ciphertext base64>.
 */
const PREFIX = 'enc:v1:';

function loadKey(): Buffer {
  const raw = config.encryptionKey.trim();
  const buf = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
  if (buf.length !== 32) {
    throw new Error('ENCRYPTION_KEY должен содержать ровно 32 байта (base64 или hex)');
  }
  return buf;
}

const key = loadKey();

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
}

export function isEncrypted(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.startsWith(PREFIX);
}

/** Расшифровывает значение; незашифрованные (legacy) значения возвращает как есть. */
export function decryptSecret(value: string | null | undefined): string | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  if (!isEncrypted(value)) return value;
  const [ivB64, tagB64, dataB64] = value.slice(PREFIX.length).split(':');
  if (!ivB64 || !tagB64 || !dataB64) throw new Error('Повреждённый зашифрованный секрет');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
}

/** Маска для отображения секрета в UI: последние 4 символа. */
export function maskSecret(value: string | null | undefined): string | null {
  const plain = decryptSecret(value);
  if (!plain) return null;
  return plain.length <= 4 ? '****' : `****${plain.slice(-4)}`;
}

/** Сравнение строк за постоянное время. */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}
