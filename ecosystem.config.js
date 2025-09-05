module.exports = {
  apps: [
    {
      name: 'ostatokpro-backend',
      script: 'packages/backend/dist/index.js',
      cwd: '/opt/ostatokpro',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      env_file: 'packages/backend/.env',
      log_file: '/var/log/ostatokpro/backend.log',
      out_file: '/var/log/ostatokpro/backend-out.log',
      error_file: '/var/log/ostatokpro/backend-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_memory_restart: '1G',
      restart_delay: 4000,
      max_restarts: 10,
      min_uptime: '10s',
      watch: false,
      ignore_watch: ['node_modules', 'logs'],
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 8000
    },
    {
      name: 'ostatokpro-frontend',
      script: 'packages/frontend/dist/index.html',
      cwd: '/opt/ostatokpro',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      env_file: 'packages/frontend/.env',
      log_file: '/var/log/ostatokpro/frontend.log',
      out_file: '/var/log/ostatokpro/frontend-out.log',
      error_file: '/var/log/ostatokpro/frontend-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_memory_restart: '512M',
      restart_delay: 4000,
      max_restarts: 10,
      min_uptime: '10s',
      watch: false,
      ignore_watch: ['node_modules', 'logs'],
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 8000
    },
    {
      name: 'ostatokpro-telegram-bot',
      script: 'packages/telegram-bot/dist/index.js',
      cwd: '/opt/ostatokpro',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production'
      },
      env_file: 'packages/telegram-bot/.env',
      log_file: '/var/log/ostatokpro/telegram-bot.log',
      out_file: '/var/log/ostatokpro/telegram-bot-out.log',
      error_file: '/var/log/ostatokpro/telegram-bot-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      max_memory_restart: '256M',
      restart_delay: 4000,
      max_restarts: 10,
      min_uptime: '10s',
      watch: false,
      ignore_watch: ['node_modules', 'logs'],
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 8000
    }
  ],

  deploy: {
    production: {
      user: 'ostatokpro',
      host: 'localhost',
      ref: 'origin/main',
      repo: 'git@github.com:your-username/ostatokpro.git',
      path: '/opt/ostatokpro',
      'pre-deploy-local': '',
      'post-deploy': 'npm run install:all && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
}; 