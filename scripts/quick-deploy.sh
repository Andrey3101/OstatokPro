#!/bin/bash

# Быстрый скрипт развертывания OstatokPro
# Использование: bash scripts/quick-deploy.sh

echo "🚀 Быстрое развертывание OstatokPro..."

# Проверка наличия Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker не установлен. Установите Docker и повторите попытку."
    exit 1
fi

# Проверка наличия Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose не установлен. Установите Docker Compose и повторите попытку."
    exit 1
fi

# Остановка существующих контейнеров
echo "🛑 Остановка существующих контейнеров..."
docker-compose down

# Сборка и запуск
echo "🔨 Сборка и запуск приложения..."
docker-compose up -d --build

# Ожидание готовности
echo "⏳ Ожидание готовности сервисов..."
sleep 30

# Проверка статуса
echo "📊 Статус сервисов:"
docker-compose ps

echo "🎉 Развертывание завершено!"
echo "📋 Доступные сервисы:"
echo "   Backend API: http://localhost:3000"
echo "   Frontend: http://localhost:3001"
echo "   Swagger Docs: http://localhost:3000/api/docs"
echo "   MinIO Console: http://localhost:9001"
echo "   MailHog: http://localhost:8025" 