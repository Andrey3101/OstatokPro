import dotenv from 'dotenv';

// Загрузка переменных окружения
dotenv.config();

// Интерфейс конфигурации
export interface Config {
  port: number;
  nodeEnv: string;
  server: {
    host: string;
    port: number;
  };
  env: string;
  jwt: {
    secret: string;
    accessTokenExpiresIn: string;
    refreshTokenExpiresIn: string;
  };
  cors: {
    origin: string | string[];
    credentials: boolean;
    allowedOrigins: string[];
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    db: number;
  };
}

export const config: Config = {
  port: parseInt(process.env['PORT'] || '3000', 10),
  nodeEnv: process.env['NODE_ENV'] || 'development',
  server: {
    host: process.env['HOST'] || 'localhost',
    port: parseInt(process.env['PORT'] || '3000', 10)
  },
  env: process.env['NODE_ENV'] || 'development',
  jwt: {
    secret: process.env['JWT_SECRET'] || 'your-super-secret-jwt-key-change-in-production',
    accessTokenExpiresIn: process.env['JWT_ACCESS_TOKEN_EXPIRES_IN'] || '15m',
    refreshTokenExpiresIn: process.env['JWT_REFRESH_TOKEN_EXPIRES_IN'] || '7d'
  },
  cors: {
    origin: process.env['CORS_ORIGIN'] || ['http://localhost:3001', 'http://localhost:3000'],
    credentials: true,
    allowedOrigins: process.env['CORS_ORIGIN'] 
      ? process.env['CORS_ORIGIN'].split(',').map(origin => origin.trim())
      : ['http://localhost:3001', 'http://localhost:3000']
  },
  redis: {
    host: process.env['REDIS_HOST'] || 'localhost',
    port: parseInt(process.env['REDIS_PORT'] || '6379', 10),
    ...(process.env['REDIS_PASSWORD'] && { password: process.env['REDIS_PASSWORD'] }),
    db: parseInt(process.env['REDIS_DB'] || '0', 10)
  }
};

// Валидация обязательных переменных окружения
export function validateConfig(): void {
  const requiredEnvVars = [
    'JWT_SECRET',
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // Дополнительная валидация JWT_SECRET
  const jwtSecret = process.env['JWT_SECRET'];
  if (jwtSecret) {
    // Проверяем минимальную длину секрета
    if (jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long');
    }
    
    // Проверяем сложность секрета (должен содержать буквы, цифры и спецсимволы)
    const complexityRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{32,}$/;
    if (!complexityRegex.test(jwtSecret)) {
      throw new Error('JWT_SECRET must contain at least one lowercase letter, one uppercase letter, one digit, and one special character');
    }
  }
}

// Проверка конфигурации при запуске
if (config.nodeEnv === 'production') {
  validateConfig();
} else {
  // В development режиме предупреждаем о слабом секрете
  const jwtSecret = process.env['JWT_SECRET'];
  if (jwtSecret && jwtSecret.length < 32) {
    console.warn('⚠️  WARNING: JWT_SECRET is too short for production use. Use at least 32 characters.');
  }
}

export default config; 