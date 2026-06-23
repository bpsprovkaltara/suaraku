# syntax=docker/dockerfile:1.7

# ─────────────────────────────────────────────────────────────────────────────
# Suaraku — multi-stage build
#   deps     → full dependency install (private GitHub Packages via secret)
#   builder  → prisma generate + next build (standalone output)
#   migrator → ships prisma CLI + schema to run `migrate deploy` at deploy time
#   runner   → slim, non-root Next.js standalone server
# ─────────────────────────────────────────────────────────────────────────────

FROM node:22-bookworm-slim AS base
ENV PNPM_HOME="/pnpm" \
    PATH="/pnpm:$PATH" \
    NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

# ── deps ─────────────────────────────────────────────────────────────────────
# GITHUB_TOKEN is mounted as a BuildKit secret so it never lands in an image layer.
# .npmrc maps @bpsprovkaltara → GitHub Packages and reads ${GITHUB_TOKEN} from env.
FROM base AS deps
COPY package.json pnpm-lock.yaml .npmrc ./
RUN --mount=type=secret,id=github_token \
    GITHUB_TOKEN="$(cat /run/secrets/github_token)" \
    pnpm install --frozen-lockfile

# ── builder ──────────────────────────────────────────────────────────────────
FROM base AS builder
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Generate the Prisma client (→ src/generated/prisma) then build the standalone app.
RUN pnpm db:generate && pnpm build

# ── migrator ─────────────────────────────────────────────────────────────────
# Used by the one-shot `migrate` compose service: `prisma migrate deploy`.
FROM base AS migrator
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json pnpm-lock.yaml prisma.config.ts ./
COPY prisma ./prisma
COPY --from=builder /app/src/generated/prisma ./src/generated/prisma
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]

# ── runner ───────────────────────────────────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3003 \
    HOSTNAME=0.0.0.0 \
    UPLOAD_DIR=/app/var/uploads

# Standalone output bundles only the traced production deps.
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Writable uploads dir owned by the unprivileged `node` user.
RUN mkdir -p /app/var/uploads && chown -R node:node /app/var

USER node
EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3003)+'/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
