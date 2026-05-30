FROM node:20-alpine AS base
RUN apk add --no-cache openssl
RUN npm install -g pnpm@9.15.4
WORKDIR /app

# ─── Install dependencies ───────────────────────────────────────────────────
FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/package.json ./apps/api/package.json
RUN pnpm install --frozen-lockfile

# ─── Build shared package ───────────────────────────────────────────────────
FROM deps AS build-shared
COPY packages/shared ./packages/shared
COPY tsconfig.base.json ./
RUN pnpm --filter @digi-twin/shared build

# ─── Build API (generate Prisma client, then compile TypeScript) ────────────
FROM build-shared AS build-api
COPY apps/api ./apps/api
RUN cd apps/api && npx prisma generate
RUN pnpm --filter @digi-twin/api build

# ─── Production image ───────────────────────────────────────────────────────
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl
RUN npm install -g pnpm@9.15.4
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 apiuser

COPY --from=build-api /app/package.json ./
COPY --from=build-api /app/pnpm-workspace.yaml ./
COPY --from=build-api /app/pnpm-lock.yaml* ./
COPY --from=build-api /app/packages/shared ./packages/shared
COPY --from=build-api /app/apps/api ./apps/api
COPY --from=build-api /app/node_modules ./node_modules

RUN mkdir -p /app/uploads && chown -R apiuser:nodejs /app/uploads
RUN chown -R apiuser:nodejs /app

USER apiuser

ENV NODE_ENV=production
ENV UPLOAD_DIR=/app/uploads

EXPOSE 3001

CMD ["sh", "-c", "cd apps/api && npx prisma migrate deploy && node dist/db/seed.js && node dist/index.js"]
