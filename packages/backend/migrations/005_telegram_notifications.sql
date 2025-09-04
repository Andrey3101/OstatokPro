-- Миграция для добавления полей Telegram уведомлений
-- Добавляем дополнительные поля для Telegram интеграции

-- Добавляем поле для Telegram ID пользователя
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_id VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_username VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_notifications_enabled BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_linked_at TIMESTAMP;

-- Создаем индекс для быстрого поиска по Telegram ID
CREATE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id);

-- Добавляем поле для токена привязки
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_link_token VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS telegram_link_token_expires_at TIMESTAMP;

-- Создаем таблицу для истории привязки Telegram
CREATE TABLE IF NOT EXISTS telegram_link_history (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL,
    telegram_id VARCHAR(20) NOT NULL,
    telegram_username VARCHAR(100),
    action VARCHAR(20) NOT NULL, -- 'link', 'unlink'
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Создаем индексы для оптимизации
CREATE INDEX IF NOT EXISTS idx_telegram_link_history_user_id ON telegram_link_history(user_id);
CREATE INDEX IF NOT EXISTS idx_telegram_link_history_telegram_id ON telegram_link_history(telegram_id);
CREATE INDEX IF NOT EXISTS idx_telegram_link_history_created_at ON telegram_link_history(created_at);

-- Добавляем комментарии к таблицам
COMMENT ON COLUMN users.telegram_id IS 'Telegram ID пользователя для отправки уведомлений';
COMMENT ON COLUMN users.telegram_username IS 'Username пользователя в Telegram';
COMMENT ON COLUMN users.telegram_notifications_enabled IS 'Включены ли уведомления в Telegram';
COMMENT ON COLUMN users.telegram_linked_at IS 'Дата привязки Telegram аккаунта';
COMMENT ON COLUMN users.telegram_link_token IS 'Токен для привязки Telegram аккаунта';
COMMENT ON COLUMN users.telegram_link_token_expires_at IS 'Время истечения токена привязки';
COMMENT ON TABLE telegram_link_history IS 'История привязки/отвязки Telegram аккаунтов'; 