#!/bin/bash

# Скрипт автоматического развертывания OstatokPro в production
# Использование: ./scripts/deploy.sh [--force] [--backup]

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Переменные
APP_NAME="ostatokpro"
BACKUP_DIR="/opt/backups"
LOG_FILE="/var/log/ostatokpro/deploy.log"
FORCE_DEPLOY=false
CREATE_BACKUP=false

# Парсинг аргументов
while [[ $# -gt 0 ]]; do
    case $1 in
        --force)
            FORCE_DEPLOY=true
            shift
            ;;
        --backup)
            CREATE_BACKUP=true
            shift
            ;;
        *)
            echo -e "${RED}Неизвестный аргумент: $1${NC}"
            exit 1
            ;;
    esac
done

# Функция логирования
log() {
    echo -e "$1"
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" >> "$LOG_FILE"
}

# Функция проверки ошибок
check_error() {
    if [ $? -ne 0 ]; then
        log "${RED}❌ Ошибка: $1${NC}"
        exit 1
    fi
}

# Создание директории для логов
sudo mkdir -p /var/log/ostatokpro
sudo chown $USER:$USER /var/log/ostatokpro

log "${BLUE}🚀 Начало развертывания OstatokPro...${NC}"

# Проверка наличия Git
if ! command -v git &> /dev/null; then
    log "${RED}❌ Git не установлен${NC}"
    exit 1
fi

# Проверка наличия Docker
if ! command -v docker &> /dev/null; then
    log "${RED}❌ Docker не установлен${NC}"
    exit 1
fi

# Проверка наличия Docker Compose
if ! command -v docker-compose &> /dev/null; then
    log "${RED}❌ Docker Compose не установлен${NC}"
    exit 1
fi

# Создание резервной копии
if [ "$CREATE_BACKUP" = true ]; then
    log "${BLUE}📦 Создание резервной копии...${NC}"
    
    # Создание директории для бэкапов
    sudo mkdir -p "$BACKUP_DIR"
    sudo chown $USER:$USER "$BACKUP_DIR"
    
    # Бэкап базы данных
    if docker-compose ps postgres | grep -q "Up"; then
        BACKUP_FILE="$BACKUP_DIR/db_backup_$(date +%Y%m%d_%H%M%S).sql"
        docker-compose exec -T postgres pg_dump -U ostatokpro ostatokpro > "$BACKUP_FILE"
        log "${GREEN}✅ Бэкап БД создан: $BACKUP_FILE${NC}"
    fi
    
    # Бэкап файлов приложения
    APP_BACKUP="$BACKUP_DIR/app_backup_$(date +%Y%m%d_%H%M%S).tar.gz"
    tar -czf "$APP_BACKUP" --exclude=node_modules --exclude=.git .
    log "${GREEN}✅ Бэкап приложения создан: $APP_BACKUP${NC}"
fi

# Остановка текущих контейнеров
log "${BLUE}🛑 Остановка текущих контейнеров...${NC}"
docker-compose down
check_error "Ошибка при остановке контейнеров"

# Обновление кода из Git
log "${BLUE}📥 Обновление кода из Git...${NC}"
git fetch origin
git reset --hard origin/main
check_error "Ошибка при обновлении кода"

# Установка зависимостей
log "${BLUE}📦 Установка зависимостей...${NC}"
npm run install:all
check_error "Ошибка при установке зависимостей"

# Сборка приложения
log "${BLUE}🔨 Сборка приложения...${NC}"
npm run build
check_error "Ошибка при сборке приложения"

# Проверка переменных окружения
log "${BLUE}🔍 Проверка переменных окружения...${NC}"
if [ ! -f "packages/backend/.env" ]; then
    log "${YELLOW}⚠️  Файл packages/backend/.env не найден${NC}"
    if [ "$FORCE_DEPLOY" = false ]; then
        log "${RED}❌ Развертывание прервано. Используйте --force для принудительного развертывания${NC}"
        exit 1
    fi
fi

# Запуск контейнеров
log "${BLUE}🚀 Запуск контейнеров...${NC}"
docker-compose up -d
check_error "Ошибка при запуске контейнеров"

# Ожидание готовности сервисов
log "${BLUE}⏳ Ожидание готовности сервисов...${NC}"
sleep 30

# Проверка здоровья сервисов
log "${BLUE}🏥 Проверка здоровья сервисов...${NC}"

# Проверка Backend
if curl -f http://localhost:3000/health > /dev/null 2>&1; then
    log "${GREEN}✅ Backend работает${NC}"
else
    log "${RED}❌ Backend не отвечает${NC}"
    docker-compose logs backend
    exit 1
fi

# Проверка Frontend
if curl -f http://localhost:3001 > /dev/null 2>&1; then
    log "${GREEN}✅ Frontend работает${NC}"
else
    log "${RED}❌ Frontend не отвечает${NC}"
    docker-compose logs frontend
    exit 1
fi

# Проверка Telegram Bot
if docker-compose ps telegram-bot | grep -q "Up"; then
    log "${GREEN}✅ Telegram Bot работает${NC}"
else
    log "${YELLOW}⚠️  Telegram Bot не запущен${NC}"
fi

# Очистка старых образов
log "${BLUE}🧹 Очистка старых Docker образов...${NC}"
docker image prune -f

# Проверка использования ресурсов
log "${BLUE}📊 Информация о ресурсах:${NC}"
echo "Использование диска:"
df -h | grep -E "(Filesystem|/dev/)"
echo ""
echo "Использование памяти:"
free -h
echo ""
echo "Статус контейнеров:"
docker-compose ps

log "${GREEN}🎉 Развертывание завершено успешно!${NC}"
log "${BLUE}📋 Доступные сервисы:${NC}"
log "${GREEN}   Backend API: http://localhost:3000${NC}"
log "${GREEN}   Frontend: http://localhost:3001${NC}"
log "${GREEN}   Swagger Docs: http://localhost:3000/api/docs${NC}"
log "${GREEN}   MinIO Console: http://localhost:9001${NC}"
log "${GREEN}   MailHog: http://localhost:8025${NC}"

# Отправка уведомления в Telegram (если настроено)
if [ -n "$TELEGRAM_BOT_TOKEN" ] && [ -n "$TELEGRAM_CHAT_ID" ]; then
    curl -s -X POST "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/sendMessage" \
        -d "chat_id=$TELEGRAM_CHAT_ID" \
        -d "text=🚀 OstatokPro успешно развернут! $(date '+%Y-%m-%d %H:%M:%S')" \
        -d "parse_mode=HTML" > /dev/null 2>&1
    log "${GREEN}📱 Уведомление отправлено в Telegram${NC}"
fi 