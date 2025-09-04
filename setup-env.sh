#!/bin/bash

# Скрипт для настройки переменных окружения OstatokPro
# Запуск: ./setup-env.sh

set -e

echo "🔧 Настройка переменных окружения OstatokPro..."

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функция для генерации случайного секрета
generate_secret() {
    openssl rand -hex 32
}

# Функция для проверки существования файла
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✅ $1 уже существует${NC}"
        return 0
    else
        echo -e "${YELLOW}⚠️  $1 не найден${NC}"
        return 1
    fi
}

# Функция для создания .env файла
create_env_file() {
    local source_file=$1
    local target_file=$2
    local description=$3
    
    echo -e "${BLUE}📝 Создание $description...${NC}"
    
    if check_file "$target_file"; then
        echo -e "${YELLOW}Файл $target_file уже существует. Пропускаем.${NC}"
        return
    fi
    
    if [ -f "$source_file" ]; then
        cp "$source_file" "$target_file"
        echo -e "${GREEN}✅ $target_file создан из $source_file${NC}"
    else
        echo -e "${RED}❌ Исходный файл $source_file не найден${NC}"
        return 1
    fi
}

# Создание .env файлов из примеров
echo -e "${BLUE}📁 Создание .env файлов...${NC}"

# Backend
create_env_file "packages/backend/env.example" "packages/backend/.env" "Backend .env"

# Frontend
create_env_file "packages/frontend/env.example" "packages/frontend/.env" "Frontend .env"

# Telegram Bot
create_env_file "packages/telegram-bot/env.example" "packages/telegram-bot/.env" "Telegram Bot .env"

# Генерация секретов для production
echo -e "${BLUE}🔐 Генерация секретов...${NC}"

# Проверяем, нужно ли генерировать секреты
if [ "$NODE_ENV" = "production" ] || [ "$1" = "--production" ]; then
    echo -e "${YELLOW}⚠️  Production режим - генерируем новые секреты${NC}"
    
    # Генерируем JWT секрет
    JWT_SECRET=$(generate_secret)
    echo "JWT_SECRET=$JWT_SECRET" >> packages/backend/.env
    
    # Генерируем другие секреты
    SESSION_SECRET=$(generate_secret)
    echo "SESSION_SECRET=$SESSION_SECRET" >> packages/backend/.env
    
    COOKIE_SECRET=$(generate_secret)
    echo "COOKIE_SECRET=$COOKIE_SECRET" >> packages/backend/.env
    
    WEBHOOK_SECRET=$(generate_secret)
    echo "WEBHOOK_SECRET=$WEBHOOK_SECRET" >> packages/telegram-bot/.env
    
    echo -e "${GREEN}✅ Секреты сгенерированы и добавлены в .env файлы${NC}"
else
    echo -e "${BLUE}ℹ️  Development режим - используем примеры секретов${NC}"
fi

# Проверка обязательных переменных
echo -e "${BLUE}🔍 Проверка обязательных переменных...${NC}"

check_required_var() {
    local file=$1
    local var=$2
    local description=$3
    
    if grep -q "^$var=" "$file" 2>/dev/null; then
        local value=$(grep "^$var=" "$file" | cut -d'=' -f2)
        if [ "$value" = "your-$var-here" ] || [ "$value" = "your-$var" ]; then
            echo -e "${YELLOW}⚠️  $description не настроен в $file${NC}"
            return 1
        else
            echo -e "${GREEN}✅ $description настроен${NC}"
            return 0
        fi
    else
        echo -e "${RED}❌ $description отсутствует в $file${NC}"
        return 1
    fi
}

# Проверяем основные переменные
check_required_var "packages/backend/.env" "TELEGRAM_BOT_TOKEN" "Telegram Bot Token"
check_required_var "packages/telegram-bot/.env" "TELEGRAM_BOT_TOKEN" "Telegram Bot Token"
check_required_var "packages/backend/.env" "JWT_SECRET" "JWT Secret"

# Создание .env файла для Docker
echo -e "${BLUE}🐳 Создание .env для Docker...${NC}"

if [ ! -f ".env" ]; then
    cat > .env << EOF
# Docker Environment Variables
NODE_ENV=production

# Database
POSTGRES_DB=ostatokpro
POSTGRES_USER=ostatokpro
POSTGRES_PASSWORD=ostatokpro_dev

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0

# Backend
BACKEND_PORT=3000
BACKEND_HOST=backend

# Frontend
FRONTEND_PORT=3001
FRONTEND_HOST=frontend

# Telegram Bot
TELEGRAM_BOT_PORT=3002
TELEGRAM_BOT_HOST=telegram-bot

# MinIO
MINIO_ROOT_USER=ostatokpro
MINIO_ROOT_PASSWORD=ostatokpro_dev
MINIO_ENDPOINT=minio
MINIO_PORT=9000

# MailHog
MAILHOG_SMTP_PORT=1025
MAILHOG_UI_PORT=8025
EOF
    echo -e "${GREEN}✅ .env для Docker создан${NC}"
else
    echo -e "${GREEN}✅ .env для Docker уже существует${NC}"
fi

# Инструкции по настройке
echo -e "${BLUE}📋 Инструкции по настройке:${NC}"
echo -e "${YELLOW}1. Отредактируйте .env файлы и настройте реальные значения${NC}"
echo -e "${YELLOW}2. Для Telegram Bot получите токен у @BotFather${NC}"
echo -e "${YELLOW}3. Настройте SSL сертификат для webhook в production${NC}"
echo -e "${YELLOW}4. Запустите: docker-compose up -d${NC}"

echo -e "${GREEN}🎉 Настройка переменных окружения завершена!${NC}" 