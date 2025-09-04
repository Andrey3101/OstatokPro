-- =====================================================
-- OstatokPro - Полная миграция базы данных PostgreSQL
-- Версия: 1.0.0
-- Дата: 2024
-- Описание: Создание всех таблиц, индексов и связей
-- =====================================================

-- Включаем расширения
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- ENUMS (Перечисления)
-- =====================================================

-- Роли пользователей
CREATE TYPE user_role AS ENUM (
    'USER',
    'MODERATOR',
    'ADMIN'
);

-- Статус пользователя
CREATE TYPE user_status AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'SUSPENDED',
    'PENDING'
);

-- План подписки
CREATE TYPE subscription_plan AS ENUM (
    'FREE',
    'BASIC',
    'PRO',
    'ENTERPRISE'
);

-- Тип маркетплейса
CREATE TYPE marketplace_type AS ENUM (
    'OZON',
    'WILDBERRIES',
    'YANDEX_MARKET'
);

-- Статус интеграции
CREATE TYPE integration_status AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'ERROR',
    'PENDING'
);

-- Статус заказа
CREATE TYPE order_status AS ENUM (
    'NEW',
    'CONFIRMED',
    'PROCESSING',
    'READY_TO_SHIP',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
    'RETURNED'
);

-- Статус товара
CREATE TYPE product_status AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'OUT_OF_STOCK',
    'DISCONTINUED'
);

-- Тип уведомления
CREATE TYPE notification_type AS ENUM (
    'EMAIL',
    'SMS',
    'TELEGRAM',
    'PUSH',
    'WEBHOOK',
    'LOW_STOCK_ALERT',
    'REORDER_REMINDER',
    'SHIPMENT_DEADLINE',
    'INVENTORY_DISCREPANCY',
    'PROFIT_ALERT',
    'WAREHOUSE_ALERT',
    'SCAN_OPERATION_ALERT'
);

-- Статус уведомления
CREATE TYPE notification_status AS ENUM (
    'PENDING',
    'SENT',
    'FAILED',
    'CANCELLED'
);

-- Тип этикетки
CREATE TYPE label_type AS ENUM (
    'SHIPPING',
    'INVENTORY',
    'RECEIVING',
    'TRANSFER',
    'RETURN',
    'MARKETPLACE',
    'CUSTOM'
);

-- Формат этикетки
CREATE TYPE label_format AS ENUM (
    'A4',
    'A5',
    'A6',
    'THERMAL_80',
    'THERMAL_58',
    'THERMAL_40'
);

-- Тип штрих-кода
CREATE TYPE barcode_type AS ENUM (
    'CODE128',
    'CODE39',
    'EAN13',
    'EAN8',
    'UPC',
    'QR',
    'DATAMATRIX'
);

-- Тип принтера
CREATE TYPE printer_type AS ENUM (
    'THERMAL',
    'INKJET',
    'LASER',
    'DOT_MATRIX'
);

-- Тип сессии сканирования
CREATE TYPE scan_session_type AS ENUM (
    'INVENTORY',
    'RECEIVING',
    'SHIPPING',
    'TRANSFER'
);

-- Статус сессии сканирования
CREATE TYPE scan_session_status AS ENUM (
    'ACTIVE',
    'PAUSED',
    'COMPLETED',
    'CANCELLED'
);

-- Тип склада
CREATE TYPE warehouse_type AS ENUM (
    'MAIN',
    'BRANCH',
    'TEMPORARY',
    'FULFILLMENT'
);

-- Тип локации
CREATE TYPE location_type AS ENUM (
    'ZONE',
    'AISLE',
    'RACK',
    'SHELF',
    'BIN',
    'PALLET'
);

-- Тип операции сканирования
CREATE TYPE scan_operation_type AS ENUM (
    'RECEIVE',
    'SHIP',
    'MOVE',
    'INVENTORY',
    'ADJUSTMENT'
);

-- Тип логистики
CREATE TYPE logistics_type AS ENUM (
    'COURIER',
    'PICKUP',
    'POST',
    'EXPRESS',
    'FULFILLMENT'
);

-- Статус отгрузки
CREATE TYPE shipment_status AS ENUM (
    'PENDING',
    'SHIPPED',
    'IN_TRANSIT',
    'DELIVERED',
    'FAILED',
    'RETURNED'
);

-- Тип правила автоматизации
CREATE TYPE automation_rule_type AS ENUM (
    'LOW_STOCK',
    'REORDER',
    'PROFIT_ALERT',
    'SHIPMENT_DEADLINE',
    'INVENTORY_CHECK',
    'CUSTOM'
);

-- =====================================================
-- TABLES (Таблицы)
-- =====================================================

-- Пользователи
CREATE TABLE users (
    id VARCHAR(25) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    company_name VARCHAR(255),
    avatar TEXT,
    role user_role DEFAULT 'USER',
    status user_status DEFAULT 'ACTIVE',
    subscription subscription_plan DEFAULT 'FREE',
    email_verified BOOLEAN DEFAULT FALSE,
    telegram_connected BOOLEAN DEFAULT FALSE,
    telegram_chat_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Профили пользователей
CREATE TABLE user_profiles (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) UNIQUE NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100),
    postal_code VARCHAR(20),
    timezone VARCHAR(50),
    language VARCHAR(10) DEFAULT 'ru',
    currency VARCHAR(3) DEFAULT 'RUB',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Настройки пользователей
CREATE TABLE user_settings (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) UNIQUE NOT NULL,
    theme VARCHAR(20) DEFAULT 'light',
    notifications_enabled BOOLEAN DEFAULT TRUE,
    email_notifications BOOLEAN DEFAULT TRUE,
    telegram_notifications BOOLEAN DEFAULT FALSE,
    sms_notifications BOOLEAN DEFAULT FALSE,
    auto_backup BOOLEAN DEFAULT TRUE,
    backup_frequency VARCHAR(20) DEFAULT 'daily',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Сессии пользователей
CREATE TABLE sessions (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    token VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- История входов
CREATE TABLE login_history (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    success BOOLEAN NOT NULL,
    failure_reason VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Товары
CREATE TABLE products (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) UNIQUE NOT NULL,
    barcode VARCHAR(100),
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost_price DECIMAL(10,2),
    weight DECIMAL(8,3),
    dimensions VARCHAR(100),
    category VARCHAR(100),
    brand VARCHAR(100),
    status product_status DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Остатки товаров
CREATE TABLE inventory (
    id VARCHAR(25) PRIMARY KEY,
    product_id VARCHAR(25) NOT NULL,
    user_id VARCHAR(25) NOT NULL,
    warehouse_id VARCHAR(25),
    location_id VARCHAR(25),
    current_stock INTEGER NOT NULL DEFAULT 0,
    min_stock INTEGER DEFAULT 0,
    max_stock INTEGER,
    reserved_stock INTEGER DEFAULT 0,
    available_stock INTEGER DEFAULT 0,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL
);

-- Заказы
CREATE TABLE orders (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    order_number VARCHAR(100) UNIQUE NOT NULL,
    customer_id VARCHAR(25),
    marketplace_order_id VARCHAR(100),
    marketplace_type marketplace_type,
    status order_status DEFAULT 'NEW',
    total_amount DECIMAL(10,2) NOT NULL,
    shipping_cost DECIMAL(8,2) DEFAULT 0,
    tax_amount DECIMAL(8,2) DEFAULT 0,
    discount_amount DECIMAL(8,2) DEFAULT 0,
    notes TEXT,
    order_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    shipping_date TIMESTAMP WITH TIME ZONE,
    delivery_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Элементы заказа
CREATE TABLE order_items (
    id VARCHAR(25) PRIMARY KEY,
    order_id VARCHAR(25) NOT NULL,
    product_id VARCHAR(25) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Клиенты
CREATE TABLE customers (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100),
    postal_code VARCHAR(20),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Интеграции с маркетплейсами
CREATE TABLE marketplace_integrations (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    marketplace_type marketplace_type NOT NULL,
    api_key VARCHAR(500),
    api_secret VARCHAR(500),
    access_token VARCHAR(500),
    refresh_token VARCHAR(500),
    status integration_status DEFAULT 'PENDING',
    last_sync TIMESTAMP WITH TIME ZONE,
    sync_frequency VARCHAR(20) DEFAULT 'hourly',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Уведомления
CREATE TABLE notifications (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    type notification_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status notification_status DEFAULT 'PENDING',
    read_at TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Этикетки
CREATE TABLE labels (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    product_id VARCHAR(25),
    order_id VARCHAR(25),
    type label_type NOT NULL,
    format label_format NOT NULL,
    content TEXT NOT NULL,
    barcode_data VARCHAR(255),
    barcode_type barcode_type,
    printed BOOLEAN DEFAULT FALSE,
    printed_at TIMESTAMP WITH TIME ZONE,
    printer_id VARCHAR(25),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
);

-- Принтеры
CREATE TABLE printers (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    type printer_type NOT NULL,
    model VARCHAR(100),
    ip_address INET,
    port INTEGER,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    settings JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Сканеры
CREATE TABLE scanners (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    model VARCHAR(100),
    serial_number VARCHAR(100),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    settings JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Сессии сканирования
CREATE TABLE scan_sessions (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    warehouse_id VARCHAR(25),
    type scan_session_type NOT NULL,
    status scan_session_status DEFAULT 'ACTIVE',
    notes TEXT,
    metadata JSONB,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL
);

-- Операции сканирования
CREATE TABLE scan_operations (
    id VARCHAR(25) PRIMARY KEY,
    session_id VARCHAR(25) NOT NULL,
    product_id VARCHAR(25) NOT NULL,
    operation_type scan_operation_type NOT NULL,
    quantity INTEGER NOT NULL,
    from_location_id VARCHAR(25),
    to_location_id VARCHAR(25),
    notes TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES scan_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (from_location_id) REFERENCES locations(id) ON DELETE SET NULL,
    FOREIGN KEY (to_location_id) REFERENCES locations(id) ON DELETE SET NULL
);

-- Склады
CREATE TABLE warehouses (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100),
    postal_code VARCHAR(20),
    type warehouse_type DEFAULT 'MAIN',
    is_active BOOLEAN DEFAULT TRUE,
    settings JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Локации складов
CREATE TABLE locations (
    id VARCHAR(25) PRIMARY KEY,
    warehouse_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    type location_type NOT NULL,
    parent_location_id VARCHAR(25),
    path VARCHAR(500),
    capacity INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_location_id) REFERENCES locations(id) ON DELETE SET NULL
);

-- Логистические провайдеры
CREATE TABLE logistics_providers (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    type logistics_type NOT NULL,
    api_key VARCHAR(500),
    api_secret VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    settings JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Отгрузки
CREATE TABLE shipments (
    id VARCHAR(25) PRIMARY KEY,
    order_id VARCHAR(25) NOT NULL,
    provider_id VARCHAR(25),
    tracking_number VARCHAR(100),
    status shipment_status DEFAULT 'PENDING',
    cost DECIMAL(8,2),
    shipping_date TIMESTAMP WITH TIME ZONE,
    delivery_date TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (provider_id) REFERENCES logistics_providers(id) ON DELETE SET NULL
);

-- Правила автоматизации
CREATE TABLE automation_rules (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    name VARCHAR(255) NOT NULL,
    type automation_rule_type NOT NULL,
    conditions JSONB NOT NULL,
    actions JSONB NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Аналитика товаров
CREATE TABLE product_analytics (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    product_id VARCHAR(25) NOT NULL,
    date DATE NOT NULL,
    sales_quantity INTEGER DEFAULT 0,
    sales_revenue DECIMAL(12,2) DEFAULT 0,
    profit_margin DECIMAL(5,2),
    turnover_rate DECIMAL(5,2),
    demand_forecast INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Прогнозы спроса
CREATE TABLE demand_forecasts (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    product_id VARCHAR(25) NOT NULL,
    forecast_date DATE NOT NULL,
    predicted_demand INTEGER NOT NULL,
    confidence_level DECIMAL(3,2),
    factors JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Аналитика складов
CREATE TABLE warehouse_analytics (
    id VARCHAR(25) PRIMARY KEY,
    user_id VARCHAR(25) NOT NULL,
    warehouse_id VARCHAR(25) NOT NULL,
    date DATE NOT NULL,
    total_products INTEGER DEFAULT 0,
    total_value DECIMAL(12,2) DEFAULT 0,
    turnover_rate DECIMAL(5,2),
    space_utilization DECIMAL(5,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE
);

-- =====================================================
-- INDEXES (Индексы)
-- =====================================================

-- Индексы для пользователей
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_subscription ON users(subscription);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Индексы для товаров
CREATE INDEX idx_products_user_id ON products(user_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_category ON products(category);

-- Индексы для остатков
CREATE INDEX idx_inventory_product_id ON inventory(product_id);
CREATE INDEX idx_inventory_user_id ON inventory(user_id);
CREATE INDEX idx_inventory_warehouse_id ON inventory(warehouse_id);
CREATE INDEX idx_inventory_location_id ON inventory(location_id);
CREATE INDEX idx_inventory_current_stock ON inventory(current_stock);

-- Индексы для заказов
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_order_date ON orders(order_date);
CREATE INDEX idx_orders_marketplace_order_id ON orders(marketplace_order_id);

-- Индексы для элементов заказа
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- Индексы для клиентов
CREATE INDEX idx_customers_user_id ON customers(user_id);
CREATE INDEX idx_customers_email ON customers(email);

-- Индексы для интеграций
CREATE INDEX idx_marketplace_integrations_user_id ON marketplace_integrations(user_id);
CREATE INDEX idx_marketplace_integrations_type ON marketplace_integrations(marketplace_type);
CREATE INDEX idx_marketplace_integrations_status ON marketplace_integrations(status);

-- Индексы для уведомлений
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- Индексы для этикеток
CREATE INDEX idx_labels_user_id ON labels(user_id);
CREATE INDEX idx_labels_product_id ON labels(product_id);
CREATE INDEX idx_labels_order_id ON labels(order_id);
CREATE INDEX idx_labels_type ON labels(type);

-- Индексы для принтеров
CREATE INDEX idx_printers_user_id ON printers(user_id);
CREATE INDEX idx_printers_status ON printers(status);

-- Индексы для сканеров
CREATE INDEX idx_scanners_user_id ON scanners(user_id);
CREATE INDEX idx_scanners_status ON scanners(status);

-- Индексы для сессий сканирования
CREATE INDEX idx_scan_sessions_user_id ON scan_sessions(user_id);
CREATE INDEX idx_scan_sessions_warehouse_id ON scan_sessions(warehouse_id);
CREATE INDEX idx_scan_sessions_status ON scan_sessions(status);
CREATE INDEX idx_scan_sessions_started_at ON scan_sessions(started_at);

-- Индексы для операций сканирования
CREATE INDEX idx_scan_operations_session_id ON scan_operations(session_id);
CREATE INDEX idx_scan_operations_product_id ON scan_operations(product_id);
CREATE INDEX idx_scan_operations_type ON scan_operations(operation_type);

-- Индексы для складов
CREATE INDEX idx_warehouses_user_id ON warehouses(user_id);
CREATE INDEX idx_warehouses_type ON warehouses(type);
CREATE INDEX idx_warehouses_is_active ON warehouses(is_active);

-- Индексы для локаций
CREATE INDEX idx_locations_warehouse_id ON locations(warehouse_id);
CREATE INDEX idx_locations_type ON locations(type);
CREATE INDEX idx_locations_parent_id ON locations(parent_location_id);

-- Индексы для логистических провайдеров
CREATE INDEX idx_logistics_providers_user_id ON logistics_providers(user_id);
CREATE INDEX idx_logistics_providers_type ON logistics_providers(type);
CREATE INDEX idx_logistics_providers_is_active ON logistics_providers(is_active);

-- Индексы для отгрузок
CREATE INDEX idx_shipments_order_id ON shipments(order_id);
CREATE INDEX idx_shipments_provider_id ON shipments(provider_id);
CREATE INDEX idx_shipments_status ON shipments(status);
CREATE INDEX idx_shipments_tracking_number ON shipments(tracking_number);

-- Индексы для правил автоматизации
CREATE INDEX idx_automation_rules_user_id ON automation_rules(user_id);
CREATE INDEX idx_automation_rules_type ON automation_rules(type);
CREATE INDEX idx_automation_rules_is_active ON automation_rules(is_active);

-- Индексы для аналитики
CREATE INDEX idx_product_analytics_user_id ON product_analytics(user_id);
CREATE INDEX idx_product_analytics_product_id ON product_analytics(product_id);
CREATE INDEX idx_product_analytics_date ON product_analytics(date);

CREATE INDEX idx_demand_forecasts_user_id ON demand_forecasts(user_id);
CREATE INDEX idx_demand_forecasts_product_id ON demand_forecasts(product_id);
CREATE INDEX idx_demand_forecasts_date ON demand_forecasts(forecast_date);

CREATE INDEX idx_warehouse_analytics_user_id ON warehouse_analytics(user_id);
CREATE INDEX idx_warehouse_analytics_warehouse_id ON warehouse_analytics(warehouse_id);
CREATE INDEX idx_warehouse_analytics_date ON warehouse_analytics(date);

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

CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_warehouses_updated_at BEFORE UPDATE ON warehouses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_locations_updated_at BEFORE UPDATE ON locations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_logistics_providers_updated_at BEFORE UPDATE ON logistics_providers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shipments_updated_at BEFORE UPDATE ON shipments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_automation_rules_updated_at BEFORE UPDATE ON automation_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- VIEWS (Представления)
-- =====================================================

-- Представление для сводки по складам
CREATE VIEW warehouse_summary AS
SELECT 
    w.id,
    w.name,
    w.type,
    w.city,
    COUNT(DISTINCT l.id) as locations_count,
    COUNT(DISTINCT i.product_id) as products_count,
    SUM(i.current_stock) as total_stock,
    SUM(i.current_stock * p.price) as total_value
FROM warehouses w
LEFT JOIN locations l ON w.id = l.warehouse_id
LEFT JOIN inventory i ON w.id = i.warehouse_id
LEFT JOIN products p ON i.product_id = p.id
WHERE w.is_active = true
GROUP BY w.id, w.name, w.type, w.city;

-- Представление для активных сессий сканирования
CREATE VIEW active_scan_sessions AS
SELECT 
    ss.id,
    ss.type,
    ss.notes,
    ss.started_at,
    w.name as warehouse_name,
    u.email as user_email,
    COUNT(so.id) as operations_count
FROM scan_sessions ss
JOIN users u ON ss.user_id = u.id
LEFT JOIN warehouses w ON ss.warehouse_id = w.id
LEFT JOIN scan_operations so ON ss.id = so.session_id
WHERE ss.status = 'ACTIVE'
GROUP BY ss.id, ss.type, ss.notes, ss.started_at, w.name, u.email;

-- Представление для статистики товаров
CREATE VIEW product_statistics AS
SELECT 
    p.id,
    p.name,
    p.sku,
    p.status,
    i.current_stock,
    i.min_stock,
    i.max_stock,
    COALESCE(pa.sales_quantity, 0) as monthly_sales,
    COALESCE(pa.profit_margin, 0) as profit_margin,
    CASE 
        WHEN i.current_stock <= i.min_stock THEN 'LOW_STOCK'
        WHEN i.current_stock >= i.max_stock THEN 'OVERSTOCK'
        ELSE 'NORMAL'
    END as stock_status
FROM products p
LEFT JOIN inventory i ON p.id = i.product_id
LEFT JOIN product_analytics pa ON p.id = pa.product_id 
    AND pa.date >= CURRENT_DATE - INTERVAL '30 days';

-- =====================================================
-- INITIAL DATA (Начальные данные)
-- =====================================================

-- База данных готова к использованию
-- Пользователи и данные будут создаваться через API приложения

-- =====================================================
-- COMMENTS (Комментарии)
-- =====================================================

COMMENT ON TABLE users IS 'Пользователи системы OstatokPro';
COMMENT ON TABLE products IS 'Товары пользователей';
COMMENT ON TABLE inventory IS 'Остатки товаров на складах';
COMMENT ON TABLE orders IS 'Заказы пользователей';
COMMENT ON TABLE warehouses IS 'Склады пользователей';
COMMENT ON TABLE locations IS 'Локации на складах';
COMMENT ON TABLE scan_sessions IS 'Сессии сканирования товаров';
COMMENT ON TABLE scan_operations IS 'Операции сканирования';
COMMENT ON TABLE logistics_providers IS 'Логистические провайдеры';
COMMENT ON TABLE shipments IS 'Отгрузки товаров';
COMMENT ON TABLE automation_rules IS 'Правила автоматизации';
COMMENT ON TABLE product_analytics IS 'Аналитика товаров';
COMMENT ON TABLE demand_forecasts IS 'Прогнозы спроса';

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Миграция успешно завершена!
-- База данных готова к использованию с OstatokPro 