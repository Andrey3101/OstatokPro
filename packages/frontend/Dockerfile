# Сборка из корня репозитория: docker build -f packages/frontend/Dockerfile .
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY packages/frontend/package.json packages/frontend/
RUN if [ -f package-lock.json ]; then npm ci -w @ostatokpro/shared -w @ostatokpro/frontend; \
    else npm install -w @ostatokpro/shared -w @ostatokpro/frontend; fi
COPY packages/shared packages/shared
COPY packages/frontend packages/frontend
# Адрес API подставляется при сборке (Vite); по умолчанию — тот же домен, /api
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build -w @ostatokpro/shared && npm run build -w @ostatokpro/frontend

# Непривилегированный nginx (порт 8080)
FROM nginxinc/nginx-unprivileged:1.29-alpine AS runtime
COPY packages/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/packages/frontend/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
