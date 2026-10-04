#!/usr/bin/env bash
# Создаёт .env-файлы из шаблонов и генерирует секреты. Существующие файлы не перезаписывает.
# Использование: bash scripts/setup-env.sh
set -euo pipefail
cd "$(dirname "$0")/.."

rand() { openssl rand -base64 "$1" | tr -d '\n'; }

make_env() {
  local example=$1 target=$2
  if [[ -f "$target" ]]; then
    echo "• $target уже существует — пропускаю"
    return
  fi
  cp "$example" "$target"
  echo "✓ создан $target"
}

make_env packages/backend/env.example packages/backend/.env
make_env packages/frontend/env.example packages/frontend/.env
make_env packages/telegram-bot/env.example packages/telegram-bot/.env

BOT_SECRET=$(rand 32)
set_if_empty() { # файл ключ значение
  if grep -qE "^$2=$" "$1"; then
    sed -i.bak "s|^$2=$|$2=$3|" "$1" && rm -f "$1.bak"
    echo "  · $1: сгенерирован $2"
  fi
}
set_if_empty packages/backend/.env JWT_SECRET "$(rand 48)"
set_if_empty packages/backend/.env JWT_REFRESH_SECRET "$(rand 48)"
set_if_empty packages/backend/.env ENCRYPTION_KEY "$(rand 32)"
set_if_empty packages/backend/.env BOT_API_SECRET "$BOT_SECRET"
set_if_empty packages/telegram-bot/.env BOT_API_SECRET "$BOT_SECRET"

echo
echo "Готово. Заполните вручную: TELEGRAM_BOT_TOKEN, YOOKASSA_*, AI_* (при необходимости)."
echo "⚠️  ENCRYPTION_KEY нельзя менять после подключения маркетплейсов — сохранённые ключи не расшифруются."
