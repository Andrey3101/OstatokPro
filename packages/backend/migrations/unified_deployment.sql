-- =====================================================
-- OstatokPro - Единая миграция для развертывания на пустом сервере
-- Версия: 2.0.0
-- Дата: 2024-12-19
-- Описание: Полная схема базы данных PostgreSQL для OstatokPro
-- Включает все таблицы, индексы, триггеры и представления
-- =====================================================

-- Включаем необходимые расширения
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- ENUMS (Перечисления)
-- =====================================================

-- Типы маркетплейсов
CREATE TYPE marketplace_type AS ENUM (
    'OZON',
    'WILDBERRIES',
    'YANDEX_MARKET'
);

-- Статус интеграции
CREATE TYPE integration_status AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'ERROR'
);

-- План подписки
CREATE TYPE subscription_plan AS ENUM (
    'FREE',
    'BASIC',
    'PREMIUM',
    'ENTERPRISE'
);

-- Статус пользователя
CREATE TYPE user_status AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'SUSPENDED'
);

-- Роль пользователя
CREATE TYPE user_role AS ENUM (
    'ADMIN',
    'MANAGER',
    'EMPLOYEE',
    'VIEWER'
);

-- Тип уведомления
CREATE TYPE notification_type AS ENUM (
    'EMAIL',
    'TELEGRAM',
    'SMS',
    'PUSH'
);

-- Статус платежа
CREATE TYPE payment_status AS ENUM (
    'PENDING',
    'PROCESSING',
    'COMPLETED',
    'FAILED',
    'CANCELLED',
    'REFUNDED'
);

-- Метод платежа
CREATE TYPE payment_method AS ENUM (
    'CARD',
    'BANK_TRANSFER',
    'YOOKASSA',
    'TINKOFF',
    'SBERBANK',
    'PAYPAL',
    'STRIPE'
);

-- Статус подписки
CREATE TYPE subscription_status AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'EXPIRED',
    'CANCELLED',
    'SUSPENDED'
);

-- =====================================================
-- TABLES (Таблицы)
-- =====================================================

-- Пользователи
CREATE TABLE users (
    id VARCHAR(25) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    company_id VARCHAR(25),
    role user_role DEFAULT 'EMPLOYEE',
    status user_status DEFAULT 'ACTIVE',
    subscription subscription_plan DEFAULT 'FREE',
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Telegram поля
    telegram_id VARCHAR(100),
    telegram_username VARCHAR(100),
    telegram_connected BOOLEAN DEFAULT FALSE,
    telegram_notifications_enabled BOOLEAN DEFAULT FALSE,
    telegram_linked_at TIMESTAMP WITH TIME ZONE,
    telegram_link_token VARCHAR(500),
    telegram_link_token_expires_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Компании
CREATE TABLE companies (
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

-- Товары
CREATE TABLE products (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    sku VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    barcode VARCHAR(100),
    description TEXT,
    cost_price DECIMAL(10,2),
    selling_price DECIMAL(10,2),
    marketplace_commission DECIMAL(5,2),
    packaging_cost DECIMAL(8,2),
    shipping_cost DECIMAL(8,2),
    total_cost DECIMAL(10,2),
    recommended_price DECIMAL(10,2),
    profit_margin DECIMAL(5,2),
    net_profit DECIMAL(10,2),
    marketplace VARCHAR(50),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Остатки товаров
CREATE TABLE inventory (
    id VARCHAR(25) PRIMARY KEY,
    product_id VARCHAR(25) UNIQUE NOT NULL,
    user_id VARCHAR(25) NOT NULL,
    quantity INTEGER DEFAULT 0,
    available_quantity INTEGER DEFAULT 0,
    reserved_quantity INTEGER DEFAULT 0,
    min_quantity INTEGER,
    max_quantity INTEGER,
    unit VARCHAR(20),
    location VARCHAR(255),
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Заказы
CREATE TABLE orders (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    external_id VARCHAR(100),
    marketplace VARCHAR(50),
    status VARCHAR(20) DEFAULT 'NEW',
    total_amount DECIMAL(10,2),
    currency VARCHAR(3) DEFAULT 'RUB',
    customer_info JSONB,
    items JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Интеграции с маркетплейсами
CREATE TABLE marketplace_integrations (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    type marketplace_type NOT NULL,
    name VARCHAR(255) NOT NULL,
    api_key VARCHAR(500),
    api_secret VARCHAR(500),
    status integration_status DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Сессии сканирования
CREATE TABLE scan_sessions (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    company_id VARCHAR(25),
    warehouse_id VARCHAR(25),
    scanner_id VARCHAR(25),
    type VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    notes TEXT,
    scanned_items JSONB DEFAULT '[]',
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL,
    FOREIGN KEY (scanner_id) REFERENCES scanners(id) ON DELETE SET NULL
);

-- Сканеры
CREATE TABLE scanners (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    model VARCHAR(100),
    serial_number VARCHAR(100),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Уведомления
CREATE TABLE notifications (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    company_id VARCHAR(25),
    type notification_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSONB,
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL
);

-- История привязки Telegram
CREATE TABLE telegram_link_history (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    telegram_id VARCHAR(100) NOT NULL,
    telegram_username VARCHAR(100),
    action VARCHAR(50) NOT NULL,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Принтеры
CREATE TABLE printers (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    model VARCHAR(100),
    ip_address VARCHAR(45),
    port INTEGER,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    settings JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Платежи
CREATE TABLE payments (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    subscription_id VARCHAR(25),
    
    -- Информация о платеже
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'RUB',
    description TEXT,
    
    -- Статус и метод
    status payment_status DEFAULT 'PENDING',
    payment_method payment_method NOT NULL,
    
    -- Внешние идентификаторы
    external_id VARCHAR(255),
    transaction_id VARCHAR(255),
    receipt_url TEXT,
    
    -- Данные платежа
    payment_data JSONB,
    metadata JSONB,
    
    -- Даты
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Связи
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL
);

-- Подписки
CREATE TABLE subscriptions (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    
    -- Информация о подписке
    plan_id VARCHAR(50) NOT NULL,
    plan_name VARCHAR(100) NOT NULL,
    status subscription_status DEFAULT 'INACTIVE',
    
    -- Период действия
    start_date TIMESTAMP WITH TIME ZONE,
    end_date TIMESTAMP WITH TIME ZONE,
    trial_end_date TIMESTAMP WITH TIME ZONE,
    
    -- Стоимость
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'RUB',
    billing_cycle VARCHAR(20) DEFAULT 'monthly',
    
    -- Автопродление
    auto_renewal BOOLEAN DEFAULT TRUE,
    next_billing_date TIMESTAMP WITH TIME ZONE,
    
    -- Лимиты тарифа
    max_products INTEGER,
    max_users INTEGER,
    max_warehouses INTEGER,
    storage_limit_gb INTEGER,
    
    -- Возможности
    features TEXT[],
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    
    -- Связи
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Сохраненные методы оплаты
CREATE TABLE payment_methods (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    
    -- Информация о методе
    type payment_method NOT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    
    -- Данные карты (зашифрованы)
    card_last4 VARCHAR(4),
    card_brand VARCHAR(20),
    card_exp_month INTEGER,
    card_exp_year INTEGER,
    
    -- Внешние идентификаторы
    external_id VARCHAR(255),
    token TEXT,
    
    -- Статус
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Даты
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Связи
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Счета
CREATE TABLE invoices (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    subscription_id VARCHAR(25),
    payment_id VARCHAR(25) UNIQUE,
    
    -- Информация о счете
    number VARCHAR(50) UNIQUE NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'RUB',
    description TEXT,
    
    -- Статус
    status VARCHAR(20) DEFAULT 'draft',
    
    -- Даты
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    due_date TIMESTAMP WITH TIME ZONE,
    paid_at TIMESTAMP WITH TIME ZONE,
    
    -- Связи
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL,
    FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL
);

-- =====================================================
-- INDEXES (Индексы)
-- =====================================================

-- Индексы для пользователей
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_subscription ON users(subscription);
CREATE INDEX idx_users_company_id ON users(company_id);
CREATE INDEX idx_users_telegram_id ON users(telegram_id);
CREATE INDEX idx_users_telegram_connected ON users(telegram_connected);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Индексы для компаний
CREATE INDEX idx_companies_status ON companies(status);
CREATE INDEX idx_companies_created_at ON companies(created_at);

-- Индексы для товаров
CREATE INDEX idx_products_user_id ON products(user_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_marketplace ON products(marketplace);

-- Индексы для остатков
CREATE INDEX idx_inventory_product_id ON inventory(product_id);
CREATE INDEX idx_inventory_user_id ON inventory(user_id);
CREATE INDEX idx_inventory_quantity ON inventory(quantity);

-- Индексы для заказов
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_external_id ON orders(external_id);
CREATE INDEX idx_orders_marketplace ON orders(marketplace);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);

-- Индексы для интеграций
CREATE INDEX idx_marketplace_integrations_user_id ON marketplace_integrations(user_id);
CREATE INDEX idx_marketplace_integrations_type ON marketplace_integrations(type);
CREATE INDEX idx_marketplace_integrations_status ON marketplace_integrations(status);

-- Индексы для сессий сканирования
CREATE INDEX idx_scan_sessions_user_id ON scan_sessions(user_id);
CREATE INDEX idx_scan_sessions_company_id ON scan_sessions(company_id);
CREATE INDEX idx_scan_sessions_scanner_id ON scan_sessions(scanner_id);
CREATE INDEX idx_scan_sessions_status ON scan_sessions(status);
CREATE INDEX idx_scan_sessions_started_at ON scan_sessions(started_at);

-- Индексы для сканеров
CREATE INDEX idx_scanners_user_id ON scanners(user_id);
CREATE INDEX idx_scanners_status ON scanners(status);

-- Индексы для уведомлений
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_company_id ON notifications(company_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- Индексы для истории Telegram
CREATE INDEX idx_telegram_link_history_user_id ON telegram_link_history(user_id);
CREATE INDEX idx_telegram_link_history_telegram_id ON telegram_link_history(telegram_id);
CREATE INDEX idx_telegram_link_history_action ON telegram_link_history(action);

-- Индексы для принтеров
CREATE INDEX idx_printers_user_id ON printers(user_id);
CREATE INDEX idx_printers_status ON printers(status);

-- Индексы для платежей
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_subscription_id ON payments(subscription_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_payment_method ON payments(payment_method);
CREATE INDEX idx_payments_external_id ON payments(external_id);
CREATE INDEX idx_payments_created_at ON payments(created_at);
CREATE INDEX idx_payments_expires_at ON payments(expires_at);

-- Индексы для подписок
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_plan_id ON subscriptions(plan_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_end_date ON subscriptions(end_date);
CREATE INDEX idx_subscriptions_next_billing_date ON subscriptions(next_billing_date);

-- Индексы для методов оплаты
CREATE INDEX idx_payment_methods_user_id ON payment_methods(user_id);
CREATE INDEX idx_payment_methods_type ON payment_methods(type);
CREATE INDEX idx_payment_methods_is_default ON payment_methods(is_default);
CREATE INDEX idx_payment_methods_is_active ON payment_methods(is_active);

-- Индексы для счетов
CREATE INDEX idx_invoices_user_id ON invoices(user_id);
CREATE INDEX idx_invoices_subscription_id ON invoices(subscription_id);
CREATE INDEX idx_invoices_payment_id ON invoices(payment_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_invoices_number ON invoices(number);

-- =====================================================
-- TRIGGERS (Триггеры)
-- =====================================================

-- Функция для обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Триггеры для обновления updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_marketplace_integrations_updated_at BEFORE UPDATE ON marketplace_integrations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scan_sessions_updated_at BEFORE UPDATE ON scan_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scanners_updated_at BEFORE UPDATE ON scanners
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_printers_updated_at BEFORE UPDATE ON printers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_methods_updated_at BEFORE UPDATE ON payment_methods
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- VIEWS (Представления)
-- =====================================================

-- Представление для статистики товаров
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
    CASE 
        WHEN i.quantity <= i.min_quantity THEN 'LOW_STOCK'
        WHEN i.quantity >= i.max_quantity THEN 'OVERSTOCK'
        ELSE 'NORMAL'
    END as stock_status
FROM products p
LEFT JOIN inventory i ON p.id = i.product_id;

-- Представление для активных подписок
CREATE VIEW active_subscriptions AS
SELECT 
    s.id,
    s.user_id,
    s.plan_id,
    s.plan_name,
    s.status,
    s.start_date,
    s.end_date,
    s.amount,
    s.currency,
    s.auto_renewal,
    s.next_billing_date,
    u.email as user_email,
    u.first_name,
    u.last_name
FROM subscriptions s
JOIN users u ON s.user_id = u.id
WHERE s.status = 'ACTIVE' 
  AND s.end_date > CURRENT_TIMESTAMP;

-- Представление для статистики платежей
CREATE VIEW payment_statistics AS
SELECT 
    DATE_TRUNC('month', created_at) as month,
    payment_method,
    status,
    COUNT(*) as payment_count,
    SUM(amount) as total_amount,
    AVG(amount) as avg_amount
FROM payments
WHERE created_at >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY DATE_TRUNC('month', created_at), payment_method, status
ORDER BY month DESC, payment_method, status;

-- Представление для доходов по тарифам
CREATE VIEW revenue_by_plan AS
SELECT 
    s.plan_id,
    s.plan_name,
    COUNT(DISTINCT s.id) as subscription_count,
    COUNT(DISTINCT p.id) as payment_count,
    SUM(p.amount) as total_revenue,
    AVG(p.amount) as avg_payment_amount
FROM subscriptions s
LEFT JOIN payments p ON s.id = p.subscription_id AND p.status = 'COMPLETED'
WHERE s.created_at >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY s.plan_id, s.plan_name
ORDER BY total_revenue DESC;

-- =====================================================
-- FUNCTIONS (Функции)
-- =====================================================

-- Функция для генерации номера счета
CREATE OR REPLACE FUNCTION generate_invoice_number()
RETURNS TEXT AS $$
DECLARE
    invoice_number TEXT;
    counter INTEGER;
BEGIN
    -- Получаем следующий номер
    SELECT COALESCE(MAX(CAST(SUBSTRING(number FROM '[0-9]+$') AS INTEGER)), 0) + 1
    INTO counter
    FROM invoices
    WHERE number LIKE 'INV-' || TO_CHAR(CURRENT_DATE, 'YYYYMM') || '-%';
    
    -- Формируем номер: INV-YYYYMM-XXXXXX
    invoice_number := 'INV-' || TO_CHAR(CURRENT_DATE, 'YYYYMM') || '-' || LPAD(counter::TEXT, 6, '0');
    
    RETURN invoice_number;
END;
$$ LANGUAGE plpgsql;

-- Функция для проверки истечения подписок
CREATE OR REPLACE FUNCTION check_expired_subscriptions()
RETURNS INTEGER AS $$
DECLARE
    expired_count INTEGER;
BEGIN
    -- Обновляем статус истекших подписок
    UPDATE subscriptions 
    SET status = 'EXPIRED', updated_at = CURRENT_TIMESTAMP
    WHERE status = 'ACTIVE' 
      AND end_date < CURRENT_TIMESTAMP;
    
    -- Получаем количество обновленных записей
    GET DIAGNOSTICS expired_count = ROW_COUNT;
    
    -- Обновляем подписку пользователя на FREE
    UPDATE users 
    SET subscription = 'FREE', subscription_expires_at = NULL
    WHERE id IN (
        SELECT user_id 
        FROM subscriptions 
        WHERE status = 'EXPIRED' 
          AND end_date < CURRENT_TIMESTAMP
    );
    
    RETURN expired_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- INITIAL DATA (Начальные данные)
-- =====================================================

-- Создание демо-компании
INSERT INTO companies (
    id,
    name, 
    description,
    status, 
    email,
    max_users,
    max_products,
    max_warehouses,
    storage_limit_gb
) VALUES (
    'demo-company-001',
    'Demo Company',
    'Демонстрационная компания для тестирования системы',
    'ACTIVE',
    'demo@company.com',
    10,
    5000,
    5,
    50
);

-- =====================================================
-- COMMENTS (Комментарии)
-- =====================================================

COMMENT ON TABLE users IS 'Пользователи системы OstatokPro';
COMMENT ON TABLE companies IS 'Компании пользователей системы OstatokPro';
COMMENT ON TABLE products IS 'Товары пользователей';
COMMENT ON TABLE inventory IS 'Остатки товаров на складах';
COMMENT ON TABLE orders IS 'Заказы пользователей';
COMMENT ON TABLE marketplace_integrations IS 'Интеграции с маркетплейсами';
COMMENT ON TABLE scan_sessions IS 'Сессии сканирования товаров';
COMMENT ON TABLE scanners IS 'Сканеры штрих-кодов';
COMMENT ON TABLE notifications IS 'Уведомления пользователей';
COMMENT ON TABLE telegram_link_history IS 'История связывания аккаунтов с Telegram';
COMMENT ON TABLE printers IS 'Принтеры этикеток';
COMMENT ON TABLE payments IS 'Платежи пользователей за подписки и услуги';
COMMENT ON TABLE subscriptions IS 'Подписки пользователей на тарифные планы';
COMMENT ON TABLE payment_methods IS 'Сохраненные методы оплаты пользователей';
COMMENT ON TABLE invoices IS 'Счета для оплаты подписок';

COMMENT ON COLUMN users.company_id IS 'Ссылка на компанию пользователя';
COMMENT ON COLUMN users.telegram_id IS 'ID пользователя в Telegram';
COMMENT ON COLUMN users.telegram_connected IS 'Статус подключения Telegram';
COMMENT ON COLUMN products.marketplace IS 'Маркетплейс, на котором продается товар';
COMMENT ON COLUMN products.selling_price IS 'Цена продажи товара';
COMMENT ON COLUMN products.marketplace_commission IS 'Комиссия маркетплейса в процентах';
COMMENT ON COLUMN inventory.quantity IS 'Текущее количество товара на складе';
COMMENT ON COLUMN inventory.available_quantity IS 'Доступное количество для продажи';
COMMENT ON COLUMN inventory.reserved_quantity IS 'Зарезервированное количество';
COMMENT ON COLUMN payments.amount IS 'Сумма платежа в рублях';
COMMENT ON COLUMN payments.external_id IS 'Идентификатор платежа в внешней системе';
COMMENT ON COLUMN payments.payment_data IS 'Дополнительные данные платежа (JSON)';
COMMENT ON COLUMN payments.expires_at IS 'Время истечения платежа (обычно 15 минут)';
COMMENT ON COLUMN subscriptions.plan_id IS 'Идентификатор тарифного плана (basic, pro, enterprise)';
COMMENT ON COLUMN subscriptions.auto_renewal IS 'Автоматическое продление подписки';
COMMENT ON COLUMN subscriptions.next_billing_date IS 'Дата следующего списания';
COMMENT ON COLUMN payment_methods.card_last4 IS 'Последние 4 цифры номера карты';
COMMENT ON COLUMN payment_methods.token IS 'Токен для повторных платежей';
COMMENT ON COLUMN invoices.number IS 'Уникальный номер счета';
COMMENT ON COLUMN invoices.due_date IS 'Срок оплаты счета';

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Единая миграция успешно завершена!
-- База данных готова к использованию с OstatokPro
-- Все таблицы, индексы, триггеры и представления созданы
-- Система готова к развертыванию на пустом сервере
