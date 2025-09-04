-- Миграция 003: Расширение профиля компании и улучшение ролевой модели
-- Дата: $(date)
-- Описание: Добавление расширенных настроек профиля, ролевой модели и поддержки самозанятых

-- =====================================================
-- 1. Обновление ENUM типов
-- =====================================================

-- Расширенная ролевая модель
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'super_admin';    -- Супер-администратор системы
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'company_owner';  -- Владелец компании
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'company_admin';  -- Администратор компании
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'manager';        -- Менеджер
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'operator';       -- Оператор
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'viewer';         -- Просмотрщик

-- Статусы профиля компании
CREATE TYPE company_profile_status AS ENUM (
    'basic',          -- Базовый профиль
    'verified',       -- Проверенный профиль
    'premium',        -- Премиум профиль
    'enterprise'      -- Корпоративный профиль
);

-- Типы бизнес-моделей
CREATE TYPE business_model_type AS ENUM (
    'b2b',            -- B2B (бизнес для бизнеса)
    'b2c',            -- B2C (бизнес для потребителей)
    'b2g',            -- B2G (бизнес для государства)
    'marketplace',    -- Маркетплейс
    'dropshipping',   -- Дропшиппинг
    'wholesale',      -- Оптовая торговля
    'retail',         -- Розничная торговля
    'service',        -- Услуги
    'manufacturing',  -- Производство
    'mixed'           -- Смешанная модель
);

-- Типы самозанятых
CREATE TYPE self_employed_type AS ENUM (
    'handmade',       -- Ручная работа (хендмейд)
    'resale',         -- Перепродажа
    'digital',        -- Цифровые товары
    'service',        -- Услуги
    'consulting',     -- Консультации
    'education',      -- Образование
    'creative',       -- Творческие услуги
    'logistics',      -- Логистика
    'other'           -- Другое
);

-- Статусы верификации самозанятых
CREATE TYPE self_employed_verification_status AS ENUM (
    'pending',        -- Ожидает проверки
    'verified',       -- Проверен
    'rejected',       -- Отклонен
    'suspended'       -- Приостановлен
);

-- =====================================================
-- 2. Обновление таблицы компаний
-- =====================================================

-- Добавление новых полей в таблицу компаний
ALTER TABLE companies ADD COLUMN IF NOT EXISTS profile_status company_profile_status DEFAULT 'basic';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS business_model business_model_type DEFAULT 'b2c';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS tax_system VARCHAR(50); -- УСН, ОСН, ЕНВД, Самозанятый
ALTER TABLE companies ADD COLUMN IF NOT EXISTS registration_date DATE;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS license_number VARCHAR(100);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS insurance_policy VARCHAR(100);

-- Добавление полей для самозанятых
ALTER TABLE companies ADD COLUMN IF NOT EXISTS is_self_employed BOOLEAN DEFAULT FALSE;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS self_employed_type self_employed_type;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS self_employed_verification_status self_employed_verification_status DEFAULT 'pending';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS self_employed_registration_number VARCHAR(50); -- Номер регистрации самозанятого
ALTER TABLE companies ADD COLUMN IF NOT EXISTS self_employed_registration_date DATE;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS self_employed_tax_rate DECIMAL(5,2) DEFAULT 4.0; -- Ставка налога для самозанятых
ALTER TABLE companies ADD COLUMN IF NOT EXISTS self_employed_income_limit DECIMAL(15,2) DEFAULT 2400000.00; -- Лимит дохода (2.4 млн в год)

-- Обновление лимитов по умолчанию в зависимости от типа компании
UPDATE companies 
SET max_users = CASE 
    WHEN company_type = 'individual' THEN 3
    WHEN company_type = 'llc' THEN 10
    WHEN company_type = 'jsc' THEN 15
    ELSE 5
END,
max_products = CASE 
    WHEN company_type = 'individual' THEN 500
    WHEN company_type = 'llc' THEN 2000
    WHEN company_type = 'jsc' THEN 5000
    ELSE 1000
END,
max_warehouses = CASE 
    WHEN company_type = 'individual' THEN 2
    WHEN company_type = 'llc' THEN 5
    WHEN company_type = 'jsc' THEN 10
    ELSE 3
END,
storage_limit_gb = CASE 
    WHEN company_type = 'individual' THEN 5
    WHEN company_type = 'llc' THEN 20
    WHEN company_type = 'jsc' THEN 50
    ELSE 10
END
WHERE profile_status = 'basic';

-- Специальные лимиты для самозанятых
UPDATE companies 
SET max_users = 1,
    max_products = 200,
    max_warehouses = 1,
    storage_limit_gb = 2
WHERE is_self_employed = TRUE;

-- =====================================================
-- 3. Расширение профиля компании
-- =====================================================

-- Добавление новых полей в профиль компании
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS profile_status company_profile_status DEFAULT 'basic';
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS business_model business_model_type DEFAULT 'b2c';

-- Добавление финансовой информации
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS monthly_revenue DECIMAL(15,2);
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS profit_margin DECIMAL(5,2);
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS tax_rate DECIMAL(5,2);

-- Добавление операционной информации
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS working_hours JSONB;
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS delivery_zones TEXT[];
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS payment_methods TEXT[];
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS shipping_methods TEXT[];

-- Добавление маркетинговой информации
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS marketing_channels TEXT[];
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS social_media JSONB;
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS brand_guidelines TEXT;
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS target_markets TEXT[];

-- Добавление технической информации
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS tech_stack TEXT[];
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS integrations_used TEXT[];
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS api_usage JSONB;
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS automation_level VARCHAR(50);

-- Добавление полей для самозанятых
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS self_employed_skills TEXT[]; -- Навыки самозанятого
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS self_employed_portfolio TEXT[]; -- Портфолио работ
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS self_employed_certificates TEXT[]; -- Сертификаты
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS self_employed_experience_years INTEGER; -- Опыт работы
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS self_employed_specialization TEXT[]; -- Специализация
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS self_employed_availability JSONB; -- Доступность для работы
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS self_employed_rating DECIMAL(3,2); -- Рейтинг самозанятого
ALTER TABLE company_profiles ADD COLUMN IF NOT EXISTS self_employed_reviews_count INTEGER DEFAULT 0; -- Количество отзывов

-- =====================================================
-- 4. Создание таблицы ролей и разрешений
-- =====================================================

-- Таблица ролей
CREATE TABLE IF NOT EXISTS company_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    role_name VARCHAR(100) NOT NULL,
    role_description TEXT,
    is_system_role BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by UUID REFERENCES users(id),
    updated_by UUID REFERENCES users(id),
    
    CONSTRAINT company_roles_name_unique UNIQUE(company_id, role_name)
);

-- Таблица разрешений
CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    permission_name VARCHAR(100) NOT NULL UNIQUE,
    permission_description TEXT,
    module VARCHAR(100) NOT NULL, -- products, orders, analytics, etc.
    action VARCHAR(100) NOT NULL, -- create, read, update, delete, manage
    is_system_permission BOOLEAN DEFAULT TRUE,
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Таблица связи ролей и разрешений
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES company_roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    granted BOOLEAN DEFAULT TRUE,
    granted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    granted_by UUID REFERENCES users(id),
    
    CONSTRAINT role_permissions_unique UNIQUE(role_id, permission_id)
);

-- Таблица пользователей и их ролей в компании
CREATE TABLE IF NOT EXISTS user_company_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES company_roles(id) ON DELETE CASCADE,
    is_primary_role BOOLEAN DEFAULT FALSE,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    assigned_by UUID REFERENCES users(id),
    expires_at TIMESTAMP WITH TIME ZONE,
    
    CONSTRAINT user_company_roles_unique UNIQUE(user_id, company_id, role_id)
);

-- =====================================================
-- 5. Создание таблиц для самозанятых
-- =====================================================

-- Таблица профилей самозанятых
CREATE TABLE IF NOT EXISTS self_employed_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    
    -- Основная информация
    skills TEXT[],                    -- Навыки
    experience_years INTEGER,         -- Опыт работы в годах
    specialization TEXT[],            -- Специализация
    education TEXT[],                 -- Образование
    languages TEXT[],                 -- Языки
    
    -- Рабочая информация
    availability JSONB,               -- Доступность для работы
    working_hours JSONB,              -- Рабочие часы
    response_time_hours INTEGER,      -- Время ответа в часах
    max_projects INTEGER,             -- Максимальное количество проектов
    
    -- Финансовая информация
    hourly_rate DECIMAL(10,2),       -- Почасовая ставка
    daily_rate DECIMAL(10,2),        -- Дневная ставка
    project_rate DECIMAL(10,2),      -- Ставка за проект
    payment_methods TEXT[],           -- Способы оплаты
    
    -- Портфолио и отзывы
    portfolio TEXT[],                 -- Портфолио работ
    certificates TEXT[],              -- Сертификаты
    awards TEXT[],                    -- Награды
    rating DECIMAL(3,2),             -- Рейтинг
    reviews_count INTEGER DEFAULT 0, -- Количество отзывов
    
    -- Дополнительно
    about_me TEXT,                    -- О себе
    achievements TEXT[],              -- Достижения
    social_links JSONB,               -- Ссылки на соцсети
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT self_employed_profiles_company_unique UNIQUE(company_id)
);

-- Таблица отзывов о самозанятых
CREATE TABLE IF NOT EXISTS self_employed_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    self_employed_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    
    -- Основная информация
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    project_description TEXT,
    
    -- Детали проекта
    project_type VARCHAR(100),
    project_duration_days INTEGER,
    project_cost DECIMAL(10,2),
    
    -- Категории оценки
    quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
    communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
    deadline_rating INTEGER CHECK (deadline_rating >= 1 AND deadline_rating <= 5),
    price_rating INTEGER CHECK (price_rating >= 1 AND price_rating <= 5),
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT self_employed_reviews_unique UNIQUE(self_employed_id, reviewer_id)
);

-- Таблица проектов самозанятых
CREATE TABLE IF NOT EXISTS self_employed_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    self_employed_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    
    -- Основная информация
    title VARCHAR(255) NOT NULL,
    description TEXT,
    project_type VARCHAR(100),
    status VARCHAR(50) DEFAULT 'active', -- active, completed, cancelled
    
    -- Детали проекта
    start_date DATE,
    end_date DATE,
    deadline DATE,
    budget DECIMAL(10,2),
    actual_cost DECIMAL(10,2),
    
    -- Технические детали
    requirements TEXT[],
    deliverables TEXT[],
    technologies TEXT[],
    
    -- Системные поля
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 6. Вставка базовых разрешений
-- =====================================================

INSERT INTO permissions (permission_name, permission_description, module, action) VALUES
-- Управление продуктами
('products.create', 'Создание продуктов', 'products', 'create'),
('products.read', 'Просмотр продуктов', 'products', 'read'),
('products.update', 'Редактирование продуктов', 'products', 'update'),
('products.delete', 'Удаление продуктов', 'products', 'delete'),
('products.manage', 'Полное управление продуктами', 'products', 'manage'),

-- Управление заказами
('orders.create', 'Создание заказов', 'orders', 'create'),
('orders.read', 'Просмотр заказов', 'orders', 'read'),
('orders.update', 'Редактирование заказов', 'orders', 'update'),
('orders.delete', 'Удаление заказов', 'orders', 'delete'),
('orders.manage', 'Полное управление заказами', 'orders', 'manage'),

-- Управление складом
('warehouse.create', 'Создание складов', 'warehouse', 'create'),
('warehouse.read', 'Просмотр складов', 'warehouse', 'read'),
('warehouse.update', 'Редактирование складов', 'warehouse', 'update'),
('warehouse.delete', 'Удаление складов', 'warehouse', 'delete'),
('warehouse.manage', 'Полное управление складами', 'warehouse', 'manage'),

-- Аналитика
('analytics.read', 'Просмотр аналитики', 'analytics', 'read'),
('analytics.export', 'Экспорт аналитики', 'analytics', 'export'),
('analytics.manage', 'Полное управление аналитикой', 'analytics', 'manage'),

-- Пользователи
('users.create', 'Создание пользователей', 'users', 'create'),
('users.read', 'Просмотр пользователей', 'users', 'read'),
('users.update', 'Редактирование пользователей', 'users', 'update'),
('users.delete', 'Удаление пользователей', 'users', 'delete'),
('users.manage', 'Полное управление пользователями', 'users', 'manage'),

-- Настройки
('settings.read', 'Просмотр настроек', 'settings', 'read'),
('settings.update', 'Изменение настроек', 'settings', 'update'),
('settings.manage', 'Полное управление настройками', 'settings', 'manage'),

-- Интеграции
('integrations.read', 'Просмотр интеграций', 'integrations', 'read'),
('integrations.update', 'Изменение интеграций', 'integrations', 'update'),
('integrations.manage', 'Полное управление интеграциями', 'integrations', 'manage'),

-- Финансы
('finance.read', 'Просмотр финансов', 'finance', 'read'),
('finance.update', 'Изменение финансов', 'finance', 'update'),
('finance.manage', 'Полное управление финансами', 'finance', 'manage'),

-- Аудит
('audit.read', 'Просмотр аудита', 'audit', 'read'),
('audit.manage', 'Полное управление аудитом', 'audit', 'manage'),

-- Самозанятые (специальные разрешения)
('self_employed.profile.read', 'Просмотр профиля самозанятого', 'self_employed', 'read'),
('self_employed.profile.update', 'Обновление профиля самозанятого', 'self_employed', 'update'),
('self_employed.projects.manage', 'Управление проектами самозанятого', 'self_employed', 'manage'),
('self_employed.reviews.manage', 'Управление отзывами самозанятого', 'self_employed', 'manage')
ON CONFLICT (permission_name) DO NOTHING;

-- =====================================================
-- 7. Создание системных ролей для компаний
-- =====================================================

-- Функция для создания системных ролей компании
CREATE OR REPLACE FUNCTION create_company_system_roles(p_company_id UUID)
RETURNS VOID AS $$
DECLARE
    v_owner_role_id UUID;
    v_admin_role_id UUID;
    v_manager_role_id UUID;
    v_operator_role_id UUID;
    v_viewer_role_id UUID;
    v_self_employed_role_id UUID;
    v_is_self_employed BOOLEAN;
BEGIN
    -- Проверяем, является ли компания самозанятым
    SELECT is_self_employed INTO v_is_self_employed FROM companies WHERE id = p_company_id;
    
    IF v_is_self_employed THEN
        -- Создание роли "Самозанятый" для самозанятых
        INSERT INTO company_roles (company_id, role_name, role_description, is_system_role)
        VALUES (p_company_id, 'SelfEmployed', 'Самозанятый с базовыми правами', TRUE)
        RETURNING id INTO v_self_employed_role_id;
        
        -- Назначение разрешений для самозанятых
        INSERT INTO role_permissions (role_id, permission_id, granted)
        SELECT v_self_employed_role_id, id, TRUE FROM permissions
        WHERE permission_name IN (
            'products.create', 'products.read', 'products.update',
            'orders.read', 'orders.update',
            'warehouse.read',
            'analytics.read',
            'self_employed.profile.read', 'self_employed.profile.update',
            'self_employed.projects.manage', 'self_employed.reviews.manage'
        );
        
        RETURN;
    END IF;
    
    -- Создание роли "Владелец"
    INSERT INTO company_roles (company_id, role_name, role_description, is_system_role)
    VALUES (p_company_id, 'Owner', 'Владелец компании с полными правами', TRUE)
    RETURNING id INTO v_owner_role_id;
    
    -- Создание роли "Администратор"
    INSERT INTO company_roles (company_id, role_name, role_description, is_system_role)
    VALUES (p_company_id, 'Admin', 'Администратор компании', TRUE)
    RETURNING id INTO v_admin_role_id;
    
    -- Создание роли "Менеджер"
    INSERT INTO company_roles (company_id, role_name, role_description, is_system_role)
    VALUES (p_company_id, 'Manager', 'Менеджер с расширенными правами', TRUE)
    RETURNING id INTO v_manager_role_id;
    
    -- Создание роли "Оператор"
    INSERT INTO company_roles (company_id, role_name, role_description, is_system_role)
    VALUES (p_company_id, 'Operator', 'Оператор с базовыми правами', TRUE)
    RETURNING id INTO v_operator_role_id;
    
    -- Создание роли "Просмотрщик"
    INSERT INTO company_roles (company_id, role_name, role_description, is_system_role)
    VALUES (p_company_id, 'Viewer', 'Просмотрщик с ограниченными правами', TRUE)
    RETURNING id INTO v_viewer_role_id;
    
    -- Назначение разрешений для роли "Владелец" (все разрешения)
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT v_owner_role_id, id, TRUE FROM permissions;
    
    -- Назначение разрешений для роли "Администратор"
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT v_admin_role_id, id, TRUE FROM permissions
    WHERE permission_name NOT LIKE '%.manage' OR permission_name IN (
        'users.manage', 'settings.manage', 'integrations.manage'
    );
    
    -- Назначение разрешений для роли "Менеджер"
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT v_manager_role_id, id, TRUE FROM permissions
    WHERE permission_name IN (
        'products.create', 'products.read', 'products.update',
        'orders.create', 'orders.read', 'orders.update',
        'warehouse.read', 'warehouse.update',
        'analytics.read', 'analytics.export',
        'users.read', 'settings.read'
    );
    
    -- Назначение разрешений для роли "Оператор"
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT v_operator_role_id, id, TRUE FROM permissions
    WHERE permission_name IN (
        'products.read', 'products.update',
        'orders.read', 'orders.update',
        'warehouse.read',
        'analytics.read'
    );
    
    -- Назначение разрешений для роли "Просмотрщик"
    INSERT INTO role_permissions (role_id, permission_id, granted)
    SELECT v_viewer_role_id, id, TRUE FROM permissions
    WHERE permission_name IN (
        'products.read', 'orders.read', 'warehouse.read', 'analytics.read'
    );
    
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 8. Создание представлений для удобства
-- =====================================================

-- Представление для ролей пользователей в компании
CREATE VIEW user_company_roles_view AS
SELECT 
    u.id as user_id,
    u.email as user_email,
    u.first_name,
    u.last_name,
    c.id as company_id,
    c.name as company_name,
    cr.role_name,
    cr.role_description,
    ucr.is_primary_role,
    ucr.assigned_at,
    ucr.expires_at
FROM users u
JOIN user_company_roles ucr ON u.id = ucr.user_id
JOIN companies c ON ucr.company_id = c.id
JOIN company_roles cr ON ucr.role_id = cr.id
WHERE ucr.expires_at IS NULL OR ucr.expires_at > CURRENT_TIMESTAMP;

-- Представление для разрешений ролей
CREATE VIEW role_permissions_view AS
SELECT 
    cr.id as role_id,
    cr.role_name,
    cr.company_id,
    p.permission_name,
    p.module,
    p.action,
    rp.granted,
    p.permission_description
FROM company_roles cr
JOIN role_permissions rp ON cr.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
WHERE rp.granted = TRUE;

-- Представление для профиля компании с расширенной информацией
CREATE VIEW company_full_profile AS
SELECT 
    c.*,
    cp.industry,
    cp.business_model,
    cp.target_audience,
    cp.founded_year,
    cp.employee_count,
    cp.annual_revenue,
    cp.monthly_revenue,
    cp.profit_margin,
    cp.regions,
    cp.countries,
    cp.main_categories,
    cp.specializations,
    cp.working_hours,
    cp.delivery_zones,
    cp.payment_methods,
    cp.shipping_methods,
    cp.marketing_channels,
    cp.social_media,
    cp.tech_stack,
    cp.integrations_used,
    cp.automation_level
FROM companies c
LEFT JOIN company_profiles cp ON c.id = cp.company_id;

-- Представление для самозанятых
CREATE VIEW self_employed_full_profile AS
SELECT 
    c.*,
    cp.industry,
    cp.business_model,
    cp.target_audience,
    cp.founded_year,
    cp.employee_count,
    cp.annual_revenue,
    cp.monthly_revenue,
    cp.profit_margin,
    cp.regions,
    cp.countries,
    cp.main_categories,
    cp.specializations,
    cp.working_hours,
    cp.delivery_zones,
    cp.payment_methods,
    cp.shipping_methods,
    cp.marketing_channels,
    cp.social_media,
    cp.tech_stack,
    cp.integrations_used,
    cp.automation_level,
    cp.self_employed_skills,
    cp.self_employed_portfolio,
    cp.self_employed_certificates,
    cp.self_employed_experience_years,
    cp.self_employed_specialization,
    cp.self_employed_availability,
    cp.self_employed_rating,
    cp.self_employed_reviews_count,
    sep.skills as detailed_skills,
    sep.experience_years as detailed_experience,
    sep.specialization as detailed_specialization,
    sep.education,
    sep.languages,
    sep.availability as detailed_availability,
    sep.working_hours as detailed_working_hours,
    sep.response_time_hours,
    sep.max_projects,
    sep.hourly_rate,
    sep.daily_rate,
    sep.project_rate,
    sep.payment_methods as detailed_payment_methods,
    sep.portfolio as detailed_portfolio,
    sep.certificates as detailed_certificates,
    sep.awards,
    sep.rating as detailed_rating,
    sep.reviews_count as detailed_reviews_count,
    sep.about_me,
    sep.achievements,
    sep.social_links
FROM companies c
LEFT JOIN company_profiles cp ON c.id = cp.company_id
LEFT JOIN self_employed_profiles sep ON c.id = sep.company_id
WHERE c.is_self_employed = TRUE;

-- =====================================================
-- 9. Создание триггеров
-- =====================================================

-- Триггер для автоматического создания системных ролей при создании компании
CREATE OR REPLACE FUNCTION create_company_roles_trigger()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM create_company_system_roles(NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_create_company_roles
    AFTER INSERT ON companies
    FOR EACH ROW
    EXECUTE FUNCTION create_company_roles_trigger();

-- Триггер для обновления лимитов при изменении типа компании
CREATE OR REPLACE FUNCTION update_company_limits_trigger()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.company_type != NEW.company_type THEN
        CASE NEW.company_type
            WHEN 'individual' THEN
                NEW.max_users := 3;
                NEW.max_products := 500;
                NEW.max_warehouses := 2;
                NEW.storage_limit_gb := 5;
            WHEN 'llc' THEN
                NEW.max_users := 10;
                NEW.max_products := 2000;
                NEW.max_warehouses := 5;
                NEW.storage_limit_gb := 20;
            WHEN 'jsc' THEN
                NEW.max_users := 15;
                NEW.max_products := 5000;
                NEW.max_warehouses := 10;
                NEW.storage_limit_gb := 50;
            ELSE
                NEW.max_users := 5;
                NEW.max_products := 1000;
                NEW.max_warehouses := 3;
                NEW.storage_limit_gb := 10;
        END CASE;
    END IF;
    
    -- Специальная обработка для самозанятых
    IF NEW.is_self_employed = TRUE THEN
        NEW.max_users := 1;
        NEW.max_products := 200;
        NEW.max_warehouses := 1;
        NEW.storage_limit_gb := 2;
        NEW.self_employed_verification_status := 'pending';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_company_limits
    BEFORE UPDATE ON companies
    FOR EACH ROW
    EXECUTE FUNCTION update_company_limits_trigger();

-- Триггер для автоматического создания профиля самозанятого
CREATE OR REPLACE FUNCTION create_self_employed_profile_trigger()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_self_employed = TRUE THEN
        INSERT INTO self_employed_profiles (company_id)
        VALUES (NEW.id)
        ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_create_self_employed_profile
    AFTER INSERT ON companies
    FOR EACH ROW
    EXECUTE FUNCTION create_self_employed_profile_trigger();

-- =====================================================
-- 10. Создание функций для работы с ролями
-- =====================================================

-- Функция для проверки разрешений пользователя
CREATE OR REPLACE FUNCTION check_user_permission(
    p_user_id UUID,
    p_company_id UUID,
    p_permission_name TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
    v_has_permission BOOLEAN := FALSE;
BEGIN
    SELECT EXISTS(
        SELECT 1 FROM user_company_roles ucr
        JOIN company_roles cr ON ucr.role_id = cr.id
        JOIN role_permissions rp ON cr.id = rp.role_id
        JOIN permissions p ON rp.permission_id = p.id
        WHERE ucr.user_id = p_user_id
        AND ucr.company_id = p_company_id
        AND p.permission_name = p_permission_name
        AND rp.granted = TRUE
        AND (ucr.expires_at IS NULL OR ucr.expires_at > CURRENT_TIMESTAMP)
    ) INTO v_has_permission;
    
    RETURN v_has_permission;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функция для получения всех разрешений пользователя
CREATE OR REPLACE FUNCTION get_user_permissions(
    p_user_id UUID,
    p_company_id UUID
)
RETURNS TABLE(permission_name TEXT, module TEXT, action TEXT) AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT p.permission_name, p.module, p.action
    FROM user_company_roles ucr
    JOIN company_roles cr ON ucr.role_id = cr.id
    JOIN role_permissions rp ON cr.id = rp.role_id
    JOIN permissions p ON rp.permission_id = p.id
    WHERE ucr.user_id = p_user_id
    AND ucr.company_id = p_company_id
    AND rp.granted = TRUE
    AND (ucr.expires_at IS NULL OR ucr.expires_at > CURRENT_TIMESTAMP);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Функция для получения статистики самозанятых
CREATE OR REPLACE FUNCTION get_self_employed_stats()
RETURNS TABLE(
    total_count BIGINT,
    verified_count BIGINT,
    pending_count BIGINT,
    average_rating DECIMAL,
    total_reviews BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_count,
        COUNT(*) FILTER (WHERE self_employed_verification_status = 'verified') as verified_count,
        COUNT(*) FILTER (WHERE self_employed_verification_status = 'pending') as pending_count,
        AVG(cp.self_employed_rating) as average_rating,
        SUM(cp.self_employed_reviews_count) as total_reviews
    FROM companies c
    LEFT JOIN company_profiles cp ON c.id = cp.company_id
    WHERE c.is_self_employed = TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 11. Обновление существующих данных
-- =====================================================

-- Создание системных ролей для существующих компаний
SELECT create_company_system_roles(id) FROM companies;

-- Назначение роли "Owner" для создателей компаний
INSERT INTO user_company_roles (user_id, company_id, role_id, is_primary_role)
SELECT 
    c.created_by,
    c.id,
    cr.id,
    TRUE
FROM companies c
JOIN company_roles cr ON c.id = cr.company_id
WHERE cr.role_name = 'Owner'
AND c.created_by IS NOT NULL
ON CONFLICT DO NOTHING;

-- Создание профилей для существующих самозанятых
INSERT INTO self_employed_profiles (company_id)
SELECT id FROM companies 
WHERE is_self_employed = TRUE
ON CONFLICT DO NOTHING;

-- =====================================================
-- Миграция завершена
-- =====================================================

-- Проверка создания таблиц
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'company_roles', 'permissions', 'role_permissions', 'user_company_roles',
    'self_employed_profiles', 'self_employed_reviews', 'self_employed_projects'
)
ORDER BY table_name;

-- Проверка создания представлений
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE '%view'
ORDER BY table_name;

-- Проверка создания функций
SELECT 
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%company%'
ORDER BY routine_name;

-- Статистика по самозанятым
SELECT * FROM get_self_employed_stats(); 