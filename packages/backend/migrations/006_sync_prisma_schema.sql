-- Миграция 006: Синхронизация схемы Prisma с текущей структурой
-- Дата: 2024-12-19
-- Описание: Приведение схемы Prisma в соответствие с миграциями

-- =====================================================
-- 1. Обновление ENUM типов
-- =====================================================

-- Обновляем user_role для соответствия Prisma схеме
DROP TYPE IF EXISTS user_role CASCADE;
CREATE TYPE user_role AS ENUM (
    'ADMIN',
    'MANAGER', 
    'EMPLOYEE',
    'VIEWER'
);

-- Обновляем subscription_plan для соответствия Prisma схеме
DROP TYPE IF EXISTS subscription_plan CASCADE;
CREATE TYPE subscription_plan AS ENUM (
    'FREE',
    'BASIC',
    'PREMIUM',
    'ENTERPRISE'
);

-- Обновляем notification_type для соответствия Prisma схеме
DROP TYPE IF EXISTS notification_type CASCADE;
CREATE TYPE notification_type AS ENUM (
    'EMAIL',
    'TELEGRAM',
    'SMS',
    'PUSH'
);

-- =====================================================
-- 2. Обновление таблицы users
-- =====================================================

-- Добавляем недостающие поля в таблицу users
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS name VARCHAR(255),
ADD COLUMN IF NOT EXISTS first_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS last_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS company_id VARCHAR(25),
ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS telegram_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS telegram_username VARCHAR(100),
ADD COLUMN IF NOT EXISTS telegram_connected BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS telegram_notifications_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS telegram_linked_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS telegram_link_token VARCHAR(500),
ADD COLUMN IF NOT EXISTS telegram_link_token_expires_at TIMESTAMP WITH TIME ZONE;

-- Обновляем существующие поля
ALTER TABLE users 
ALTER COLUMN role TYPE user_role USING role::user_role,
ALTER COLUMN subscription TYPE subscription_plan USING subscription::subscription_plan;

-- =====================================================
-- 3. Создание таблицы companies (если не существует)
-- =====================================================

CREATE TABLE IF NOT EXISTS companies (
    id VARCHAR(25) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    legal_name VARCHAR(255),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    timezone VARCHAR(50),
    currency VARCHAR(3),
    language VARCHAR(10),
    max_users INTEGER,
    max_products INTEGER,
    max_warehouses INTEGER,
    storage_limit_gb INTEGER,
    logo_url TEXT,
    tags JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 4. Обновление таблицы products
-- =====================================================

-- Добавляем недостающие поля в таблицу products
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS selling_price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS marketplace_commission DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS packaging_cost DECIMAL(8,2),
ADD COLUMN IF NOT EXISTS shipping_cost DECIMAL(8,2),
ADD COLUMN IF NOT EXISTS total_cost DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS recommended_price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS profit_margin DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS net_profit DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS marketplace VARCHAR(50),
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'ACTIVE';

-- =====================================================
-- 5. Обновление таблицы inventory
-- =====================================================

-- Переименовываем поля для соответствия Prisma схеме
ALTER TABLE inventory 
RENAME COLUMN current_stock TO quantity,
RENAME COLUMN min_stock TO min_quantity,
RENAME COLUMN max_stock TO max_quantity,
RENAME COLUMN reserved_stock TO reserved_quantity,
RENAME COLUMN available_stock TO available_quantity;

-- Добавляем недостающие поля
ALTER TABLE inventory 
ADD COLUMN IF NOT EXISTS unit VARCHAR(20),
ADD COLUMN IF NOT EXISTS location VARCHAR(255);

-- =====================================================
-- 6. Обновление таблицы orders
-- =====================================================

-- Добавляем недостающие поля в таблицу orders
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS external_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS marketplace VARCHAR(50),
ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'RUB',
ADD COLUMN IF NOT EXISTS customer_info JSONB,
ADD COLUMN IF NOT EXISTS items JSONB;

-- =====================================================
-- 7. Обновление таблицы marketplace_integrations
-- =====================================================

-- Переименовываем поля для соответствия Prisma схеме
ALTER TABLE marketplace_integrations 
RENAME COLUMN marketplace_type TO type;

-- Добавляем недостающие поля
ALTER TABLE marketplace_integrations 
ADD COLUMN IF NOT EXISTS name VARCHAR(255);

-- =====================================================
-- 8. Обновление таблицы scan_sessions
-- =====================================================

-- Добавляем недостающие поля в таблицу scan_sessions
ALTER TABLE scan_sessions 
ADD COLUMN IF NOT EXISTS company_id VARCHAR(25),
ADD COLUMN IF NOT EXISTS scanner_id VARCHAR(25),
ADD COLUMN IF NOT EXISTS scanned_items JSONB DEFAULT '[]';

-- =====================================================
-- 9. Создание таблицы telegram_link_history
-- =====================================================

CREATE TABLE IF NOT EXISTS telegram_link_history (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    telegram_id VARCHAR(100) NOT NULL,
    telegram_username VARCHAR(100),
    action VARCHAR(50) NOT NULL,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =====================================================
-- 10. Обновление таблицы printers
-- =====================================================

-- Добавляем недостающие поля в таблицу printers
ALTER TABLE printers 
ADD COLUMN IF NOT EXISTS settings JSONB;

-- =====================================================
-- 11. Обновление таблицы notifications
-- =====================================================

-- Добавляем недостающие поля в таблицу notifications
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS company_id VARCHAR(25),
ADD COLUMN IF NOT EXISTS data JSONB,
ADD COLUMN IF NOT EXISTS read BOOLEAN DEFAULT FALSE;

-- =====================================================
-- 12. Создание внешних ключей
-- =====================================================

-- Добавляем внешний ключ для company_id в users
ALTER TABLE users 
ADD CONSTRAINT fk_users_company_id 
FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL;

-- Добавляем внешний ключ для company_id в scan_sessions
ALTER TABLE scan_sessions 
ADD CONSTRAINT fk_scan_sessions_company_id 
FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL;

-- Добавляем внешний ключ для scanner_id в scan_sessions
ALTER TABLE scan_sessions 
ADD CONSTRAINT fk_scan_sessions_scanner_id 
FOREIGN KEY (scanner_id) REFERENCES scanners(id) ON DELETE SET NULL;

-- Добавляем внешний ключ для company_id в notifications
ALTER TABLE notifications 
ADD CONSTRAINT fk_notifications_company_id 
FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL;

-- =====================================================
-- 13. Создание индексов
-- =====================================================

-- Индексы для новых полей
CREATE INDEX IF NOT EXISTS idx_users_company_id ON users(company_id);
CREATE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id);
CREATE INDEX IF NOT EXISTS idx_users_telegram_connected ON users(telegram_connected);

CREATE INDEX IF NOT EXISTS idx_companies_status ON companies(status);
CREATE INDEX IF NOT EXISTS idx_companies_created_at ON companies(created_at);

CREATE INDEX IF NOT EXISTS idx_products_marketplace ON products(marketplace);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);

CREATE INDEX IF NOT EXISTS idx_orders_external_id ON orders(external_id);
CREATE INDEX IF NOT EXISTS idx_orders_marketplace ON orders(marketplace);

CREATE INDEX IF NOT EXISTS idx_scan_sessions_company_id ON scan_sessions(company_id);
CREATE INDEX IF NOT EXISTS idx_scan_sessions_scanner_id ON scan_sessions(scanner_id);

CREATE INDEX IF NOT EXISTS idx_telegram_link_history_user_id ON telegram_link_history(user_id);
CREATE INDEX IF NOT EXISTS idx_telegram_link_history_telegram_id ON telegram_link_history(telegram_id);
CREATE INDEX IF NOT EXISTS idx_telegram_link_history_action ON telegram_link_history(action);

CREATE INDEX IF NOT EXISTS idx_notifications_company_id ON notifications(company_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

-- =====================================================
-- 14. Обновление триггеров
-- =====================================================

-- Триггер для companies
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Триггер для telegram_link_history (только created_at, updated_at не нужен)
-- Этот триггер не нужен, так как таблица только с created_at

-- =====================================================
-- 15. Обновление представлений
-- =====================================================

-- Обновляем представление product_statistics для новых полей
DROP VIEW IF EXISTS product_statistics;
CREATE VIEW product_statistics AS
SELECT 
    p.id,
    p.name,
    p.sku,
    p.status,
    p.marketplace,
    i.quantity as current_stock,
    i.min_quantity as min_stock,
    i.max_quantity as max_stock,
    i.available_quantity as available_stock,
    i.reserved_quantity as reserved_stock,
    COALESCE(pa.sales_quantity, 0) as monthly_sales,
    COALESCE(pa.profit_margin, 0) as profit_margin,
    CASE 
        WHEN i.quantity <= i.min_quantity THEN 'LOW_STOCK'
        WHEN i.quantity >= i.max_quantity THEN 'OVERSTOCK'
        ELSE 'NORMAL'
    END as stock_status
FROM products p
LEFT JOIN inventory i ON p.id = i.product_id
LEFT JOIN product_analytics pa ON p.id = pa.product_id 
    AND pa.date >= CURRENT_DATE - INTERVAL '30 days';

-- =====================================================
-- 16. Комментарии
-- =====================================================

COMMENT ON TABLE companies IS 'Компании пользователей системы OstatokPro';
COMMENT ON TABLE telegram_link_history IS 'История связывания аккаунтов с Telegram';
COMMENT ON COLUMN users.company_id IS 'Ссылка на компанию пользователя';
COMMENT ON COLUMN users.telegram_id IS 'ID пользователя в Telegram';
COMMENT ON COLUMN users.telegram_connected IS 'Статус подключения Telegram';
COMMENT ON COLUMN products.marketplace IS 'Маркетплейс, на котором продается товар';
COMMENT ON COLUMN products.selling_price IS 'Цена продажи товара';
COMMENT ON COLUMN products.marketplace_commission IS 'Комиссия маркетплейса в процентах';
COMMENT ON COLUMN inventory.quantity IS 'Текущее количество товара на складе';
COMMENT ON COLUMN inventory.available_quantity IS 'Доступное количество для продажи';
COMMENT ON COLUMN inventory.reserved_quantity IS 'Зарезервированное количество';

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Миграция 006 успешно завершена!
-- Схема Prisma теперь синхронизирована с миграциями
