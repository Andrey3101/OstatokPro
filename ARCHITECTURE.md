# Архитектура OstatokPro

Документ описывает систему в том виде, в каком она реализована в коде (версия 2.0, октябрь 2026). Планы на будущее вынесены в [docs/ROADMAP.md](docs/ROADMAP.md).

## 1. Компоненты

```
             ┌──────────────┐  HTTPS   ┌─────────────────────────────┐
 Браузер ───▶│  frontend    │ ───────▶ │ backend (Express, /api)     │
             │  nginx :8080 │  /api    │  ├─ routes → controllers     │
             └──────────────┘          │  ├─ services (синхронизация, │
                                       │  │   остатки, сканирование)  │
 Telegram ◀── sendMessage ─────────────│  ├─ integrations (WB/Ozon/ЯМ)│──▶ API маркетплейсов
    ▲                                  │  ├─ billing (ЮKassa)         │──▶ api.yookassa.ru
    │ команды                          │  └─ scheduler (фон)          │──▶ LLM (OpenAI-совм.)
 ┌──┴───────────┐  X-Bot-Secret        └───────┬──────────┬─────────┘
 │ telegram-bot │ ─────────────────────────────┘          │
 └──────────────┘                          PostgreSQL ◀───┘───▶ Redis
                                           (Prisma)          (кэш, блокировки)
```

| Пакет | Назначение | Технологии |
|---|---|---|
| `packages/shared` | Чистые расчётные модули без I/O и общие типы | TypeScript, zod |
| `packages/backend` | REST API, синхронизация, биллинг, фоновые задачи | Node 24, Express 4, Prisma 6, ioredis, winston |
| `packages/frontend` | SPA | React 18, Vite 6, Tailwind 3, TanStack Query 5 |
| `packages/telegram-bot` | Привязка Telegram и команды | Telegraf 4 |

Монорепозиторий собран на npm workspaces. Пакет `shared` бэкенд подключает как собранный CommonJS, фронтенд — прямо из исходников через alias Vite. За счёт этого расчёт юнит-экономики в браузере и на сервере даёт одинаковый результат.

## 2. Модель данных (Prisma, `packages/backend/prisma/schema.prisma`)

| Сущность | Назначение |
|---|---|
| `Company` | Компания продавца и её параметры расчётов: `taxRegime`, `vatRate`, `stockSyncMode` (`mirror` или `proportional`), ИНН |
| `User` | Пользователь. Роль, тариф, `tokenVersion` для отзыва refresh-токенов, привязка Telegram |
| `Product` | Товар продавца, уникален по `(userId, sku)`. Цены, себестоимость, комиссия, срок поставки |
| `Inventory` | Текущий остаток товара: количество, резерв, минимум |
| `StockMovement` | Журнал движений: `delta`, `reason` (RECEIVING / SALE / RETURN / WRITE_OFF / INVENTORY / ADJUSTMENT), `source`, `refId`, `quantityAfter` |
| `MarketplaceIntegration` | Подключённый кабинет. Ключи хранятся зашифрованными (AES-256-GCM). Также: склад выгрузки, вес канала, срок действия ключа, `lastSyncAt`, `lastError` |
| `MarketplaceProductLink` | Связь товара с карточкой площадки. Внешние идентификаторы: `offerId`, `externalId` (product_id / nmID / marketSku), `chrtId` (WB), `lastPushedQty` |
| `Order` | Заказ площадки, уникален по `(userId, marketplace, externalId)`. Схема (FBS/FBO/DBS), позиции, флаг `stockApplied`. Персональных данных покупателя нет |
| `ScanSession` | Сессия сканирования: тип и список отсканированных позиций |
| `Subscription`, `Payment`, `Invoice` | Биллинг |
| `Notification`, `TelegramLinkHistory` | Уведомления и аудит привязки Telegram |

Все запросы фильтруются по владельцу (`userId`). Сейчас у каждой компании один пользователь. Переход на модель «компания с сотрудниками» описан в ROADMAP.

## 3. Ключевые алгоритмы

### 3.1. Единый остаток и распределение между площадками
Модуль `shared/src/economics/stockPlanning.ts`, функции `allocateStock` и `syncSafetyBuffer`. Использует их `backend/src/services/marketplaceSyncService.ts`, функция `pushStocks`.

1. Доступный остаток: `available = quantity − reserved`.
2. Страховой буфер от двойной продажи между синхронизациями:
   `buffer = ⌈ avgDailySales × syncLag / 1440 × (channels − 1) ⌉`.
   Здесь `avgDailySales` — средние продажи по журналу движений за 14 дней, `syncLag` — ожидаемая задержка синхронизации в минутах (`SYNC_LAG_MINUTES`), `channels` — число кабинетов, связанных с товаром.
3. Пул `pool = max(0, available − buffer)` распределяется:
   - `mirror` — каждому каналу передаётся весь `pool`;
   - `proportional` — сначала минимальные гарантии каналов, затем остаток по весам `stockWeight` методом наибольших остатков. Сумма распределения равна `pool`, поэтому продать больше физического остатка невозможно.
4. **Дельта-выгрузка**: на площадку отправляются только значения, отличные от `lastPushedQty`. Это экономит квоты: WB с 2026 г. тарифицирует API для облачных сервисов.

### 3.2. Идемпотентное списание по заказам
Функция `importOrders` в `marketplaceSyncService.ts`:
- заказ записывается через upsert по `(userId, marketplace, externalId)`;
- для схем FBS и DBS остаток списывается, только если `stockApplied = false`; при отмене возвращается, только если `stockApplied = true`. Списание и флаг меняются в одной транзакции, поэтому повторная синхронизация не может списать товар дважды;
- FBO-заказы пишутся только в аналитику: товар лежит на складе площадки;
- позиция заказа сопоставляется с товаром по `chrtId`, затем `offerId`, затем `externalId`, затем штрихкоду в пределах интеграции.

### 3.3. Сканирование → остаток → маркетплейсы
Файл `backend/src/services/barcodeScanService.ts`:
- разбор кода (`parseScannedCode`). Для EAN-8, UPC-A, EAN-13 и GTIN-14 проверяется контрольная цифра. DataMatrix «Честного знака» (`01<GTIN>21<serial>…`) раскладывается на GTIN и серийный номер; один код маркировки — одна единица, повторный скан того же кода в сессии отклоняется;
- влияние скана определяется типом сессии: RECEIVING +, SHIPPING −, RETURN +, WRITE_OFF −. INVENTORY накапливает фактическое количество, и при завершении сессии оно становится остатком;
- изменение проходит через `applyStockChange` — одну транзакцию «Inventory + StockMovement». После этого в фоне запускается `pushStocks` по затронутому товару.

### 3.4. Юнит-экономика
Модуль `shared/src/economics/unitEconomics.ts`. Расчёт ведётся на один заказ с учётом доли возвратов `r`:
- выручка `R = P × (1 − r)`; комиссия и эквайринг считаются от `R`; реклама — от `P`;
- себестоимость `C = cost × (1 − r) + упаковка + inbound + прочее`. Возвращённый товар возвращается на склад, поэтому закупочная цена в расходы не попадает;
- НДС, включённый в выручку: `R × v / (100 + v)`. При ставках 10% и 22% допускается входящий вычет;
- налог: УСН «Доходы» и НПД — от дохода без НДС; УСН «Доходы минус расходы» — с минимальным налогом 1%; ОСНО — 25% от положительной прибыли;
- цена безубыточности и цена под целевую маржу находятся бисекцией: прибыль монотонно растёт с ценой;
- подсказка ставки НДС на УСН учитывает пороги освобождения по годам: 60 млн (2025), 20 млн (2026), 15 млн (2027), 10 млн (2028+).

### 3.5. Прогноз исчерпания
Функции `demandStats`, `forecastStock`:
- `safetyStock = z(serviceLevel) × σ_daily × √leadTime`;
- `reorderPoint = avgDaily × leadTime + safetyStock`;
- `recommendedOrderQty = avgDaily × (leadTime + coverage) + safetyStock − available`;
- статусы: OUT_OF_STOCK, CRITICAL (остаток кончится раньше поставки), REORDER, OK, NO_SALES.

## 4. Слой интеграций (`backend/src/integrations`)

Единый интерфейс `MarketplaceClient`: `testConnection`, `listWarehouses`, `listProducts`, `listOrders(since)`, `updateStocks(items)`. Клиенты:

| Площадка | Авторизация | Методы |
|---|---|---|
| Wildberries | `Authorization: <token>` (сервисный токен, 180 дней) | content-api `/content/v2/get/cards/list`; marketplace-api `/api/v3/warehouses`, `/api/v3/orders`, `PUT /api/v3/stocks/{warehouseId}` по `chrtId`; common-api `/api/v1/seller-info` |
| Ozon | `Client-Id` + `Api-Key` (новые ключи — 3 месяца) | `/v3/product/list`, `/v3/product/info/list`, `/v2/warehouse/list`, `/v2/products/stocks`, `/v4/posting/fbs/list`, `/v3/posting/fbo/list` |
| Яндекс Маркет | `Api-Key` | `/v2/campaigns`, `/v2/businesses/{id}/offer-mappings`, `PUT /v2/campaigns/{id}/offers/stocks`, `POST /v1/businesses/{id}/orders` |

Общий HTTP-слой (`http.ts`) повторяет запрос при 429, 420 и 5xx с учётом `X-Ratelimit-Retry` и `Retry-After`. POST-запросы на чтение помечаются как безопасные для повтора. Ошибки приводятся к `MarketplaceApiError`. Сроки отключения старых методов — в [docs/MARKETPLACE_APIS.md](docs/MARKETPLACE_APIS.md).

## 5. Безопасность

- **Секреты в конфигурации.** Конфигурация валидируется при старте (zod). Без `JWT_SECRET`, `JWT_REFRESH_SECRET` (≥32 символов) и `ENCRYPTION_KEY` (32 байта) сервер не запустится. Значений по умолчанию для секретов нет.
- **Аутентификация:**
  - access-токен JWT живёт 15 минут;
  - refresh-токен содержит `tokenVersion`. Выход и смена пароля увеличивают версию, и все выданные refresh-токены становятся недействительны;
  - сброс пароля — одноразовый токен, на сервере хранится только его SHA-256, срок жизни 1 час.
- **Роли.** ADMIN, MANAGER, EMPLOYEE, VIEWER, без учёта регистра. Изменение интеграций доступно ADMIN и MANAGER, оплата — только ADMIN.
- **Ключи маркетплейсов** шифруются AES-256-GCM на уровне приложения. Клиенту возвращается только маска `****1234`.
- **Telegram:**
  - привязка — по одноразовому токену из веб-интерфейса, на сервере хранится хеш;
  - бот обращается к API с заголовком `X-Bot-Secret` и получает короткоживущий access-токен только для уже привязанного `telegramId`.
- **Платежи:**
  - данные карт на сервер не попадают (редирект ЮKassa);
  - уведомлениям ЮKassa верим только после проверки IP и повторного запроса статуса через API;
  - активация подписки идемпотентна.
- **Ограничение частоты запросов (rate limit):** общий лимит на API, отдельные лимиты на вход и регистрацию (считаются только неудачные попытки), сканирование, синхронизацию и AI.
- **Транспорт и браузер.** helmet, CORS по списку `CORS_ORIGIN`. В nginx: строгий CSP без внешних доменов, `X-Frame-Options: DENY`, `Referrer-Policy`.
- **Персональные данные:**
  - ПДн покупателей из заказов не сохраняются;
  - в LLM передаются только агрегированные товарные данные;
  - провайдер LLM по умолчанию российский.
  - Подробнее — [docs/COMPLIANCE.md](docs/COMPLIANCE.md).

## 6. Фоновые задачи (`backend/src/services/scheduler.ts`)

| Задача | Период | Что делает |
|---|---|---|
| `marketplace-sync` | `SYNC_INTERVAL_MINUTES` | Полная синхронизация всех активных интеграций |
| `key-expiry` | раз в сутки | Напоминание за 7 дней до окончания срока API-ключа |

Задачи защищены блокировкой в Redis (`SET NX EX`), поэтому при нескольких экземплярах API каждая выполняется один раз.

## 7. API (основные маршруты, префикс `/api`)

| Группа | Маршруты |
|---|---|
| auth | `POST /auth/register`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password`; `GET /auth/me`, `/company`; `PUT /auth/company`, `/profile`, `/password` |
| products | `GET/POST /products`, `GET/PUT/DELETE /products/:id`, `POST /products/bulk-delete`, `POST /products/:id/calculations`, `GET /products/search?barcode=`, `GET /products/stats/overview` |
| inventory | `GET /inventory`, `GET /inventory/:id`, `PUT /inventory/:id`, `POST /inventory/:id/adjust`, `POST /inventory/:id/reserve` и `/unreserve`, `GET /inventory/:id/movements`, `GET /inventory/stats/overview`, `GET /inventory/alerts/:kind` |
| orders | `GET /orders` (фильтры, пагинация), `GET /orders/:id` |
| marketplace | `GET/POST /marketplace`, `GET/PUT/DELETE /marketplace/:id`, `POST /marketplace/:id/test`, `/:id/sync`, `/sync-all`, `/push-stocks`, `GET /marketplace/stats` |
| warehouses | `GET /warehouses` — склады продавца из кабинетов площадок |
| analytics | `GET /analytics/overview`, `/sales`, `/stock-forecast`, `/profitability`, `/report/:period` |
| economics | `POST /economics/unit`, `GET /economics/usn-vat-rate` |
| scan | `/scan/sessions`, `POST /scan/scan`, `PATCH /scan/sessions/:id/complete` и др. |
| payments | `GET /payments/plans`, `GET /payments/subscription`, `POST /payments/checkout`, `GET /payments`, `GET /payments/:id`, `POST /payments/webhooks/yookassa` |
| telegram | `POST /telegram/link-token`, `GET /telegram/status`, `POST /telegram/notifications`, `DELETE /telegram/link`; для бота — `/telegram/bot/link`, `/bot/session`, `/bot/unlink` |
| notifications, export, labels, ai | см. `backend/src/routes/*` |

Все ответы имеют формат `{ success, data, error? }`.

## 8. Принятые решения

| Решение | Причина |
|---|---|
| Express 4 + `asyncHandler`, а не Express 5 | Минимальный риск при переходе. Миграция на 5 запланирована — см. ROADMAP |
| Prisma 6, а не 7 | Prisma 7 требует ESM и driver adapters. Переход отдельной задачей |
| TypeScript 5.9 | TS 7 (нативный) пока без стабильного API для ts-node и typescript-eslint |
| Telegraf, а не grammY | Бот — тонкий клиент; переход на grammY — в ROADMAP (Telegraf не развивается) |
| Уведомления шлёт backend, команды обрабатывает бот | Один источник событий и никакой общей памяти между процессами |
| Без хранения ПДн покупателей | Минимизация данных по 152-ФЗ; для учёта остатков и аналитики ПДн не нужны |
| Хранение денег в `Float` | Наследие схемы; переход на `Decimal` — в ROADMAP |
