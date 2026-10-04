import dotenv from 'dotenv';

dotenv.config({ quiet: true } as dotenv.DotenvConfigOptions);

function required(name: string): string {
  const v = process.env[name];
  if (!v) {
    // eslint-disable-next-line no-console
    console.error(`❌ Не задана переменная окружения ${name} (см. packages/telegram-bot/env.example)`);
    process.exit(1);
  }
  return v;
}

export const config = {
  token: required('TELEGRAM_BOT_TOKEN'),
  /** Адрес API бэкенда, например http://backend:3000/api */
  apiBaseUrl: (process.env['API_BASE_URL'] ?? 'http://localhost:3000/api').replace(/\/$/, ''),
  /** Общий секрет с бэкендом (BOT_API_SECRET) */
  botSecret: required('BOT_API_SECRET'),
  /** Публичный адрес веб-интерфейса для ссылок в сообщениях */
  appUrl: (process.env['APP_URL'] ?? 'http://localhost:5173').replace(/\/$/, ''),
  logLevel: process.env['LOG_LEVEL'] ?? 'info',
};
