# syntax=docker/dockerfile:1.7

# ─────────────────────────────────────────────────────────────────────────────
# Suaraku — multi-stage build
#   deps     → full dependency install (private GitHub Packages via secret)
#   builder  → prisma generate + next build (standalone output)
#   migrator → ships prisma CLI + schema to run `migrate deploy` at deploy time
#   runner   → slim, non-root Next.js standalone server
# ─────────────────────────────────────────────────────────────────────────────

FROM node:24-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=oven/bun:1.3.14-slim /usr/local/bin/bun /usr/local/bin/bun
# Hanya binary yang disalin; bunx (dipakai preinstall) adalah symlink ke bun.
RUN ln -s bun /usr/local/bin/bunx
WORKDIR /app

# ── deps ─────────────────────────────────────────────────────────────────────
# Private package @bpsprovkaltara/design-system needs GITHUB_TOKEN at install time.
# Set as build-arg / build-time env (Coolify: "Available at Buildtime").
FROM base AS deps
COPY package.json bun.lock .npmrc ./
# Token ditambahkan ke .npmrc stage ini lalu dihapus dalam RUN yang sama.
# Sumber: build secret bila ada, kalau tidak build arg. ARG hanya ada di stage
# deps, yang tidak ikut ke image runner.
ARG GITHUB_TOKEN
RUN --mount=type=secret,id=GITHUB_TOKEN \
    TOKEN="$(cat /run/secrets/GITHUB_TOKEN 2>/dev/null || true)"; \
    TOKEN="${TOKEN:-$GITHUB_TOKEN}"; \
    { test -n "$TOKEN" || { echo "GITHUB_TOKEN tidak ada: isi sebagai build secret atau build arg." >&2; exit 1; }; } \
    && printf '\n//npm.pkg.github.com/:_authToken=%s\n' "$TOKEN" >> .npmrc \
    && bun install --frozen-lockfile \
    && rm .npmrc

# ── builder ──────────────────────────────────────────────────────────────────
FROM base AS builder
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Generate the Prisma client (→ src/generated/prisma) then build the standalone app.
RUN bun run db:generate && bun run build

# ── migrator ─────────────────────────────────────────────────────────────────
# Used by the one-shot `migrate` compose service: `prisma migrate deploy`.
FROM base AS migrator
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json bun.lock prisma.config.ts ./
COPY prisma ./prisma
COPY --from=builder /app/src/generated/prisma ./src/generated/prisma
CMD ["node_modules/.bin/prisma", "migrate", "deploy"]

# ── runner ───────────────────────────────────────────────────────────────────
# Build tetap di Node (pola menara: `bun --bun next build` gagal prerender);
# server standalone dan CLI prisma berjalan di Bun.
FROM oven/bun:1.3.14-slim AS runner
RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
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
# separate one-shot (`bun prisma/seed-prod.ts`), never on boot.
COPY --from=migrator /app/node_modules /migrate/node_modules
COPY --from=migrator /app/prisma /migrate/prisma
COPY --from=migrator /app/package.json /migrate/package.json
COPY --from=migrator /app/prisma.config.ts /migrate/prisma.config.ts
COPY --from=builder /app/src/generated/prisma /migrate/src/generated/prisma
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Writable uploads dir owned by the unprivileged `bun` user.
RUN mkdir -p /app/var/uploads && chown -R bun:bun /app/var

USER bun
EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD bun -e "fetch('http://127.0.0.1:'+(process.env.PORT||3003)+'/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["bun", "server.js"]
