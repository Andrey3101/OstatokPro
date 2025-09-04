import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import * as crypto from 'crypto';

const ENCRYPTION_KEY = process.env['ENCRYPTION_KEY'] || 'default-encryption-key-32-chars-long';
const ALGORITHM = 'aes-256-cbc';

export function encrypt(text: string): string {
  const cipher = crypto.createCipher(ALGORITHM, ENCRYPTION_KEY);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

export function decrypt(encryptedText: string): string {
  try {
    const textParts = encryptedText.split(':');
    const encryptedData = textParts.join(':');
    const decipher = crypto.createDecipher(ALGORITHM, ENCRYPTION_KEY);
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    throw new Error('Failed to decrypt data');
  }
}

export function encryptionMiddleware() {
  return (_req: Request, _res: Response, next: NextFunction) => {
    // TODO: Implement encryption middleware
    next();
  };
}

export function decryptionMiddleware() {
  return (_req: Request, _res: Response, next: NextFunction) => {
    // TODO: Implement decryption middleware
    next();
  };
}

export function hashPassword(password: string): string {
  try {
    return crypto.createHash('sha256').update(password + ENCRYPTION_KEY).digest('hex');
  } catch (error) {
    logger.error('Password hashing error', { error: error instanceof Error ? error.message : 'Unknown error' });
    throw new Error('Ошибка хеширования пароля');
  }
}

export function verifyPassword(password: string, hash: string): boolean {
  try {
    const passwordHash = hashPassword(password);
    return passwordHash === hash;
  } catch (error) {
    logger.error('Password verification error', { error: error instanceof Error ? error.message : 'Unknown error' });
    return false;
  }
} 