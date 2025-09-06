#!/bin/bash

# Скрипт для настройки базы данных OstatokPro
# Запускать из папки packages/backend

echo "🚀 Настройка базы данных OstatokPro..."

# Проверяем наличие переменных окружения
if [ -z "$DATABASE_URL" ]; then
    echo "❌ Ошибка: DATABASE_URL не установлена"
    echo "Установите переменную окружения DATABASE_URL"
    echo "Пример: export DATABASE_URL='postgresql://user:password@localhost:5432/ostatokpro'"
    exit 1
fi

echo "📊 Подключение к базе данных: $DATABASE_URL"

# Применяем миграции
echo "📝 Применение миграций..."
psql $DATABASE_URL -f scripts/apply-migrations.sql

if [ $? -eq 0 ]; then
    echo "✅ Миграции успешно применены"
else
    echo "❌ Ошибка при применении миграций"
    exit 1
fi

# Генерируем Prisma клиент
echo "🔧 Генерация Prisma клиента..."
npx prisma generate

if [ $? -eq 0 ]; then
    echo "✅ Prisma клиент успешно сгенерирован"
else
    echo "❌ Ошибка при генерации Prisma клиента"
    exit 1
fi

# Запускаем seed
echo "🌱 Заполнение базы данных начальными данными..."
npx prisma db seed

if [ $? -eq 0 ]; then
    echo "✅ База данных успешно заполнена"
else
    echo "❌ Ошибка при заполнении базы данных"
    exit 1
fi

echo "🎉 Настройка базы данных завершена успешно!"
echo ""
echo "📋 Следующие шаги:"
echo "1. Проверьте подключение к базе данных"
echo "2. Запустите backend сервер: npm run dev"
echo "3. Проверьте API endpoints"
echo ""
echo "🔗 Полезные команды:"
echo "- Просмотр базы данных: npx prisma studio"
echo "- Сброс базы данных: npx prisma db push --force-reset"
echo "- Применение изменений схемы: npx prisma db push"
