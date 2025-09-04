#!/bin/bash

# Скрипт для интеграции shared пакета со всеми компонентами системы
# OstatokPro - Shared Package Integration Script

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функции для логирования
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Проверка наличия необходимых команд
check_dependencies() {
    log_info "Проверка зависимостей..."
    
    if ! command -v node &> /dev/null; then
        log_error "Node.js не установлен"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        log_error "npm не установлен"
        exit 1
    fi
    
    log_success "Все зависимости установлены"
}

# Сборка shared пакета
build_shared() {
    log_info "Сборка shared пакета..."
    
    cd packages/shared
    
    # Очистка предыдущей сборки
    npm run clean
    
    # Сборка
    if npm run build; then
        log_success "Shared пакет собран успешно"
    else
        log_error "Ошибка сборки shared пакета"
        exit 1
    fi
    
    cd ../..
}

# Установка зависимостей для всех пакетов
install_dependencies() {
    log_info "Установка зависимостей..."
    
    # Backend
    log_info "Установка зависимостей backend..."
    cd packages/backend
    npm install
    cd ../..
    
    # Frontend
    log_info "Установка зависимостей frontend..."
    cd packages/frontend
    npm install
    cd ../..
    
    # Telegram Bot
    log_info "Установка зависимостей telegram-bot..."
    cd packages/telegram-bot
    npm install
    cd ../..
    
    # Mobile
    log_info "Установка зависимостей mobile..."
    cd packages/mobile
    npm install
    cd ../..
    
    log_success "Все зависимости установлены"
}

# Проверка интеграции shared пакета
check_integration() {
    log_info "Проверка интеграции shared пакета..."
    
    # Проверка импортов в backend
    log_info "Проверка backend..."
    if grep -r "@ostatokpro/shared" packages/backend/src/ > /dev/null; then
        log_success "Backend использует shared пакет"
    else
        log_warning "Backend не использует shared пакет"
    fi
    
    # Проверка импортов в frontend
    log_info "Проверка frontend..."
    if grep -r "@ostatokpro/shared" packages/frontend/src/ > /dev/null; then
        log_success "Frontend использует shared пакет"
    else
        log_warning "Frontend не использует shared пакет"
    fi
    
    # Проверка импортов в telegram-bot
    log_info "Проверка telegram-bot..."
    if grep -r "@ostatokpro/shared" packages/telegram-bot/src/ > /dev/null; then
        log_success "Telegram-bot использует shared пакет"
    else
        log_warning "Telegram-bot не использует shared пакет"
    fi
}

# Проверка валидации Zod
check_zod_validation() {
    log_info "Проверка валидации Zod..."
    
    # Проверка middleware валидации
    if [ -f "packages/backend/src/middleware/zodValidation.ts" ]; then
        log_success "Middleware валидации найден"
    else
        log_warning "Middleware валидации не найден"
    fi
    
    # Проверка использования Zod схем
    if grep -r "validateRequest" packages/backend/src/routes/ > /dev/null; then
        log_success "Zod валидация используется в роутах"
    else
        log_warning "Zod валидация не используется в роутах"
    fi
}

# Проверка типов
check_types() {
    log_info "Проверка типов..."
    
    # Проверка TypeScript ошибок
    log_info "Проверка TypeScript ошибок..."
    
    # Backend
    cd packages/backend
    if npx tsc --noEmit; then
        log_success "Backend типы корректны"
    else
        log_warning "Backend имеет ошибки типов"
    fi
    cd ../..
    
    # Frontend
    cd packages/frontend
    if npx tsc --noEmit; then
        log_success "Frontend типы корректны"
    else
        log_warning "Frontend имеет ошибки типов"
    fi
    cd ../..
    
    # Telegram Bot
    cd packages/telegram-bot
    if npx tsc --noEmit; then
        log_success "Telegram-bot типы корректны"
    else
        log_warning "Telegram-bot имеет ошибки типов"
    fi
    cd ../..
}

# Генерация отчета
generate_report() {
    log_info "Генерация отчета интеграции..."
    
    REPORT_FILE="SHARED_INTEGRATION_STATUS.md"
    
    cat > "$REPORT_FILE" << EOF
# Статус интеграции Shared пакета

## Дата проверки
$(date)

## Общая статистика

### Использование shared пакета
- Backend: $(grep -r "@ostatokpro/shared" packages/backend/src/ | wc -l) импортов
- Frontend: $(grep -r "@ostatokpro/shared" packages/frontend/src/ | wc -l) импортов
- Telegram Bot: $(grep -r "@ostatokpro/shared" packages/telegram-bot/src/ | wc -l) импортов

### Валидация Zod
- Middleware: $(if [ -f "packages/backend/src/middleware/zodValidation.ts" ]; then echo "✅ Найден"; else echo "❌ Не найден"; fi)
- Использование в роутах: $(if grep -r "validateRequest" packages/backend/src/routes/ > /dev/null; then echo "✅ Используется"; else echo "❌ Не используется"; fi)

### Типы
- Backend: $(cd packages/backend && npx tsc --noEmit 2>&1 | grep -c "error" || echo "0") ошибок
- Frontend: $(cd packages/frontend && npx tsc --noEmit 2>&1 | grep -c "error" || echo "0") ошибок
- Telegram Bot: $(cd packages/telegram-bot && npx tsc --noEmit 2>&1 | grep -c "error" || echo "0") ошибок

## Рекомендации

### Немедленные действия
1. Исправить ошибки типов в компонентах
2. Добавить валидацию Zod во все API endpoints
3. Интегрировать shared типы во все сервисы

### Среднесрочные действия
1. Создать тесты для валидации
2. Добавить мониторинг использования shared пакета
3. Оптимизировать размер shared пакета

EOF

    log_success "Отчет сохранен в $REPORT_FILE"
}

# Основная функция
main() {
    log_info "Начало интеграции shared пакета..."
    
    check_dependencies
    build_shared
    install_dependencies
    check_integration
    check_zod_validation
    check_types
    generate_report
    
    log_success "Интеграция shared пакета завершена!"
    log_info "Проверьте отчет SHARED_INTEGRATION_STATUS.md для деталей"
}

# Запуск скрипта
main "$@" 