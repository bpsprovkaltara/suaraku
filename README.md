# Suaraku — Tickets, aspirations and feedback

Suaraku is an internal BPS North Kalimantan platform for service tickets, anonymous feedback, an aspirations forum, a knowledge base and WhatsApp notifications. Employees report issues, staff follow up, and anyone can submit feedback without an identity trail.

## Features

- Guided ticket submission, triage, assignment, replies, status changes, analytics and exports.
- Phone app at `/m`: employees report a problem with photos taken on the spot (photos are shrunk to 1920 px and stripped of GPS and other metadata in the browser), follow their reports and read notifications from a bell.
- Zero-knowledge Kritik & Saran: no user, IP or device relation; timestamps round to the day. Monthly reporting is SUPERADMIN-only.
- Aspirations forum with comments, votes and accepted solutions; a knowledge base for help articles.
- WhatsApp notifications through new-reminder with delivery audit.
- Multi-role accounts, password changes and resets, activation, master data and versioned `/api/v1` routes.

UI and domain terms such as `bidang`, `kategori`, `tiket` and `aspirasi` remain Indonesian.

## Technology

| Area | Stack |
|---|---|
| Runtime and packages | Bun 1.4.5, as specified in `package.json` |
| Framework | Next.js 16.5.0 App Router, React 19.2.8, TypeScript 5 |
| Database | PostgreSQL, Prisma 7.8 and PostgreSQL adapter |
| Authentication | NextAuth credentials and Bun password hashing |
| UI and state | BPS shadcn registry copies, Tailwind CSS 4, React Query 5, React Hook Form, Zod 4 |
| Tests | `bun test` and Playwright |

`bun.lock` and manifests are authoritative for resolved versions. Roles are `PEGAWAI`, area-scoped `ADMIN`, `SUPERADMIN` and `PIMPINAN`; each user has one active role selected from their assigned roles, initially the least privileged.

## Quick start

Install Bun 1.4.5 and PostgreSQL. Prepare a disposable local development database, then configure `.env` with `DATABASE_URL` and an `AUTH_SECRET` from `openssl rand -base64 32`. The development seed clears existing tables, so check the target first.

```sh
bun install --frozen-lockfile
cp .env.example .env
bun run db:generate
bun run db:push
bun run db:seed
bun run dev
```

Open <http://localhost:3003>. See [development](docs/development.md) and [testing](docs/testing.md) for setup, scripts, test accounts and disposable databases.

## Deployment

The standalone build runs `.next/standalone/server.js`. Docker uses a multi-stage Bun image, migrations and a non-root runner. Nixpacks/Coolify use `scripts/build-standalone.sh`; do not set `NODE_ENV=production` during build because dev dependencies are required. See [operations](docs/operations.md) for configuration, deployment, seeding, backup and rollback.

## Contributing

Read [AGENTS.md](AGENTS.md). Use test-first reproduction for bugs/features, add negative-path validation tests, preserve other work and review the diff. Regenerate Prisma after schema changes. Use the BPS design system and existing tokens; see [DESIGN](DESIGN.md).

## Security

Never commit credentials or sensitive data. Enforce boundary validation and fail-closed authorization; preserve zero-knowledge feedback, upload checks, outbound webhook SSRF defenses and HMAC verification of incoming raw-body callbacks. Password changes required after login/reset must complete before application access. See [AGENTS](AGENTS.md) and [API](docs/api.md).

## Documentation

| Document | Purpose |
|---|---|
| [AGENTS](AGENTS.md), [CLAUDE](CLAUDE.md) | Agent rules and symlink |
| [DESIGN](DESIGN.md) | Visual direction and component reference |
| [Architecture](docs/architecture.md), [API](docs/api.md), [database](docs/database.md) | Layers, contracts and schema |
| [Development](docs/development.md), [testing](docs/testing.md), [operations](docs/operations.md) | Setup, tests, deployment and recovery |
| [Agent documentation](docs/agents/) | Issue tracking, labels and domain documentation |

This repository is private for BPS North Kalimantan internal use; no public license is granted.
