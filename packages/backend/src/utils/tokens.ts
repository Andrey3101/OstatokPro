import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config';

export interface AccessTokenPayload {
  userId: string;
  companyId: string | null;
  email: string;
  role: string;
}

export interface RefreshTokenPayload {
  userId: string;
  /** Версия токенов пользователя (User.tokenVersion) */
  tv: number;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.accessTokenExpiresIn as SignOptions['expiresIn'],
  });
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshTokenExpiresIn as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, config.jwt.secret) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, config.jwt.refreshSecret) as RefreshTokenPayload;
}

export function issueTokenPair(user: {
  id: string;
  email: string;
  companyId: string | null;
  role: string;
  tokenVersion: number;
}): { accessToken: string; refreshToken: string } {
  return {
    accessToken: signAccessToken({ userId: user.id, email: user.email, companyId: user.companyId, role: user.role }),
    refreshToken: signRefreshToken({ userId: user.id, tv: user.tokenVersion }),
  };
}
