# Build context: repo kökü (shared/ ve src/content/types.ts sözleşme için gerekli).
#   docker build -f server/Dockerfile .

FROM node:22-alpine AS build
WORKDIR /repo/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY shared /repo/shared
COPY src/content/types.ts /repo/src/content/types.ts
COPY server/tsconfig.json ./
COPY server/src ./src
RUN npx tsc --noEmit
# Tek dosyalık bundle: çalışma imajında node_modules gerekmez.
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production PORT=8787
WORKDIR /app
COPY --from=build --chown=node:node /repo/server/dist ./dist
COPY --chown=node:node server/migrations ./migrations
USER node
EXPOSE 8787
CMD ["node", "dist/index.js"]
