#!/usr/bin/env bash
# Первичная настройка сервера Ubuntu 22.04/24.04: Docker, файрвол, автообновления безопасности.
# Запуск от root: bash scripts/setup-server.sh
# Для соответствия 152-ФЗ сервер с базой данных должен находиться в РФ.
set -euo pipefail

apt-get update
apt-get install -y ca-certificates curl git ufw unattended-upgrades

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

dpkg-reconfigure -f noninteractive unattended-upgrades

echo "✓ Готово. Дальше: git clone, bash scripts/setup-env.sh, docker compose up -d --build"
echo "  HTTPS: поставьте перед контейнером frontend обратный прокси с TLS (Caddy/nginx + Let's Encrypt)."
