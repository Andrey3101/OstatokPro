-- Скрипт для применения всех миграций OstatokPro
-- Запускать в PostgreSQL

-- =====================================================
-- Применение миграций по порядку
-- =====================================================

-- Миграция 001: Базовая схема
\i migrations/001_initial_schema.sql

-- Миграция 002: Архитектура компаний
\i migrations/002_company_architecture.sql

-- Миграция 003: Расширенный профиль компании
\i migrations/003_enhanced_company_profile.sql

-- Миграция 004: Поддержка компаний
\i migrations/004_add_company_support.sql

-- Миграция 005: Telegram уведомления
\i migrations/005_telegram_notifications.sql

-- Миграция 006: Синхронизация с Prisma
\i migrations/006_sync_prisma_schema.sql

-- Миграция 007: Платежная система
\i migrations/007_payment_system.sql

-- =====================================================
-- Проверка структуры базы данных
-- =====================================================

-- Показать все таблицы
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Показать все ENUM типы
SELECT typname 
FROM pg_type 
WHERE typtype = 'e' 
ORDER BY typname;

-- Показать все индексы
SELECT indexname, tablename 
FROM pg_indexes 
WHERE schemaname = 'public' 
ORDER BY tablename, indexname;

-- =====================================================
-- Проверка связей
-- =====================================================

-- Проверить внешние ключи
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_schema='public'
ORDER BY tc.table_name, kcu.column_name;

-- =====================================================
-- Готово!
-- =====================================================

SELECT 'Все миграции успешно применены!' as status;
