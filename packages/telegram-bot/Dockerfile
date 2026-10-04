# Сборка из корня репозитория: docker build -f packages/telegram-bot/Dockerfile .
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/telegram-bot/package.json packages/telegram-bot/
RUN if [ -f package-lock.json ]; then npm ci -w @ostatokpro/telegram-bot; else npm install -w @ostatokpro/telegram-bot; fi
COPY packages/telegram-bot packages/telegram-bot
RUN npm run build -w @ostatokpro/telegram-bot

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/telegram-bot/package.json packages/telegram-bot/
COPY --from=build /app/packages/telegram-bot/dist packages/telegram-bot/dist
WORKDIR /app/packages/telegram-bot
USER node
CMD ["node", "dist/index.js"]
