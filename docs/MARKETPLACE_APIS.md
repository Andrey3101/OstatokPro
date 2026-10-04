# API маркетплейсов: что используется и что меняется

Сверено 04.10.2026. Площадки регулярно отключают старые версии методов. Этот файл — чек-лист для поддержки клиентов в `packages/backend/src/integrations/`.

## Wildberries

**Авторизация.** Заголовок `Authorization: <token>` (без `Bearer`). Срок жизни токена — 180 дней. Типы токенов:
- персональный — только для собственных систем продавца, передавать сторонним сервисам **запрещено**;
- сервисный — для облачных сервисов из каталога WB;
- базовый — с 30.03.2026 у него снижены лимиты;
- тестовый — для песочницы.

С 2026 г. WB переводит облачные сервисы на **оплату API по факту использования**; для продавцов доступ остаётся бесплатным. Для OstatokPro это значит: нужно подключиться к каталогу решений, получать сервисные токены и экономить запросы. Поэтому в коде выгружаются только изменившиеся остатки (дельта-выгрузка) и стоит фоновое расписание.

| Задача | Метод в OstatokPro | Примечание |
|---|---|---|
| Проверка ключа | `GET common-api /api/v1/seller-info`, `GET /ping` на content- и marketplace-api | `/ping` проверяет категорию токена |
| Карточки | `POST content-api /content/v2/get/cards/list` | курсор `updatedAt` + `nmID`, ≤100 на страницу; `sizes[].chrtID` |
| Склады продавца | `GET marketplace-api /api/v3/warehouses` | |
| Остатки FBS | `PUT marketplace-api /api/v3/stocks/{warehouseId}` `{stocks:[{chrtId, amount}]}` | **с 09.02.2026 остатки только по `chrtId`**, `sku` не используется; ≤1000 позиций |
| Заказы FBS | `GET marketplace-api /api/v3/orders?limit&next&dateFrom&dateTo` | окно ≤30 дней; суммы в копейках |

**Отключено или устарело — в OstatokPro не используется:**
- домен `suppliers-api.wildberries.ru` (в версии 1.x);
- `content/v1/cards/cursor/list`;
- `statistics-api /api/v1/supplier/stocks` отключён 23.06.2026 → `POST seller-analytics-api /api/analytics/v1/stocks-report/wb-warehouses`;
- `/api/v5/supplier/reportDetailByPeriod` отключён 15.07.2026 → `POST finance-api /api/finance/v1/sales-reports/detailed`;
- `/api/v1/supplier/orders` и `/sales` объявлены устаревшими, замена — `POST /api/analytics/v1/order-feed`; дата отключения не объявлена.

**TODO.** Отмены FBS-заказов WB нужно получать через `POST /api/v3/orders/status`. Сейчас отменённые сборочные задания WB не возвращают остаток автоматически — см. ROADMAP.

Источники:
- https://dev.wildberries.ru/en/openapi/api-information
- https://dev.wildberries.ru/en/docs/openapi/work-with-products
- https://dev.wildberries.ru/en/release-notes
- https://t.me/s/wb_api_notifications
- https://www.cnews.ru/news/line/2026-01-21_wb_api_perevodit_vneshnie_servisy

## Ozon Seller API

**Авторизация.** Заголовки `Client-Id` и `Api-Key`. **Ключи, выпущенные с 03.09.2026, действуют 3 месяца** — сервис напоминает о ротации за 7 дней.

| Задача | Метод | Примечание |
|---|---|---|
| Список товаров | `/v3/product/list` | `last_id`, ≤1000 |
| Информация о товарах | `/v3/product/info/list` | ответ без обёртки `result` |
| Склады | `/v2/warehouse/list` | `limit` ≤100–200, курсор, `has_next`; v1 отключён весной 2026 |
| Обновление остатков | `/v2/products/stocks` | **обязателен `warehouse_id`**, ≤100 пар товар–склад; одну пару можно обновлять не чаще раза в 30 секунд |
| Отправления FBS | `/v4/posting/fbs/list` | курсор, `limit` ≤100, цены — объекты `{amount, currency}`; **v3 отключён 31.08.2026** |
| Отправления FBO | `/v3/posting/fbo/list` | v2 отключён 31.08.2026 |

**Для будущих задач:**
- финансы: `/v1/finance/accrual/by-day` и `/v1/finance/accrual/postings` (`/v3/finance/transaction/list` отключён 08.09.2026);
- цены: `/v5/product/info/prices`.

> Точная схема фильтра статуса в `/v4/posting/fbs/list` (`status` или `statuses[]`) в открытых источниках не подтверждена. Клиент фильтрует по датам (`since` и `to`), а статус берёт из ответа.

Источники:
- https://t.me/s/OzonSellerAPI
- https://infostart.ru/journal/news/biznes/publikuem-grafik-otklyucheniya-metodov-v-seller-api-ozon_2291671/
- https://habr.com/ru/articles/1086658/ — разбор, как сервис «считал прибыль на мёртвых данных» после отключения метода

## Яндекс Маркет Partner API

**Авторизация.** Заголовок `Api-Key`: токен бессрочный, права задаются по группам методов. OAuth устарел.

- **Пагинация** — только `pageToken` / `page_token` и `limit`: `page` и `pageSize` отключены с 05.10.2026.
- **Параллельность** — не более 4 одновременных запросов (при превышении ответ 420).

| Задача | Метод | Примечание |
|---|---|---|
| Кампании | `GET /v2/campaigns` | `business.id` — для методов уровня кабинета |
| Товары | `POST /v2/businesses/{businessId}/offer-mappings` | ≤100 на страницу, `page_token` |
| Остатки | `PUT /v2/campaigns/{campaignId}/offers/stocks` `{skus:[{sku, items:[{count, updatedAt}]}]}` | ≤2000 SKU за запрос |
| Заказы | `POST /v1/businesses/{businessId}/orders` | окно ≤30 дней, ≤50 на страницу; **`GET /v2/campaigns/{id}/orders` будет отключён 12.04.2027** (нестабилен с 18.01.2027) |

Источники:
- https://yandex.ru/dev/market/partner-api/doc/ru/concepts/api-key
- https://yandex.ru/dev/market/partner-api/doc/ru/changelog/
- https://github.com/yandex-market/yandex-market-partner-api

## Регламент

1. Раз в месяц проверяйте каналы обновлений: `@wb_api_notifications`, `@OzonSellerAPI`, changelog Яндекс Маркета.
2. Ловите «пустые успешные» синхронизации: если площадка внезапно вернула 0 заказов или товаров при ненулевой истории, это повод проверить метод (см. статью на Хабре выше).
3. При смене метода обновляйте клиент в `integrations/*.ts` и эту таблицу.
