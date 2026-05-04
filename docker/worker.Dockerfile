# syntax=docker/dockerfile:1.7
# Worker process for the async scoring pipeline.
# Same Node codebase as the web tier, different entry point: scripts/worker.ts.
#
# Why a separate image instead of reusing the web image:
#   - Smaller (no Next.js runtime, no static assets)
#   - Different scaling profile in production (CPU-bound vs request-bound)
#   - Different env vars and lifecycle (no HTTP port, no healthcheck endpoint)

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
# tsx + production deps. We don't need Next.js bits in the worker but they're
# in the same package.json — the resulting image is still smaller than the
# web image because we skip the .next build step.
RUN npm ci

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup -S app && adduser -S app -G app

# Copy node_modules and app source. We run via tsx to avoid a separate build
# step for the worker — the codebase is small (~1.5K lines for scripts +
# lib/ml + lib/queue + lib/seed) so cold-start cost is negligible.
COPY --from=deps --chown=app:app /app/node_modules ./node_modules
COPY --chown=app:app package.json ./
COPY --chown=app:app tsconfig.json ./
COPY --chown=app:app scripts ./scripts
COPY --chown=app:app lib ./lib
COPY --chown=app:app types ./types

USER app

# No EXPOSE — the worker doesn't serve HTTP. Health is observed via Redis
# (BullMQ stores worker state) and via stdout logs.

CMD ["npx", "tsx", "scripts/worker.ts"]
