-- Миграция 007: Интеграция платежной системы
-- Дата: 2024-12-19
-- Описание: Добавление моделей для платежей, подписок и методов оплаты

-- =====================================================
-- 1. Создание ENUM типов для платежей
-- =====================================================

-- Статус платежа
CREATE TYPE payment_status AS ENUM (
    'PENDING',      -- Ожидает оплаты
    'PROCESSING',   -- Обрабатывается
    'COMPLETED',    -- Завершен
    'FAILED',       -- Неудачный
    'CANCELLED',    -- Отменен
    'REFUNDED'      -- Возвращен
);

-- Метод платежа
CREATE TYPE payment_method AS ENUM (
    'CARD',         -- Банковская карта
    'BANK_TRANSFER', -- Банковский перевод
    'YOOKASSA',     -- ЮKassa
    'TINKOFF',      -- Тинькофф
    'SBERBANK',     -- Сбербанк
    'PAYPAL',       -- PayPal
    'STRIPE'        -- Stripe
);

-- Статус подписки
CREATE TYPE subscription_status AS ENUM (
    'ACTIVE',       -- Активна
    'INACTIVE',     -- Неактивна
    'EXPIRED',      -- Истекла
    'CANCELLED',    -- Отменена
    'SUSPENDED'     -- Приостановлена
);

-- =====================================================
-- 2. Создание таблиц
-- =====================================================

-- Таблица платежей
CREATE TABLE payments (
    id                VARCHAR(25) PRIMARY KEY,
    user_id           VARCHAR(25) NOT NULL,
    subscription_id   VARCHAR(25),
    
    -- Информация о платеже
    amount            DECIMAL(12,2) NOT NULL,  -- Сумма в рублях
    currency          VARCHAR(3) DEFAULT 'RUB',
    description       TEXT,
    
    -- Статус и метод
    status            payment_status DEFAULT 'PENDING',
    payment_method    payment_method NOT NULL,
    
    -- Внешние идентификаторы
    external_id       VARCHAR(255),  -- ID в платежной системе
    transaction_id    VARCHAR(255),   -- ID транзакции
    receipt_url       TEXT,           -- Ссылка на чек
    
    -- Данные платежа
    payment_data      JSONB,         -- Дополнительные данные
    metadata          JSONB,         -- Метаданные
    
    -- Даты
    created_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    paid_at           TIMESTAMP WITH TIME ZONE,
    expires_at        TIMESTAMP WITH TIME ZONE,
    
    -- Связи
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL
);

-- Таблица подписок
CREATE TABLE subscriptions (
    id                VARCHAR(25) PRIMARY KEY,
    user_id           VARCHAR(25) NOT NULL,
    
    -- Информация о подписке
    plan_id           VARCHAR(50) NOT NULL,    -- basic, pro, enterprise
    plan_name         VARCHAR(100) NOT NULL,
    status            subscription_status DEFAULT 'INACTIVE',
    
    -- Период действия
    start_date        TIMESTAMP WITH TIME ZONE,
    end_date          TIMESTAMP WITH TIME ZONE,
    trial_end_date    TIMESTAMP WITH TIME ZONE,
    
    -- Стоимость
    amount            DECIMAL(12,2) NOT NULL,  -- Сумма в рублях
    currency          VARCHAR(3) DEFAULT 'RUB',
    billing_cycle     VARCHAR(20) DEFAULT 'monthly', -- monthly, yearly
    
    -- Автопродление
    auto_renewal      BOOLEAN DEFAULT TRUE,
    next_billing_date TIMESTAMP WITH TIME ZONE,
    
    -- Лимиты тарифа
    max_products      INTEGER,
    max_users         INTEGER,
    max_warehouses    INTEGER,
    storage_limit_gb  INTEGER,
    
    -- Возможности
    features          TEXT[],        -- Список доступных функций
    
    -- Системные поля
    created_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    cancelled_at      TIMESTAMP WITH TIME ZONE,
    
    -- Связи
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Таблица методов оплаты
CREATE TABLE payment_methods (
    id                VARCHAR(25) PRIMARY KEY,
    user_id           VARCHAR(25) NOT NULL,
    
    -- Информация о методе
    type              payment_method NOT NULL,
    is_default        BOOLEAN DEFAULT FALSE,
    
    -- Данные карты (зашифрованы)
    card_last4        VARCHAR(4),    -- Последние 4 цифры
    card_brand        VARCHAR(20),   -- Visa, MasterCard, etc.
    card_exp_month    INTEGER,
    card_exp_year     INTEGER,
    
    -- Внешние идентификаторы
    external_id       VARCHAR(255),  -- ID в платежной системе
    token             TEXT,           -- Токен для повторных платежей
    
    -- Статус
    is_active         BOOLEAN DEFAULT TRUE,
    
    -- Даты
    created_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Связи
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Таблица счетов
CREATE TABLE invoices (
    id                VARCHAR(25) PRIMARY KEY,
    user_id           VARCHAR(25) NOT NULL,
    subscription_id   VARCHAR(25),
    payment_id        VARCHAR(25),
    
    -- Информация о счете
    number            VARCHAR(50) UNIQUE NOT NULL, -- Номер счета
    amount            DECIMAL(12,2) NOT NULL,     -- Сумма в рублях
    currency          VARCHAR(3) DEFAULT 'RUB',
    description       TEXT,
    
    -- Статус
    status            VARCHAR(20) DEFAULT 'draft', -- draft, sent, paid, overdue, cancelled
    
    -- Даты
    created_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    due_date          TIMESTAMP WITH TIME ZONE,
    paid_at           TIMESTAMP WITH TIME ZONE,
    
    -- Связи
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL,
    FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL
);

-- =====================================================
-- 3. Создание индексов
-- =====================================================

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
-- 4. Создание триггеров
-- =====================================================

-- Триггер для обновления updated_at в payments
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Триггер для обновления updated_at в subscriptions
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Триггер для обновления updated_at в payment_methods
CREATE TRIGGER update_payment_methods_updated_at BEFORE UPDATE ON payment_methods
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Триггер для обновления updated_at в invoices
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 5. Создание представлений
-- =====================================================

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
-- 6. Создание функций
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
-- 7. Создание задач (если используется pg_cron)
-- =====================================================

-- Задача для проверки истекших подписок (ежедневно в 00:00)
-- SELECT cron.schedule('check-expired-subscriptions', '0 0 * * *', 'SELECT check_expired_subscriptions();');

-- Задача для очистки старых платежей (еженедельно)
-- SELECT cron.schedule('cleanup-old-payments', '0 2 * * 0', 'DELETE FROM payments WHERE created_at < CURRENT_DATE - INTERVAL ''1 year'' AND status IN (''FAILED'', ''CANCELLED'');');

-- =====================================================
-- 8. Добавление комментариев
-- =====================================================

COMMENT ON TABLE payments IS 'Платежи пользователей за подписки и услуги';
COMMENT ON TABLE subscriptions IS 'Подписки пользователей на тарифные планы';
COMMENT ON TABLE payment_methods IS 'Сохраненные методы оплаты пользователей';
COMMENT ON TABLE invoices IS 'Счета для оплаты подписок';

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

-- Миграция 007 успешно завершена!
-- Платежная система готова к использованию
