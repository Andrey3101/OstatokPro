-- Миграция для добавления поддержки компаний
-- Добавляем enum для статуса компании
CREATE TYPE "CompanyStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING');

-- Создаем таблицу компаний
CREATE TABLE "companies" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "status" "CompanyStatus" NOT NULL DEFAULT 'ACTIVE',
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/Moscow',
    "currency" TEXT NOT NULL DEFAULT 'RUB',
    "language" TEXT NOT NULL DEFAULT 'ru',
    "maxUsers" INTEGER NOT NULL DEFAULT 5,
    "maxProducts" INTEGER NOT NULL DEFAULT 1000,
    "maxWarehouses" INTEGER NOT NULL DEFAULT 3,
    "storageLimitGb" INTEGER NOT NULL DEFAULT 10,
    "logoUrl" TEXT,
    "description" TEXT,
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- Создаем уникальные индексы для компаний
CREATE UNIQUE INDEX "companies_name_key" ON "companies"("name");
CREATE UNIQUE INDEX "companies_email_key" ON "companies"("email");

-- Добавляем колонку companyId в таблицу users
ALTER TABLE "users" ADD COLUMN "companyId" TEXT NOT NULL;

-- Создаем дефолтную компанию
INSERT INTO "companies" ("id", "name", "status", "email", "createdAt", "updatedAt") 
VALUES ('default-company', 'Default Company', 'ACTIVE', 'default@company.com', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Обновляем существующих пользователей, привязывая их к дефолтной компании
UPDATE "users" SET "companyId" = 'default-company' WHERE "companyId" IS NULL;

-- Добавляем внешний ключ для users.companyId
ALTER TABLE "users" ADD CONSTRAINT "users_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Создаем уникальный индекс для email в рамках компании
CREATE UNIQUE INDEX "users_companyId_email_key" ON "users"("companyId", "email");

-- Добавляем колонку companyId в таблицу products
ALTER TABLE "products" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие продукты, привязывая их к дефолтной компании
UPDATE "products" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для products.companyId
ALTER TABLE "products" ADD CONSTRAINT "products_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Создаем уникальный индекс для SKU в рамках компании
CREATE UNIQUE INDEX "products_companyId_sku_key" ON "products"("companyId", "sku");

-- Добавляем колонку companyId в таблицу orders
ALTER TABLE "orders" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие заказы, привязывая их к дефолтной компании
UPDATE "orders" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для orders.companyId
ALTER TABLE "orders" ADD CONSTRAINT "orders_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Создаем уникальный индекс для номера заказа в рамках компании
CREATE UNIQUE INDEX "orders_companyId_orderNumber_key" ON "orders"("companyId", "orderNumber");

-- Добавляем колонку companyId в таблицу notifications
ALTER TABLE "notifications" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие уведомления, привязывая их к дефолтной компании
UPDATE "notifications" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для notifications.companyId
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавляем колонку companyId в таблицу labels
ALTER TABLE "labels" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие этикетки, привязывая их к дефолтной компании
UPDATE "labels" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для labels.companyId
ALTER TABLE "labels" ADD CONSTRAINT "labels_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавляем колонку companyId в таблицу scan_sessions
ALTER TABLE "scan_sessions" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие сессии сканирования, привязывая их к дефолтной компании
UPDATE "scan_sessions" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для scan_sessions.companyId
ALTER TABLE "scan_sessions" ADD CONSTRAINT "scan_sessions_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавляем колонку companyId в таблицу warehouses
ALTER TABLE "warehouses" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие склады, привязывая их к дефолтной компании
UPDATE "warehouses" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для warehouses.companyId
ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавляем колонку companyId в таблицу scan_operations
ALTER TABLE "scan_operations" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие операции сканирования, привязывая их к дефолтной компании
UPDATE "scan_operations" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для scan_operations.companyId
ALTER TABLE "scan_operations" ADD CONSTRAINT "scan_operations_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавляем колонку companyId в таблицу logistics_providers
ALTER TABLE "logistics_providers" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующих логистических провайдеров, привязывая их к дефолтной компании
UPDATE "logistics_providers" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для logistics_providers.companyId
ALTER TABLE "logistics_providers" ADD CONSTRAINT "logistics_providers_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавляем колонку companyId в таблицу shipments
ALTER TABLE "shipments" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие отгрузки, привязывая их к дефолтной компании
UPDATE "shipments" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для shipments.companyId
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавляем колонку companyId в таблицу product_analytics
ALTER TABLE "product_analytics" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующую аналитику, привязывая её к дефолтной компании
UPDATE "product_analytics" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для product_analytics.companyId
ALTER TABLE "product_analytics" ADD CONSTRAINT "product_analytics_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Создаем уникальный индекс для аналитики в рамках компании
CREATE UNIQUE INDEX "product_analytics_companyId_productId_date_key" ON "product_analytics"("companyId", "productId", "date");

-- Добавляем колонку companyId в таблицу demand_forecasts
ALTER TABLE "demand_forecasts" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие прогнозы, привязывая их к дефолтной компании
UPDATE "demand_forecasts" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для demand_forecasts.companyId
ALTER TABLE "demand_forecasts" ADD CONSTRAINT "demand_forecasts_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Создаем уникальный индекс для прогнозов в рамках компании
CREATE UNIQUE INDEX "demand_forecasts_companyId_productId_forecastDate_key" ON "demand_forecasts"("companyId", "productId", "forecastDate");

-- Добавляем колонку companyId в таблицу automation_rules
ALTER TABLE "automation_rules" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие правила автоматизации, привязывая их к дефолтной компании
UPDATE "automation_rules" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для automation_rules.companyId
ALTER TABLE "automation_rules" ADD CONSTRAINT "automation_rules_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавляем колонку companyId в таблицу marketplace_integrations
ALTER TABLE "marketplace_integrations" ADD COLUMN "companyId" TEXT NOT NULL DEFAULT 'default-company';

-- Обновляем существующие интеграции, привязывая их к дефолтной компании
UPDATE "marketplace_integrations" SET "companyId" = 'default-company' WHERE "companyId" = 'default-company';

-- Добавляем внешний ключ для marketplace_integrations.companyId
ALTER TABLE "marketplace_integrations" ADD CONSTRAINT "marketplace_integrations_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Создаем индексы для производительности
CREATE INDEX "idx_users_companyId" ON "users"("companyId");
CREATE INDEX "idx_products_companyId" ON "products"("companyId");
CREATE INDEX "idx_orders_companyId" ON "orders"("companyId");
CREATE INDEX "idx_notifications_companyId" ON "notifications"("companyId");
CREATE INDEX "idx_labels_companyId" ON "labels"("companyId");
CREATE INDEX "idx_scan_sessions_companyId" ON "scan_sessions"("companyId");
CREATE INDEX "idx_warehouses_companyId" ON "warehouses"("companyId");
CREATE INDEX "idx_scan_operations_companyId" ON "scan_operations"("companyId");
CREATE INDEX "idx_logistics_providers_companyId" ON "logistics_providers"("companyId");
CREATE INDEX "idx_shipments_companyId" ON "shipments"("companyId");
CREATE INDEX "idx_product_analytics_companyId" ON "product_analytics"("companyId");
CREATE INDEX "idx_demand_forecasts_companyId" ON "demand_forecasts"("companyId");
CREATE INDEX "idx_automation_rules_companyId" ON "automation_rules"("companyId");
CREATE INDEX "idx_marketplace_integrations_companyId" ON "marketplace_integrations"("companyId");

-- Создаем составные индексы для оптимизации запросов
CREATE INDEX "idx_products_companyId_userId" ON "products"("companyId", "userId");
CREATE INDEX "idx_orders_companyId_userId" ON "orders"("companyId", "userId");
CREATE INDEX "idx_scan_sessions_companyId_userId" ON "scan_sessions"("companyId", "userId");
CREATE INDEX "idx_scan_operations_companyId_userId" ON "scan_operations"("companyId", "userId");
CREATE INDEX "idx_scan_operations_companyId_productId" ON "scan_operations"("companyId", "productId");

-- Удаляем дефолтные значения после создания всех связей
ALTER TABLE "products" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "orders" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "notifications" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "labels" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "scan_sessions" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "warehouses" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "scan_operations" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "logistics_providers" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "shipments" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "product_analytics" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "demand_forecasts" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "automation_rules" ALTER COLUMN "companyId" DROP DEFAULT;
ALTER TABLE "marketplace_integrations" ALTER COLUMN "companyId" DROP DEFAULT; 