#!/usr/bin/env bash
# Обновление продакшена на сервере с Docker: бэкап БД → git pull → пересборка → проверка.
# Использование: bash scripts/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."

BACKUP_DIR=${BACKUP_DIR:-./backups}
mkdir -p "$BACKUP_DIR"

if docker compose ps --status running postgres >/dev/null 2>&1; then
  file="$BACKUP_DIR/ostatokpro_$(date +%Y%m%d_%H%M%S).sql.gz"
  echo "→ резервная копия БД: $file"
  docker compose exec -T postgres pg_dump -U ostatokpro ostatokpro | gzip > "$file"
  # храним 14 последних копий
  ls -1t "$BACKUP_DIR"/*.sql.gz | tail -n +15 | xargs -r rm --
fi

echo "→ обновление кода"
git pull --ff-only

echo "→ сборка и перезапуск"
docker compose up -d --build --remove-orphans

echo "→ проверка здоровья"
for _ in $(seq 1 30); do
  if docker compose exec -T backend wget -qO- http://127.0.0.1:3000/health >/dev/null 2>&1; then
    echo "✓ API работает"
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 2
done
echo "✗ API не отвечает — смотрите: docker compose logs backend" >&2
exit 1
