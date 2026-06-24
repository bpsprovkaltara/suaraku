# Suaraku

> Internal ticketing & anonymous-feedback platform for BPS Kaltara — employees report issues, handlers resolve them, and anyone can submit zero-knowledge kritik & saran.

![version](https://img.shields.io/badge/version-0.1.0-blue)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6)
![license](https://img.shields.io/badge/license-private-lightgrey)

## Features

- **Ticketing** — employees create tickets through a guided wizard; handlers triage an inbox, assign, reply, change status, and close.
- **Role-based access** — four roles (`PEGAWAI`, `ADMIN`, `SUPERADMIN`, `PIMPINAN`) with per-role navigation, route protection, and bidang-scoped admins.
- **Kritik & Saran** — zero-knowledge anonymous feedback channel (no user/IP/device link; timestamps rounded to the day).
- **Master data** — manage bidang (divisions), kategori (categories), users, and knowledge-base articles.
- **REST API** — versioned `/api/v1` surface with uniform response envelopes and centralized error mapping.
- **Clean Architecture** — domain-centric layering with dependency-injected use cases and a `Result`-typed error channel.

## Tech stack

| Layer | Technology | Version |
| --- | --- | --- |
| Framework | Next.js (App Router) | 16.2.4 |
| UI | React / React DOM | 19.2.4 |
| Language | TypeScript | 5.9.3 |
| Auth | NextAuth | 5.0.0-beta.31 |
| ORM | Prisma + @prisma/client | 7.8.0 |
| DB driver | @prisma/adapter-pg / pg | 7.8.0 / 8.21.0 |
| Data fetching | @tanstack/react-query | 5.101.0 |
| Validation | Zod | 4.4.3 |
| Forms | react-hook-form | 7.78.0 |
| Styling | Tailwind CSS | 4.3.0 |
| Design system | @bpsprovkaltara/design-system | 4.1.0 |
| Icons | lucide-react | 1.17.0 |
| Hashing | bcryptjs | 3.0.3 |

## Prerequisites

- **Node.js** ≥ 20 (developed on 22.14)
- **pnpm** 10.30 (`packageManager` pinned)
- **PostgreSQL** ≥ 14
- **GITHUB_TOKEN** with `read:packages` — `@bpsprovkaltara/design-system` is served from GitHub Packages (see `.npmrc`)

## Quick start

```bash
git clone <repo-url> suaraku && cd suaraku
export GITHUB_TOKEN=<your-token>   # needed to install the private design-system
pnpm install
cp .env.example .env               # then fill DATABASE_URL + AUTH_SECRET
pnpm db:generate && pnpm db:push && pnpm db:seed
pnpm dev                           # http://localhost:3003
```

## Environment variables

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | — | PostgreSQL connection string |
| `AUTH_SECRET` | yes | — | NextAuth v5 signing secret (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | yes | `http://localhost:3003` | App base URL |
| `NODE_ENV` | no | `development` | Runtime env; the seed script refuses to run unless non-prod on localhost |
| `UPLOAD_DIR` | no | `./var/uploads` | Attachment storage directory |
| `PORT` | no | `3003` | Informational — `dev`/`start` scripts hardcode `-p 3003` |
| `GITHUB_TOKEN` | install only | — | Auth for the private design-system package (`.npmrc`) |

## Available scripts

| Script | Description |
| --- | --- |
| `pnpm dev` | Start dev server on port 3003 |
| `pnpm build` | Production build (also type-checks) |
| `pnpm start` | Serve the production build on port 3003 |
| `pnpm lint` | Run ESLint |
| `pnpm type-check` | `tsc --noEmit` |
| `pnpm db:generate` | Generate the Prisma client → `src/generated/prisma` |
| `pnpm db:push` | Sync schema to the database (no migration) |
| `pnpm db:migrate` | Create + apply a dev migration |
| `pnpm db:seed` | Seed data (`tsx prisma/seed.ts`; localhost non-prod only) |
| `pnpm db:studio` | Open Prisma Studio |

Verification = `pnpm type-check` + `pnpm lint` + `pnpm test`.

## Folder structure

```
src/
├── app/                 # Next.js App Router — pages, layouts, /api/v1 routes
├── core/                # Domain layer: entities, use-cases, repository interfaces, errors
├── application/         # Composition root (DI), auth/RBAC, policies
├── infrastructure/      # Prisma repository implementations, NextAuth + password hashing
├── interface-adapters/  # HTTP plumbing: guards, error mapping, response envelopes
├── presentation/        # Client hooks (react-query), api-client, components, styles
├── shared/              # Zod validation schemas
├── shared-kernel/       # Result type + error codes (cross-layer primitives)
├── generated/           # Generated Prisma client (gitignored)
└── types/               # Ambient type augmentation (e.g. next-auth)
prisma/                  # schema.prisma + seed
docs/                    # Supplementary docs
ui_kits/                 # Static reference mockups (not application source)
```

## Documentation

- [CLAUDE.md](./CLAUDE.md) — architecture, conventions, and the feature-module pattern
- [docs/design-system-notes.md](./docs/design-system-notes.md) — design-system usage notes

## License

Private / internal — BPS Kaltara. `"private": true`; no public license is granted.


INITIAL_USER_PASSWORD="suaraku123" node_modules/.bin/tsx prisma/seed-prod.ts
