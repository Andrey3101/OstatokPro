import { isYookassaIp } from '../billing/yookassa';
import { encryptSecret, decryptSecret, maskSecret, isEncrypted } from '../utils/crypto';

describe('безопасность', () => {
  it('принимает уведомления только с IP ЮKassa', () => {
    expect(isYookassaIp('185.71.76.5')).toBe(true);
    expect(isYookassaIp('::ffff:77.75.156.11')).toBe(true);
    expect(isYookassaIp('77.75.154.200')).toBe(true);
    expect(isYookassaIp('8.8.8.8')).toBe(false);
    expect(isYookassaIp(undefined)).toBe(false);
  });

  it('шифрует и расшифровывает API-ключи (AES-256-GCM)', () => {
    const enc = encryptSecret('secret-api-key-1234');
    expect(isEncrypted(enc)).toBe(true);
    expect(enc).not.toContain('secret-api-key');
    expect(decryptSecret(enc)).toBe('secret-api-key-1234');
    expect(maskSecret(enc)).toBe('****1234');
    expect(decryptSecret('legacy-plain')).toBe('legacy-plain');
  });

  it('обнаруживает подмену шифротекста', () => {
    const enc = encryptSecret('value');
    const tampered = enc.slice(0, -2) + (enc.endsWith('A') ? 'B' : 'A') + '=';
    expect(() => decryptSecret(tampered)).toThrow();
  });
});
