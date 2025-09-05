#!/bin/bash

# Скрипт автоматической настройки сервера для OstatokPro на Ubuntu
# Использование: ./scripts/setup-server.sh

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функция логирования
log() {
    echo -e "$1"
}

# Функция проверки ошибок
check_error() {
    if [ $? -ne 0 ]; then
        log "${RED}❌ Ошибка: $1${NC}"
        exit 1
    fi
}

log "${BLUE}🚀 Настройка сервера Ubuntu для OstatokPro...${NC}"

# Проверка root прав
if [ "$EUID" -eq 0 ]; then
    log "${RED}❌ Не запускайте скрипт от имени root${NC}"
    exit 1
fi

# Проверка версии Ubuntu
UBUNTU_VERSION=$(lsb_release -rs)
log "${BLUE}📋 Обнаружена Ubuntu версии: $UBUNTU_VERSION${NC}"

if [[ "$UBUNTU_VERSION" < "20.04" ]]; then
    log "${RED}❌ Требуется Ubuntu 20.04 или новее${NC}"
    exit 1
fi

# Обновление системы
log "${BLUE}📦 Обновление системы...${NC}"
sudo apt update && sudo apt upgrade -y
check_error "Ошибка при обновлении системы"

# Установка базовых пакетов
log "${BLUE}📦 Установка базовых пакетов...${NC}"
sudo apt install -y curl wget git unzip software-properties-common \
    apt-transport-https ca-certificates gnupg lsb-release htop vim nano \
    ufw fail2ban nginx postgresql postgresql-contrib redis-server \
    build-essential python3 python3-pip tree net-tools telnet whois \
    dnsutils logrotate rsyslog cron anacron
check_error "Ошибка при установке базовых пакетов"

# Настройка часового пояса и локали
log "${BLUE}🌍 Настройка локали и времени...${NC}"
sudo timedatectl set-timezone Europe/Moscow
sudo locale-gen ru_RU.UTF-8
sudo update-locale LANG=ru_RU.UTF-8

# Установка Docker
log "${BLUE}🐳 Установка Docker...${NC}"
if ! command -v docker &> /dev/null; then
    # Удаление старых версий Docker (если есть)
    sudo apt remove -y docker docker-engine docker.io containerd runc 2>/dev/null || true
    
    # Установка зависимостей
    sudo apt install -y ca-certificates curl gnupg lsb-release
    
    # Добавление GPG ключа Docker
    sudo mkdir -p /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    
    # Настройка репозитория Docker
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    
    # Обновление пакетов и установка Docker
    sudo apt update
    sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    
    # Добавление пользователя в группу docker
    sudo usermod -aG docker $USER
    
    # Включение автозапуска Docker
    sudo systemctl enable docker
    sudo systemctl start docker
    
    log "${GREEN}✅ Docker установлен${NC}"
else
    log "${GREEN}✅ Docker уже установлен: $(docker --version)${NC}"
fi

# Установка Docker Compose (отдельно)
log "${BLUE}🐳 Установка Docker Compose...${NC}"
if ! command -v docker-compose &> /dev/null; then
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    log "${GREEN}✅ Docker Compose установлен${NC}"
else
    log "${GREEN}✅ Docker Compose уже установлен: $(docker-compose --version)${NC}"
fi

# Установка Node.js 18+
log "${BLUE}📦 Установка Node.js 18+...${NC}"
if ! command -v node &> /dev/null || ! node --version | grep -q "v18\|v19\|v20"; then
    # Удаление старых версий Node.js (если есть)
    sudo apt remove -y nodejs npm 2>/dev/null || true
    
    # Добавление репозитория NodeSource
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    
    # Установка Node.js и npm
    sudo apt install -y nodejs
    
    # Установка глобальных пакетов
    sudo npm install -g pm2 yarn
    
    log "${GREEN}✅ Node.js установлен: $(node --version)${NC}"
else
    log "${GREEN}✅ Node.js уже установлен: $(node --version)${NC}"
fi

# Настройка файрвола
log "${BLUE}🔥 Настройка файрвола...${NC}"
# Сброс правил UFW
sudo ufw --force reset

# Настройка политик по умолчанию
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Разрешение SSH (важно сделать это первым!)
sudo ufw allow ssh

# Разрешение веб-трафика
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Разрешение портов приложения
sudo ufw allow 3000/tcp  # Backend API
sudo ufw allow 3001/tcp  # Frontend
sudo ufw allow 5432/tcp  # PostgreSQL (если внешний)
sudo ufw allow 6379/tcp  # Redis (если внешний)

# Включение файрвола
sudo ufw --force enable
log "${GREEN}✅ Файрвол настроен${NC}"

# Настройка Fail2ban
log "${BLUE}🛡️ Настройка Fail2ban...${NC}"
# Создание конфигурации
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local

# Настройка SSH защита
sudo tee /etc/fail2ban/jail.d/sshd.local > /dev/null <<EOF
[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 3600
findtime = 600
EOF

sudo systemctl enable fail2ban
sudo systemctl start fail2ban
log "${GREEN}✅ Fail2ban настроен${NC}"

# Создание пользователя для приложения
log "${BLUE}👤 Создание пользователя для приложения...${NC}"
if ! id "ostatokpro" &>/dev/null; then
    sudo useradd -m -s /bin/bash ostatokpro
    sudo usermod -aG docker ostatokpro
    log "${GREEN}✅ Пользователь ostatokpro создан${NC}"
else
    log "${GREEN}✅ Пользователь ostatokpro уже существует${NC}"
fi

# Создание директорий
log "${BLUE}📁 Создание директорий...${NC}"
sudo mkdir -p /opt/ostatokpro
sudo mkdir -p /opt/backups
sudo mkdir -p /var/log/ostatokpro
sudo chown ostatokpro:ostatokpro /opt/ostatokpro
sudo chown ostatokpro:ostatokpro /opt/backups
sudo chown ostatokpro:ostatokpro /var/log/ostatokpro
log "${GREEN}✅ Директории созданы${NC}"

# Настройка PostgreSQL
log "${BLUE}🐘 Настройка PostgreSQL...${NC}"
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Создание пользователя и базы данных
sudo -u postgres psql <<EOF
-- Создание пользователя для приложения
CREATE USER ostatokpro WITH PASSWORD 'ostatokpro_prod_secure_password';

-- Создание базы данных
CREATE DATABASE ostatokpro OWNER ostatokpro;

-- Предоставление прав
GRANT ALL PRIVILEGES ON DATABASE ostatokpro TO ostatokpro;
GRANT ALL ON SCHEMA public TO ostatokpro;

-- Выход
\q
EOF

# Настройка аутентификации (для локальных подключений)
sudo sed -i "s/local   all             all                                     peer/local   all             all                                     md5/" /etc/postgresql/*/main/pg_hba.conf

# Перезапуск PostgreSQL
sudo systemctl restart postgresql
log "${GREEN}✅ PostgreSQL настроен${NC}"

# Настройка Redis
log "${BLUE}🔴 Настройка Redis...${NC}"
# Настройка Redis
sudo tee /etc/redis/redis.conf > /dev/null <<EOF
# Основные настройки
bind 127.0.0.1
port 6379
timeout 0
tcp-keepalive 300

# Настройки производительности
maxmemory 256mb
maxmemory-policy allkeys-lru

# Логирование
loglevel notice
logfile /var/log/redis/redis-server.log

# Сохранение
save 900 1
save 300 10
save 60 10000

# Безопасность
requirepass ostatokpro_redis_password
EOF

# Создание директории для логов
sudo mkdir -p /var/log/redis
sudo chown redis:redis /var/log/redis

# Включение и запуск Redis
sudo systemctl enable redis-server
sudo systemctl restart redis-server
log "${GREEN}✅ Redis настроен${NC}"

# Настройка Nginx
log "${BLUE}🌐 Настройка Nginx...${NC}"
# Создание директории для сайтов
sudo mkdir -p /var/www/ostatokpro

# Создание конфигурации Nginx
sudo tee /etc/nginx/sites-available/ostatokpro > /dev/null <<EOF
server {
    listen 80;
    server_name _;
    
    # Логи
    access_log /var/log/nginx/ostatokpro_access.log;
    error_log /var/log/nginx/ostatokpro_error.log;
    
    # Frontend
    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # Таймауты
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Backend API
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # Таймауты
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Health check
    location /health {
        proxy_pass http://localhost:3000/health;
        access_log off;
    }
    
    # Gzip сжатие
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/json
        application/javascript
        application/xml+rss
        application/atom+xml
        image/svg+xml;
}
EOF

# Удаление дефолтной конфигурации
sudo rm -f /etc/nginx/sites-enabled/default

# Активация сайта
sudo ln -sf /etc/nginx/sites-available/ostatokpro /etc/nginx/sites-enabled/

# Проверка конфигурации
sudo nginx -t

# Включение и запуск Nginx
sudo systemctl enable nginx
sudo systemctl restart nginx
log "${GREEN}✅ Nginx настроен${NC}"

# Настройка SSL (Let's Encrypt)
log "${BLUE}🔒 Установка Certbot...${NC}"
if ! command -v certbot &> /dev/null; then
    sudo apt install -y certbot python3-certbot-nginx
    log "${GREEN}✅ Certbot установлен${NC}"
else
    log "${GREEN}✅ Certbot уже установлен${NC}"
fi

# Настройка автоматических обновлений
log "${BLUE}🔄 Настройка автоматических обновлений...${NC}"
sudo apt install -y unattended-upgrades

# Создание конфигурации
sudo tee /etc/apt/apt.conf.d/50unattended-upgrades > /dev/null <<EOF
Unattended-Upgrade::Allowed-Origins {
    "\${distro_id}:\${distro_codename}";
    "\${distro_id}:\${distro_codename}-security";
    "\${distro_id}ESMApps:\${distro_codename}-apps-security";
    "\${distro_id}ESM:\${distro_codename}-infra-security";
};

Unattended-Upgrade::Package-Blacklist {
};

Unattended-Upgrade::DevRelease "false";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "false";
Unattended-Upgrade::Automatic-Reboot-Time "02:00";
EOF

sudo dpkg-reconfigure -plow unattended-upgrades
log "${GREEN}✅ Автоматические обновления настроены${NC}"

# Создание systemd сервиса для PM2
log "${BLUE}⚙️ Настройка PM2 systemd...${NC}"
pm2 startup systemd
log "${GREEN}✅ PM2 systemd настроен${NC}"

# Настройка ротации логов
log "${BLUE}📝 Настройка ротации логов...${NC}"
sudo tee /etc/logrotate.d/ostatokpro > /dev/null <<EOF
/var/log/ostatokpro/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 ostatokpro ostatokpro
    postrotate
        systemctl reload nginx
    endscript
}

/var/log/nginx/ostatokpro_*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        systemctl reload nginx
    endscript
}
EOF
log "${GREEN}✅ Ротация логов настроена${NC}"

# Создание скрипта мониторинга
log "${BLUE}📊 Создание скрипта мониторинга...${NC}"
sudo tee /opt/ostatokpro/monitor.sh > /dev/null <<'EOF'
#!/bin/bash
# Скрипт мониторинга OstatokPro

LOG_FILE="/var/log/ostatokpro/monitor.log"
DATE=$(date '+%Y-%m-%d %H:%M:%S')

# Проверка Docker контейнеров
if ! docker-compose ps | grep -q "Up"; then
    echo "$DATE - ERROR: Docker контейнеры не запущены" >> "$LOG_FILE"
    # Перезапуск контейнеров
    cd /opt/ostatokpro && docker-compose up -d
fi

# Проверка использования диска
DISK_USAGE=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -gt 90 ]; then
    echo "$DATE - WARNING: Использование диска: ${DISK_USAGE}%" >> "$LOG_FILE"
fi

# Проверка использования памяти
MEM_USAGE=$(free | awk 'NR==2{printf "%.0f", $3*100/$2}')
if [ "$MEM_USAGE" -gt 90 ]; then
    echo "$DATE - WARNING: Использование памяти: ${MEM_USAGE}%" >> "$LOG_FILE"
fi
EOF

sudo chmod +x /opt/ostatokpro/monitor.sh
sudo chown ostatokpro:ostatokpro /opt/ostatokpro/monitor.sh

# Добавление cron задачи для мониторинга
(crontab -l 2>/dev/null; echo "*/5 * * * * /opt/ostatokpro/monitor.sh") | crontab -
log "${GREEN}✅ Мониторинг настроен${NC}"

# Настройка резервного копирования
log "${BLUE}💾 Настройка резервного копирования...${NC}"
sudo tee /opt/ostatokpro/backup.sh > /dev/null <<'EOF'
#!/bin/bash
# Скрипт резервного копирования OstatokPro

BACKUP_DIR="/opt/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# Создание бэкапа базы данных
if docker-compose ps postgres | grep -q "Up"; then
    cd /opt/ostatokpro
    docker-compose exec -T postgres pg_dump -U ostatokpro ostatokpro > "$BACKUP_DIR/db_backup_$DATE.sql"
    gzip "$BACKUP_DIR/db_backup_$DATE.sql"
fi

# Создание бэкапа файлов
tar -czf "$BACKUP_DIR/app_backup_$DATE.tar.gz" --exclude=node_modules --exclude=.git /opt/ostatokpro

# Удаление старых бэкапов (старше 30 дней)
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +30 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete

echo "Backup completed: $DATE"
EOF

sudo chmod +x /opt/ostatokpro/backup.sh
sudo chown ostatokpro:ostatokpro /opt/ostatokpro/backup.sh

# Добавление cron задачи для бэкапа (ежедневно в 2:00)
(crontab -l 2>/dev/null; echo "0 2 * * * /opt/ostatokpro/backup.sh") | crontab -
log "${GREEN}✅ Резервное копирование настроено${NC}"

# Настройка sudo прав для пользователя ostatokpro
log "${BLUE}🔐 Настройка sudo прав...${NC}"
echo "ostatokpro ALL=(ALL) NOPASSWD: /usr/bin/docker, /usr/bin/docker-compose, /usr/bin/systemctl" | sudo tee /etc/sudoers.d/ostatokpro
log "${GREEN}✅ Sudo права настроены${NC}"

# Финальная информация
log "${GREEN}🎉 Настройка сервера завершена!${NC}"
log "${BLUE}📋 Следующие шаги:${NC}"
log "${YELLOW}1. Клонируйте репозиторий: git clone <url> /opt/ostatokpro${NC}"
log "${YELLOW}2. Настройте переменные окружения: ./setup-env.sh --production${NC}"
log "${YELLOW}3. Запустите развертывание: ./scripts/deploy.sh --backup${NC}"
log "${YELLOW}4. Настройте SSL: sudo certbot --nginx -d your-domain.com${NC}"
log "${BLUE}📊 Мониторинг:${NC}"
log "${GREEN}   Логи: /var/log/ostatokpro/${NC}"
log "${GREEN}   Бэкапы: /opt/backups/${NC}"
log "${GREEN}   Мониторинг: crontab -l${NC}"
log "${BLUE}🔐 Данные для подключения:${NC}"
log "${GREEN}   PostgreSQL: ostatokpro / ostatokpro_prod_secure_password${NC}"
log "${GREEN}   Redis: ostatokpro_redis_password${NC}"

# Перезагрузка для применения всех изменений
log "${BLUE}🔄 Рекомендуется перезагрузить сервер для применения всех изменений${NC}"
read -p "Перезагрузить сервер сейчас? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    sudo reboot
fi 