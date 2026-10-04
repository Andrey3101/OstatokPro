# Сборка из корня репозитория: docker build -f packages/backend/Dockerfile .
FROM node:24-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY packages/backend/package.json packages/backend/
COPY packages/backend/prisma packages/backend/prisma
RUN if [ -f package-lock.json ]; then npm ci -w @ostatokpro/shared -w @ostatokpro/backend; \
    else npm install -w @ostatokpro/shared -w @ostatokpro/backend; fi
COPY packages/shared packages/shared
COPY packages/backend packages/backend
RUN npm run build -w @ostatokpro/shared \
 && npx -w @ostatokpro/backend prisma generate \
 && npm run build -w @ostatokpro/backend

FROM node:24-alpine AS runtime
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/shared/package.json packages/shared/
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/packages/backend/package.json packages/backend/
COPY --from=build /app/packages/backend/dist packages/backend/dist
COPY --from=build /app/packages/backend/prisma packages/backend/prisma
WORKDIR /app/packages/backend
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health >/dev/null || exit 1
# Миграции применяются при старте (prisma migrate deploy), затем запускается API
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
