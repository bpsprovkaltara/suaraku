# syntax=docker/dockerfile:1.7

# ─────────────────────────────────────────────────────────────────────────────
# Suaraku — multi-stage build
#   deps     → full dependency install (private GitHub Packages via secret)
#   builder  → prisma generate + next build (standalone output)
#   migrator → ships prisma CLI + schema to run `migrate deploy` at deploy time
#   runner   → slim, non-root Next.js standalone server
# ─────────────────────────────────────────────────────────────────────────────

FROM node:24-bookworm-slim AS base
ENV PNPM_HOME="/pnpm" \
    PATH="/pnpm:$PATH" \
    NEXT_TELEMETRY_DISABLED=1
RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && corepack enable
WORKDIR /app

# ── deps ─────────────────────────────────────────────────────────────────────
# Private package @bpsprovkaltara/design-system needs GITHUB_TOKEN at install time.
# Set as build-arg / build-time env (Coolify: "Available at Buildtime").
FROM base AS deps
COPY package.json pnpm-lock.yaml .npmrc ./
# pnpm tidak lagi mengekspansi ${GITHUB_TOKEN} dari .npmrc proyek, jadi token
# ditulis ke konfigurasi pnpm tingkat user lalu dihapus dalam RUN yang sama.
# Sumber: build secret bila ada, kalau tidak build arg. ARG hanya ada di stage
# deps, yang tidak ikut ke image runner.
ARG GITHUB_TOKEN
RUN --mount=type=secret,id=GITHUB_TOKEN \
    TOKEN="$(cat /run/secrets/GITHUB_TOKEN 2>/dev/null || true)"; \
    TOKEN="${TOKEN:-$GITHUB_TOKEN}"; \
    { test -n "$TOKEN" || { echo "GITHUB_TOKEN tidak ada: isi sebagai build secret atau build arg." >&2; exit 1; }; } \
    && pnpm config set //npm.pkg.github.com/:_authToken "$TOKEN" \
    && pnpm install --frozen-lockfile \
    && pnpm config delete //npm.pkg.github.com/:_authToken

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

# Migration toolchain, isolated from the slim standalone app under /migrate.
# The entrypoint runs `prisma migrate deploy` against this on every container
# start (idempotent) so deploys are always schema-current. Seeding stays a
# separate one-shot (`pnpm exec tsx prisma/seed-prod.ts`), never on boot.
COPY --from=migrator /app/node_modules /migrate/node_modules
COPY --from=migrator /app/prisma /migrate/prisma
COPY --from=migrator /app/package.json /migrate/package.json
COPY --from=migrator /app/prisma.config.ts /migrate/prisma.config.ts
COPY --from=builder /app/src/generated/prisma /migrate/src/generated/prisma
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Writable uploads dir owned by the unprivileged `node` user.
RUN mkdir -p /app/var/uploads && chown -R node:node /app/var

USER node
EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3003)+'/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["node", "server.js"]
