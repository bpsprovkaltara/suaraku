#!/usr/bin/env bash
# Production image build for Nixpacks/Coolify (standalone output).
set -euo pipefail

bun run db:generate
bun run build
cp -r .next/static .next/standalone/.next/static
cp -r public .next/standalone/public
