#!/bin/bash

# Скрипты для работы с Docker в OstatokPro

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функция для вывода сообщений
print_message() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}================================${NC}"
}

# Проверка наличия Docker
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker не установлен. Установите Docker и попробуйте снова."
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose не установлен. Установите Docker Compose и попробуйте снова."
        exit 1
    fi

    print_message "Docker и Docker Compose найдены"
}

# Сборка всех образов
build_all() {
    print_header "Сборка всех Docker образов"
    
    print_message "Сборка образа бэкенда..."
    docker-compose build backend
    
    print_message "Сборка образа фронтенда..."
    docker-compose build frontend
    
    print_message "Все образы успешно собраны!"
}

# Запуск всех сервисов
start_all() {
    print_header "Запуск всех сервисов"
    
    print_message "Запуск инфраструктурных сервисов..."
    docker-compose up -d postgres redis mailhog minio
    
    print_message "Ожидание готовности базы данных..."
    sleep 10
    
    print_message "Запуск бэкенда..."
    docker-compose up -d backend
    
    print_message "Ожидание готовности бэкенда..."
    sleep 15
    
    print_message "Запуск фронтенда..."
    docker-compose up -d frontend
    
    print_message "Все сервисы запущены!"
    print_message "Frontend: http://localhost:3001"
    print_message "Backend API: http://localhost:3000"
    print_message "Swagger UI: http://localhost:3000/api-docs"
    print_message "PostgreSQL: localhost:5432"
    print_message "Redis: localhost:6379"
    print_message "MinIO Console: http://localhost:9001"
    print_message "MailHog: http://localhost:8025"
}

# Остановка всех сервисов
stop_all() {
    print_header "Остановка всех сервисов"
    
    docker-compose down
    print_message "Все сервисы остановлены"
}

# Перезапуск сервиса
restart_service() {
    if [ -z "$1" ]; then
        print_error "Укажите название сервиса для перезапуска"
        echo "Доступные сервисы: postgres, redis, mailhog, minio, backend, frontend, nginx"
        exit 1
    fi
    
    print_header "Перезапуск сервиса: $1"
    
    docker-compose restart $1
    print_message "Сервис $1 перезапущен"
}

# Просмотр логов
show_logs() {
    if [ -z "$1" ]; then
        print_message "Показ логов всех сервисов (Ctrl+C для выхода)"
        docker-compose logs -f
    else
        print_message "Показ логов сервиса: $1 (Ctrl+C для выхода)"
        docker-compose logs -f $1
    fi
}

# Очистка Docker
cleanup() {
    print_header "Очистка Docker"
    
    print_warning "Это удалит все контейнеры, образы и volumes!"
    read -p "Продолжить? (y/N): " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_message "Остановка всех контейнеров..."
        docker-compose down -v
        
        print_message "Удаление всех образов..."
        docker-compose down --rmi all
        
        print_message "Удаление volumes..."
        docker volume prune -f
        
        print_message "Удаление неиспользуемых образов..."
        docker image prune -f
        
        print_message "Очистка завершена!"
    else
        print_message "Очистка отменена"
    fi
}

# Проверка состояния сервисов
check_status() {
    print_header "Состояние сервисов"
    
    docker-compose ps
    
    echo ""
    print_message "Проверка здоровья сервисов..."
    
    # Проверка PostgreSQL
    if docker-compose exec -T postgres pg_isready -U ostatokpro > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} PostgreSQL: готов"
    else
        echo -e "${RED}✗${NC} PostgreSQL: не готов"
    fi
    
    # Проверка Redis
    if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} Redis: готов"
    else
        echo -e "${RED}✗${NC} Redis: не готов"
    fi
    
    # Проверка Backend
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} Backend: готов"
    else
        echo -e "${RED}✗${NC} Backend: не готов"
    fi
    
    # Проверка Frontend
    if curl -s http://localhost:3001 > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} Frontend: готов"
    else
        echo -e "${RED}✗${NC} Frontend: не готов"
    fi
}

# Обновление сервисов
update_services() {
    print_header "Обновление сервисов"
    
    print_message "Остановка сервисов..."
    docker-compose down
    
    print_message "Получение последних образов..."
    docker-compose pull
    
    print_message "Пересборка образов..."
    docker-compose build --no-cache
    
    print_message "Запуск обновленных сервисов..."
    docker-compose up -d
    
    print_message "Обновление завершено!"
}

# Создание резервной копии базы данных
backup_database() {
    print_header "Создание резервной копии базы данных"
    
    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    BACKUP_FILE="backup_ostatokpro_${TIMESTAMP}.sql"
    
    print_message "Создание резервной копии: $BACKUP_FILE"
    
    docker-compose exec -T postgres pg_dump -U ostatokpro ostatokpro > "backups/$BACKUP_FILE"
    
    if [ $? -eq 0 ]; then
        print_message "Резервная копия создана: backups/$BACKUP_FILE"
    else
        print_error "Ошибка при создании резервной копии"
        exit 1
    fi
}

# Восстановление базы данных
restore_database() {
    if [ -z "$1" ]; then
        print_error "Укажите файл резервной копии для восстановления"
        echo "Использование: $0 restore <backup_file>"
        exit 1
    fi
    
    print_header "Восстановление базы данных из: $1"
    
    if [ ! -f "$1" ]; then
        print_error "Файл резервной копии не найден: $1"
        exit 1
    fi
    
    print_warning "Это перезапишет текущую базу данных!"
    read -p "Продолжить? (y/N): " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_message "Восстановление базы данных..."
        docker-compose exec -T postgres psql -U ostatokpro ostatokpro < "$1"
        print_message "База данных восстановлена!"
    else
        print_message "Восстановление отменено"
    fi
}

# Показать справку
show_help() {
    print_header "Справка по использованию скриптов Docker"
    
    echo "Доступные команды:"
    echo ""
    echo "  build          - Сборка всех Docker образов"
    echo "  start          - Запуск всех сервисов"
    echo "  stop           - Остановка всех сервисов"
    echo "  restart <svc>  - Перезапуск конкретного сервиса"
    echo "  logs [svc]     - Просмотр логов (всех или конкретного сервиса)"
    echo "  status         - Проверка состояния сервисов"
    echo "  update         - Обновление сервисов"
    echo "  backup         - Создание резервной копии БД"
    echo "  restore <file> - Восстановление БД из резервной копии"
    echo "  cleanup        - Очистка Docker (удаление всего)"
    echo "  help           - Показать эту справку"
    echo ""
    echo "Примеры:"
    echo "  $0 start"
    echo "  $0 restart backend"
    echo "  $0 logs frontend"
    echo "  $0 restore backup_ostatokpro_20241201_120000.sql"
}

# Основная логика
case "${1:-help}" in
    build)
        check_docker
        build_all
        ;;
    start)
        check_docker
        start_all
        ;;
    stop)
        check_docker
        stop_all
        ;;
    restart)
        check_docker
        restart_service $2
        ;;
    logs)
        check_docker
        show_logs $2
        ;;
    status)
        check_docker
        check_status
        ;;
    update)
        check_docker
        update_services
        ;;
    backup)
        check_docker
        backup_database
        ;;
    restore)
        check_docker
        restore_database $2
        ;;
    cleanup)
        check_docker
        cleanup
        ;;
    help|*)
        show_help
        ;;
esac 