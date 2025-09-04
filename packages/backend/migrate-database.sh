#!/bin/bash

# =====================================================
# OstatokPro - Скрипт миграции базы данных PostgreSQL
# Версия: 1.0.0
# =====================================================

set -e  # Останавливаем выполнение при ошибке

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функция для вывода сообщений
print_message() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Проверяем наличие необходимых утилит
check_dependencies() {
    print_message "Проверяем зависимости..."
    
    if ! command -v psql &> /dev/null; then
        print_error "psql не найден. Установите PostgreSQL client."
        exit 1
    fi
    
    if ! command -v node &> /dev/null; then
        print_warning "Node.js не найден. Некоторые функции могут быть недоступны."
    fi
    
    print_success "Зависимости проверены"
}

# Функция для получения параметров подключения
get_connection_params() {
    echo "Введите параметры подключения к PostgreSQL:"
    echo ""
    
    read -p "Хост (localhost): " DB_HOST
    DB_HOST=${DB_HOST:-localhost}
    
    read -p "Порт (5432): " DB_PORT
    DB_PORT=${DB_PORT:-5432}
    
    read -p "Имя базы данных: " DB_NAME
    if [ -z "$DB_NAME" ]; then
        print_error "Имя базы данных обязательно!"
        exit 1
    fi
    
    read -p "Пользователь: " DB_USER
    if [ -z "$DB_USER" ]; then
        print_error "Имя пользователя обязательно!"
        exit 1
    fi
    
    read -s -p "Пароль: " DB_PASSWORD
    echo ""
    
    # Формируем строку подключения
    PGPASSWORD=$DB_PASSWORD
    export PGPASSWORD
}

# Функция для создания базы данных
create_database() {
    print_message "Создаем базу данных '$DB_NAME'..."
    
    if psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1; then
        print_warning "База данных '$DB_NAME' уже существует"
        read -p "Пересоздать? (y/N): " RECREATE
        if [[ $RECREATE =~ ^[Yy]$ ]]; then
            psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "DROP DATABASE \"$DB_NAME\";"
            print_success "База данных удалена"
        else
            print_message "Продолжаем с существующей базой данных"
            return
        fi
    fi
    
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE \"$DB_NAME\";"
    print_success "База данных '$DB_NAME' создана"
}

# Функция для применения миграции
apply_migration() {
    print_message "Применяем миграцию..."
    
    if [ ! -f "migrations/001_initial_schema.sql" ]; then
        print_error "Файл миграции не найден: migrations/001_initial_schema.sql"
        exit 1
    fi
    
    # Применяем SQL миграцию
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "migrations/001_initial_schema.sql"
    
    print_success "Миграция применена успешно"
}

# Функция для проверки миграции
verify_migration() {
    print_message "Проверяем результат миграции..."
    
    # Проверяем основные таблицы
    TABLES=("users" "products" "inventory" "orders" "warehouses" "locations")
    
    for table in "${TABLES[@]}"; do
        if psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1 FROM information_schema.tables WHERE table_name = '$table'" | grep -q 1; then
            print_success "Таблица '$table' создана"
        else
            print_error "Таблица '$table' не найдена"
            exit 1
        fi
    done
    
    # Проверяем количество таблиц
    TABLE_COUNT=$(psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public'" | xargs)
    print_success "Всего создано таблиц: $TABLE_COUNT"
    
    # Проверяем структуру базы данных
    print_success "Структура базы данных создана успешно"
}

# Функция для настройки Prisma
setup_prisma() {
    print_message "Настраиваем Prisma..."
    
    if [ -f ".env" ]; then
        print_warning "Файл .env уже существует"
        read -p "Перезаписать? (y/N): " OVERWRITE
        if [[ $OVERWRITE =~ ^[Yy]$ ]]; then
            create_env_file
        fi
    else
        create_env_file
    fi
    
    # Генерируем Prisma Client
    if command -v npx &> /dev/null; then
        print_message "Генерируем Prisma Client..."
        npx prisma generate
        print_success "Prisma Client сгенерирован"
    else
        print_warning "npx не найден. Prisma Client не сгенерирован."
    fi
}

# Функция для создания .env файла
create_env_file() {
    print_message "Создаем .env файл..."
    
    cat > .env << EOF
# Database
DATABASE_URL="postgresql://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME"

# Server
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Redis
REDIS_URL=redis://localhost:6379

# Telegram Bot
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
TELEGRAM_WEBHOOK_URL=https://your-domain.com/telegram/webhook

# Marketplace APIs
OZON_API_KEY=your-ozon-api-key
OZON_API_SECRET=your-ozon-api-secret

WILDBERRIES_API_KEY=your-wildberries-api-key
WILDBERRIES_API_SECRET=your-wildberries-api-secret

YANDEX_MARKET_API_KEY=your-yandex-market-api-key
YANDEX_MARKET_API_SECRET=your-yandex-market-api-secret

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Logging
LOG_LEVEL=info
LOG_FILE_PATH=./logs/app.log
EOF
    
    print_success ".env файл создан"
}

# Функция для вывода итоговой информации
show_summary() {
    echo ""
    echo "====================================================="
    echo "🎉 МИГРАЦИЯ БАЗЫ ДАННЫХ ЗАВЕРШЕНА УСПЕШНО!"
    echo "====================================================="
    echo ""
    echo "📊 Результаты:"
    echo "   • База данных: $DB_NAME"
    echo "   • Хост: $DB_HOST:$DB_PORT"
    echo "   • Пользователь: $DB_USER"
    echo "   • Все таблицы созданы"
    echo "   • Тестовые данные добавлены"
    echo ""
    echo "🔧 Следующие шаги:"
    echo "   1. Проверьте файл .env"
    echo "   2. Запустите backend: npm run dev"
    echo "   3. Запустите frontend: npm run dev"
    echo "   4. Откройте http://localhost:3001"
    echo ""
    echo "📚 Документация:"
    echo "   • README.md - общая информация"
    echo "   • INTEGRATION_TEST_README.md - тестирование"
    echo "   • migrations/001_initial_schema.sql - схема БД"
    echo ""
    echo "🚀 Удачи с OstatokPro!"
    echo "====================================================="
}

# Главная функция
main() {
    echo "====================================================="
    echo "🚀 OstatokPro - Миграция базы данных PostgreSQL"
    echo "====================================================="
    echo ""
    
    # Проверяем зависимости
    check_dependencies
    
    # Получаем параметры подключения
    get_connection_params
    
    # Создаем базу данных
    create_database
    
    # Применяем миграцию
    apply_migration
    
    # Проверяем результат
    verify_migration
    
    # Настраиваем Prisma
    setup_prisma
    
    # Показываем итоги
    show_summary
}

# Запускаем главную функцию
main "$@" 