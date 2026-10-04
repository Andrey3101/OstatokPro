# Развёртывание и эксплуатация OstatokPro

Основной способ — Docker Compose на одном сервере. Компоненты: PostgreSQL, Redis, backend, frontend (nginx), Telegram-бот (опционально).

## 1. Требования

| Ресурс | Минимум | Рекомендуется |
|---|---|---|
| CPU / RAM | 2 vCPU / 4 ГБ | 4 vCPU / 8 ГБ |
| Диск | 40 ГБ SSD | 80 ГБ SSD + отдельное хранилище для бэкапов |
| ОС | Ubuntu 22.04 / 24.04 LTS | |
| Размещение | **В РФ.** 152-ФЗ требует первичного сбора и хранения ПДн граждан РФ в базах на территории РФ | Российский облачный провайдер |

## 2. Первая установка

```bash
# от root на чистом сервере
git clone <repo> /opt/ostatokpro && cd /opt/ostatokpro
bash scripts/setup-server.sh        # Docker, ufw (22/80/443), unattended-upgrades
bash scripts/setup-env.sh           # .env из шаблонов + генерация JWT_*, ENCRYPTION_KEY, BOT_API_SECRET
nano packages/backend/.env          # APP_URL, CORS_ORIGIN, YOOKASSA_*, TELEGRAM_*, AI_*, SMTP_*
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)" > .env   # пароль БД для docker compose
docker compose up -d --build
docker compose --profile bot up -d  # если нужен Telegram-бот
```

> ⚠️ **`ENCRYPTION_KEY` нельзя менять** после того, как подключены маркетплейсы: сохранённые API-ключи перестанут расшифровываться. Храните ключ в менеджере секретов отдельно от бэкапов БД.

### Миграции базы данных
Схема описана в `packages/backend/prisma/schema.prisma`.
- **Первый раз (локально):** `npm run db:migrate -- --name init`. Команда создаст `prisma/migrations/*`; закоммитьте их.
- **В продакшене** контейнер backend при старте выполняет `prisma migrate deploy` и применяет новые миграции автоматически.
- Существующую БД версии 1.x, созданную скриптом `unified_deployment.sql`, мигрировать нельзя: её колонки не совпадали со схемой Prisma. Создайте новую БД и перенесите данные (товары и остатки) через экспорт и импорт.

## 3. HTTPS

Контейнер `frontend` слушает `:8080` и проксирует `/api` на backend. Перед ним нужен TLS-терминатор. Самый простой вариант — Caddy:

```
# /etc/caddy/Caddyfile
ostatok.example.ru {
    reverse_proxy 127.0.0.1:8080
}
```

После этого задайте в `packages/backend/.env`:
- `APP_URL=https://ostatok.example.ru`;
- `CORS_ORIGIN=https://ostatok.example.ru`;
- **`TRUST_PROXY=2`** — Caddy и nginx. Без этого API увидит IP прокси вместо IP клиента, и проверка уведомлений ЮKassa по IP отклонит платежи.

## 4. Внешние сервисы

| Сервис | Что настроить |
|---|---|
| **ЮKassa** | `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY`. В личном кабинете укажите HTTP-уведомления на `https://<домен>/api/payments/webhooks/yookassa`, событие `payment.succeeded` / `payment.canceled`. Для чеков по 54-ФЗ подключите «Чеки от ЮKassa» |
| **Telegram** | Бот через @BotFather → `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` в backend; токен и `BOT_API_SECRET` — в `packages/telegram-bot/.env` |
| **AI** | `AI_ENABLED=true`, `AI_API_KEY`, `AI_FOLDER_ID` (Yandex AI Studio) или другой OpenAI-совместимый endpoint в `AI_BASE_URL` |
| **Почта** | `SMTP_*` — для восстановления пароля |
| **Маркетплейсы** | Ключи вводятся пользователями в интерфейсе. Для WB облачному сервису нужен **сервисный токен** и подключение к каталогу решений WB — см. [docs/MARKETPLACE_APIS.md](docs/MARKETPLACE_APIS.md) |

## 5. Обновление

```bash
bash scripts/deploy.sh   # pg_dump → git pull → docker compose up -d --build → проверка /health
```

## 6. Резервное копирование

- `scripts/deploy.sh` делает дамп перед каждым обновлением и хранит 14 последних копий в `./backups`.
- Ежедневный дамп — через cron:
  ```
  15 3 * * * cd /opt/ostatokpro && docker compose exec -T postgres pg_dump -U ostatokpro ostatokpro | gzip > backups/daily_$(date +\%F).sql.gz
  ```
- Копируйте бэкапы на отдельное хранилище, тоже в РФ. Восстановление:
  ```
  gunzip -c dump.sql.gz | docker compose exec -T postgres psql -U ostatokpro ostatokpro
  ```

## 7. Мониторинг

- `GET /health` возвращает статус БД и Redis (код 503, если БД недоступна). Подключите к внешнему мониторингу.
- Логи: `docker compose logs -f backend`. Формат — JSON (winston), удобно отправлять в Loki или ELK.
- Ошибки синхронизации каждой интеграции записываются в `MarketplaceIntegration.lastError` и приходят пользователю уведомлением.

## 8. Чек-лист перед запуском

- [ ] Секреты сгенерированы, `.env` не попадают в git (см. `.gitignore`)
- [ ] Токен бота и JWT-секреты из истории репозитория **перевыпущены** (в версиях 1.x они были закоммичены)
- [ ] Сервер и бэкапы находятся в РФ, РКН уведомлён об обработке ПДн
- [ ] HTTPS включён, `CORS_ORIGIN` = боевой домен
- [ ] HTTP-уведомления ЮKassa настроены, проведён тестовый платёж
- [ ] Выполнены `prisma migrate deploy` и проверка `/health`
- [ ] Настроены ежедневные бэкапы и их выгрузка
