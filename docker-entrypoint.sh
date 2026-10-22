#!/bin/sh
# Run pending DB migrations once, then start the Next.js standalone server.
# The migration toolchain (prisma CLI + schema + migrations) lives under /migrate,
# isolated from the slim standalone app in /app. DATABASE_URL comes from the env
# (Coolify / docker -e); prisma.config.ts reads it.
set -e

cd /migrate

# DB may not be reachable the instant the container starts (Coolify/compose race).
# Retry a bounded number of times before giving up.
attempts=10
i=1
while [ "$i" -le "$attempts" ]; do
  echo "[entrypoint] prisma migrate deploy (attempt $i/$attempts)..."
  if bun node_modules/prisma/build/index.js migrate deploy; then
    echo "[entrypoint] migrations up to date."
    break
  fi
  if [ "$i" -eq "$attempts" ]; then
    echo "[entrypoint] migrate failed after $attempts attempts — aborting." >&2
    exit 1
  fi
  i=$((i + 1))
  sleep 3
done

echo "[entrypoint] starting server."
cd /app
exec "$@"
