-- Миграция 002: Добавление архитектуры компаний и их настроек
-- Дата: $(date)
-- Описание: Создание сущности Company и связанных таблиц для многопользовательской системы

-- =====================================================
-- 1. Создание ENUM типов
-- =====================================================

-- Тип компании
CREATE TYPE company_type AS ENUM (
    'individual',      -- ИП
    'llc',            -- ООО
    'jsc',            -- АО
    'partnership',     -- Партнерство
    'other'           -- Другое
);

-- Статус компании
CREATE TYPE company_status AS ENUM (
    'active',         -- Активна
    'suspended',      -- Приостановлена
    'inactive',       -- Неактивна
    'pending',        -- Ожидает активации
    'blocked'         -- Заблокирована
);

-- Тип интеграции
CREATE TYPE integration_type AS ENUM (
    'ozon',           -- Ozon
    'wildberries',    -- Wildberries
    'yandex_market',  -- Яндекс.Маркет
    'avito',          -- Авито
    'aliexpress',     -- AliExpress
    'custom'          -- Кастомная интеграция
);

-- Статус интеграции
CREATE TYPE integration_status AS ENUM (
    'active',         -- Активна
    'inactive',       -- Неактивна
    'error',          -- Ошибка
    'syncing',        -- Синхронизация
    'maintenance'     -- Техобслуживание
);

-- =====================================================
-- 2. Создание таблиц
-- =====================================================

-- Таблица компаний
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    legal_name VARCHAR(500),
    company_type company_type NOT NULL DEFAULT 'llc',
    status company_status NOT NULL DEFAULT 'pending',
    
    -- Юридическая информация
    inn VARCHAR(12),
    kpp VARCHAR(9),
    ogrn VARCHAR(15),
    legal_address TEXT,
    actual_address TEXT,
    
    -- Контактная информация
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    
    -- Банковская информация
    bank_name VARCHAR(255),
    bank_account VARCHAR(20),
    bik VARCHAR(9),
    correspondent_account VARCHAR(20),
    
    -- Настройки
    timezone VARCHAR(50) DEFAULT 'Europe/Moscow',
    currency VARCHAR(3) DEFAULT 'RUB',
    language VARCHAR(5) DEFAULT 'ru',
    
    -- Лимиты и квоты
    max_users INTEGER DEFAULT 5,
    max_products INTEGER DEFAULT 1000,
    max_warehouses INTEGER DEFAULT 3,
    storage_limit_gb INTEGER DEFAULT 10,
    
    -- Метаданные
    logo_url VARCHAR(500),
    description TEXT,
    tags TEXT[],
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    updated_by UUID REFERENCES users(id),
    
    -- Индексы
    CONSTRAINT companies_name_unique UNIQUE(name),
    CONSTRAINT companies_inn_unique UNIQUE(inn),
    CONSTRAINT companies_email_unique UNIQUE(email)
);

-- Профиль компании
CREATE TABLE company_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    
    -- Основная информация
    industry VARCHAR(100),
    business_model VARCHAR(100),
    target_audience TEXT,
    
    -- Статистика
    founded_year INTEGER,
    employee_count INTEGER,
    annual_revenue DECIMAL(15,2),
    
    -- География
    regions TEXT[],
    countries TEXT[],
    
    -- Специализация
    main_categories TEXT[],
    specializations TEXT[],
    
    -- Дополнительно
    achievements TEXT[],
    certifications TEXT[],
    partnerships TEXT[],
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT company_profiles_company_unique UNIQUE(company_id)
);

-- Настройки компании
CREATE TABLE company_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    
    -- Основные настройки
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT,
    setting_type VARCHAR(50) DEFAULT 'string', -- string, number, boolean, json
    is_encrypted BOOLEAN DEFAULT FALSE,
    
    -- Метаданные
    description TEXT,
    category VARCHAR(100) DEFAULT 'general',
    is_required BOOLEAN DEFAULT FALSE,
    is_editable BOOLEAN DEFAULT TRUE,
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    updated_by UUID REFERENCES users(id),
    
    -- Ограничения
    CONSTRAINT company_settings_key_unique UNIQUE(company_id, setting_key)
);

-- Интеграции компании
CREATE TABLE company_integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    
    -- Основная информация
    integration_type integration_type NOT NULL,
    integration_name VARCHAR(255) NOT NULL,
    status integration_status NOT NULL DEFAULT 'inactive',
    
    -- API настройки
    api_key VARCHAR(500),
    api_secret VARCHAR(500),
    api_url VARCHAR(500),
    access_token VARCHAR(1000),
    refresh_token VARCHAR(1000),
    
    -- Настройки синхронизации
    sync_enabled BOOLEAN DEFAULT FALSE,
    sync_interval_minutes INTEGER DEFAULT 60,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    next_sync_at TIMESTAMP WITH TIME ZONE,
    
    -- Лимиты API
    rate_limit_per_hour INTEGER,
    rate_limit_per_day INTEGER,
    current_usage_hour INTEGER DEFAULT 0,
    current_usage_day INTEGER DEFAULT 0,
    
    -- Метаданные
    description TEXT,
    webhook_url VARCHAR(500),
    callback_url VARCHAR(500),
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    updated_by UUID REFERENCES users(id),
    
    -- Ограничения
    CONSTRAINT company_integrations_type_unique UNIQUE(company_id, integration_type)
);

-- Подписки и тарифы
CREATE TABLE company_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    
    -- Тарифная информация
    plan_name VARCHAR(100) NOT NULL, -- free, basic, pro, business, enterprise
    plan_version VARCHAR(20) DEFAULT '1.0',
    
    -- Стоимость
    monthly_price DECIMAL(10,2),
    yearly_price DECIMAL(10,2),
    currency VARCHAR(3) DEFAULT 'RUB',
    
    -- Период действия
    start_date DATE NOT NULL,
    end_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    auto_renewal BOOLEAN DEFAULT TRUE,
    
    -- Лимиты тарифа
    max_users INTEGER,
    max_products INTEGER,
    max_warehouses INTEGER,
    storage_limit_gb INTEGER,
    api_calls_per_month INTEGER,
    
    -- Дополнительные возможности
    features TEXT[],
    addons TEXT[],
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    updated_by UUID REFERENCES users(id)
);

-- =====================================================
-- 3. Обновление существующих таблиц
-- =====================================================

-- Добавление company_id в таблицу users
ALTER TABLE users ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE users ADD COLUMN role_in_company VARCHAR(50) DEFAULT 'user'; -- owner, admin, manager, user

-- Добавление company_id в другие таблицы
ALTER TABLE warehouses ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE products ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE customers ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE orders ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE inventory ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE scan_sessions ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE logistics_providers ADD COLUMN company_id UUID REFERENCES companies(id);
ALTER TABLE automation_rules ADD COLUMN company_id UUID REFERENCES companies(id);

-- =====================================================
-- 4. Создание индексов
-- =====================================================

-- Основные индексы
CREATE INDEX idx_companies_status ON companies(status);
CREATE INDEX idx_companies_type ON companies(company_type);
CREATE INDEX idx_companies_created_at ON companies(created_at);

CREATE INDEX idx_company_settings_key ON company_settings(setting_key);
CREATE INDEX idx_company_settings_category ON company_settings(category);

CREATE INDEX idx_company_integrations_type ON company_integrations(integration_type);
CREATE INDEX idx_company_integrations_status ON company_integrations(status);

CREATE INDEX idx_company_subscriptions_plan ON company_subscriptions(plan_name);
CREATE INDEX idx_company_subscriptions_active ON company_subscriptions(is_active);

-- Индексы для связей
CREATE INDEX idx_users_company ON users(company_id);
CREATE INDEX idx_warehouses_company ON warehouses(company_id);
CREATE INDEX idx_products_company ON products(company_id);
CREATE INDEX idx_customers_company ON customers(company_id);
CREATE INDEX idx_orders_company ON orders(company_id);
CREATE INDEX idx_inventory_company ON inventory(company_id);

-- =====================================================
-- 5. Создание триггеров
-- =====================================================

-- Триггер для обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Применение триггера к новым таблицам
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_company_profiles_updated_at BEFORE UPDATE ON company_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_company_settings_updated_at BEFORE UPDATE ON company_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_company_integrations_updated_at BEFORE UPDATE ON company_integrations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_company_subscriptions_updated_at BEFORE UPDATE ON company_subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 6. Создание представлений
-- =====================================================

-- Представление для сводки по компании
CREATE VIEW company_summary AS
SELECT 
    c.id,
    c.name,
    c.status,
    c.company_type,
    c.created_at,
    c.max_users,
    c.max_products,
    c.max_warehouses,
    c.storage_limit_gb,
    
    -- Статистика пользователей
    COUNT(DISTINCT u.id) as current_users,
    
    -- Статистика продуктов
    COUNT(DISTINCT p.id) as current_products,
    
    -- Статистика складов
    COUNT(DISTINCT w.id) as current_warehouses,
    
    -- Активная подписка
    cs.plan_name as current_plan,
    cs.monthly_price as current_price,
    cs.end_date as subscription_end
    
FROM companies c
LEFT JOIN users u ON c.id = u.company_id
LEFT JOIN products p ON c.id = p.company_id
LEFT JOIN warehouses w ON c.id = w.company_id
LEFT JOIN company_subscriptions cs ON c.id = cs.company_id AND cs.is_active = TRUE
GROUP BY c.id, cs.plan_name, cs.monthly_price, cs.end_date;

-- Представление для настроек компании
CREATE VIEW company_settings_view AS
SELECT 
    c.id as company_id,
    c.name as company_name,
    cs.setting_key,
    cs.setting_value,
    cs.setting_type,
    cs.category,
    cs.description,
    cs.is_required,
    cs.is_editable
FROM companies c
JOIN company_settings cs ON c.id = cs.company_id
ORDER BY c.name, cs.category, cs.setting_key;

-- =====================================================
-- 7. Вставка начальных данных
-- =====================================================

-- Создание демо-компании
INSERT INTO companies (
    name, 
    legal_name, 
    company_type, 
    status, 
    inn, 
    description,
    max_users,
    max_products,
    max_warehouses,
    storage_limit_gb
) VALUES (
    'Demo Company',
    'ООО "Демо Компания"',
    'llc',
    'active',
    '1234567890',
    'Демонстрационная компания для тестирования системы',
    10,
    5000,
    5,
    50
);

-- Получение ID демо-компании
DO $$
DECLARE
    demo_company_id UUID;
BEGIN
    SELECT id INTO demo_company_id FROM companies WHERE name = 'Demo Company';
    
    -- Создание базовых настроек для демо-компании
    INSERT INTO company_settings (company_id, setting_key, setting_value, setting_type, category, description) VALUES
        (demo_company_id, 'email_notifications_enabled', 'true', 'boolean', 'notifications', 'Включить email уведомления'),
        (demo_company_id, 'telegram_notifications_enabled', 'true', 'boolean', 'notifications', 'Включить Telegram уведомления'),
        (demo_company_id, 'auto_sync_interval', '60', 'number', 'sync', 'Интервал автоматической синхронизации (минуты)'),
        (demo_company_id, 'default_warehouse', '', 'string', 'warehouse', 'ID склада по умолчанию'),
        (demo_company_id, 'currency_format', 'RUB', 'string', 'localization', 'Формат валюты'),
        (demo_company_id, 'date_format', 'DD.MM.YYYY', 'string', 'localization', 'Формат даты'),
        (demo_company_id, 'time_format', '24', 'string', 'localization', '24-часовой формат времени'),
        (demo_company_id, 'language', 'ru', 'string', 'localization', 'Язык интерфейса'),
        (demo_company_id, 'timezone', 'Europe/Moscow', 'string', 'localization', 'Часовой пояс'),
        (demo_company_id, 'max_file_size_mb', '10', 'number', 'files', 'Максимальный размер файла (МБ)'),
        (demo_company_id, 'allowed_file_types', 'jpg,jpeg,png,pdf,doc,docx,xls,xlsx', 'string', 'files', 'Разрешенные типы файлов'),
        (demo_company_id, 'backup_enabled', 'true', 'boolean', 'backup', 'Включить автоматическое резервное копирование'),
        (demo_company_id, 'backup_retention_days', '30', 'number', 'backup', 'Хранить резервные копии (дни)'),
        (demo_company_id, 'api_rate_limit', '1000', 'number', 'api', 'Лимит API запросов в час'),
        (demo_company_id, 'webhook_enabled', 'false', 'boolean', 'webhooks', 'Включить webhook уведомления'),
        (demo_company_id, 'webhook_url', '', 'string', 'webhooks', 'URL для webhook уведомлений'),
        (demo_company_id, 'analytics_enabled', 'true', 'boolean', 'analytics', 'Включить аналитику'),
        (demo_company_id, 'analytics_retention_days', '365', 'number', 'analytics', 'Хранить данные аналитики (дни)'),
        (demo_company_id, 'audit_log_enabled', 'true', 'boolean', 'audit', 'Включить журнал аудита'),
        (demo_company_id, 'audit_log_retention_days', '90', 'number', 'audit', 'Хранить журнал аудита (дни)');
    
    -- Создание базовой подписки
    INSERT INTO company_subscriptions (
        company_id, 
        plan_name, 
        plan_version, 
        monthly_price, 
        yearly_price, 
        start_date, 
        end_date,
        max_users,
        max_products,
        max_warehouses,
        storage_limit_gb,
        features
    ) VALUES (
        demo_company_id,
        'pro',
        '1.0',
        2999.00,
        29990.00,
        CURRENT_DATE,
        CURRENT_DATE + INTERVAL '1 year',
        10,
        5000,
        5,
        50,
        ARRAY['wms', 'analytics', 'automation', 'api', 'mobile_app', 'integrations']
    );
    
    -- Создание профиля компании
    INSERT INTO company_profiles (
        company_id,
        industry,
        business_model,
        target_audience,
        founded_year,
        employee_count,
        regions,
        main_categories
    ) VALUES (
        demo_company_id,
        'Электронная коммерция',
        'B2C',
        'Потребители товаров для дома и сада',
        2020,
        25,
        ARRAY['Москва', 'Санкт-Петербург', 'Екатеринбург'],
        ARRAY['Дом и сад', 'Электроника', 'Одежда']
    );
END $$;

-- =====================================================
-- 8. Создание RLS (Row Level Security) политик
-- =====================================================

-- Включение RLS для таблиц
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_subscriptions ENABLE ROW LEVEL SECURITY;

-- Политика для компаний (пользователи видят только свою компанию)
CREATE POLICY companies_select_policy ON companies
    FOR SELECT USING (id IN (
        SELECT company_id FROM users WHERE id = current_setting('app.current_user_id')::UUID
    ));

CREATE POLICY companies_insert_policy ON companies
    FOR INSERT WITH CHECK (true); -- Только создатели могут создавать компании

CREATE POLICY companies_update_policy ON companies
    FOR UPDATE USING (id IN (
        SELECT company_id FROM users WHERE id = current_setting('app.current_user_id')::UUID
        AND role_in_company IN ('owner', 'admin')
    ));

-- Политика для настроек компании
CREATE POLICY company_settings_policy ON company_settings
    FOR ALL USING (company_id IN (
        SELECT company_id FROM users WHERE id = current_setting('app.current_user_id')::UUID
    ));

-- Политика для интеграций компании
CREATE POLICY company_integrations_policy ON company_integrations
    FOR ALL USING (company_id IN (
        SELECT company_id FROM users WHERE id = current_setting('app.current_user_id')::UUID
    ));

-- Политика для подписок компании
CREATE POLICY company_subscriptions_policy ON company_subscriptions
    FOR ALL USING (company_id IN (
        SELECT company_id FROM users WHERE id = current_setting('app.current_user_id')::UUID
    ));

-- =====================================================
-- 9. Создание функций для работы с настройками
-- =====================================================

-- Функция для получения настройки компании
CREATE OR REPLACE FUNCTION get_company_setting(
    p_company_id UUID,
    p_setting_key TEXT,
    p_default_value TEXT DEFAULT NULL
)
RETURNS TEXT AS $$
DECLARE
    v_setting_value TEXT;
BEGIN
    SELECT setting_value INTO v_setting_value
    FROM company_settings
    WHERE company_id = p_company_id AND setting_key = p_setting_key;
    
    RETURN COALESCE(v_setting_value, p_default_value);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функция для установки настройки компании
CREATE OR REPLACE FUNCTION set_company_setting(
    p_company_id UUID,
    p_setting_key TEXT,
    p_setting_value TEXT,
    p_setting_type TEXT DEFAULT 'string',
    p_category TEXT DEFAULT 'general',
    p_description TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
    INSERT INTO company_settings (
        company_id, setting_key, setting_value, setting_type, category, description
    ) VALUES (
        p_company_id, p_setting_key, p_setting_value, p_setting_type, p_category, p_description
    )
    ON CONFLICT (company_id, setting_key)
    DO UPDATE SET
        setting_value = EXCLUDED.setting_value,
        setting_type = EXCLUDED.setting_type,
        category = EXCLUDED.category,
        description = EXCLUDED.description,
        updated_at = CURRENT_TIMESTAMP,
        updated_by = current_setting('app.current_user_id')::UUID;
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 10. Комментарии к таблицам
-- =====================================================

COMMENT ON TABLE companies IS 'Таблица компаний - основная сущность для многопользовательской системы';
COMMENT ON TABLE company_profiles IS 'Профили компаний с дополнительной информацией';
COMMENT ON TABLE company_settings IS 'Настройки компаний - гибкая система конфигурации';
COMMENT ON TABLE company_integrations IS 'Интеграции компаний с внешними сервисами';
COMMENT ON TABLE company_subscriptions IS 'Подписки и тарифные планы компаний';

COMMENT ON COLUMN companies.max_users IS 'Максимальное количество пользователей в компании';
COMMENT ON COLUMN companies.max_products IS 'Максимальное количество продуктов';
COMMENT ON COLUMN companies.max_warehouses IS 'Максимальное количество складов';
COMMENT ON COLUMN companies.storage_limit_gb IS 'Лимит хранилища в гигабайтах';

COMMENT ON COLUMN company_settings.setting_key IS 'Ключ настройки (например: email_notifications_enabled)';
COMMENT ON COLUMN company_settings.setting_value IS 'Значение настройки';
COMMENT ON COLUMN company_settings.setting_type IS 'Тип значения: string, number, boolean, json';
COMMENT ON COLUMN company_settings.is_encrypted IS 'Требуется ли шифрование значения';

-- =====================================================
-- Миграция завершена
-- =====================================================

-- Проверка создания таблиц
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'company%'
ORDER BY table_name;

-- Проверка создания представлений
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'company%'
AND table_type = 'VIEW'
ORDER BY table_name; 