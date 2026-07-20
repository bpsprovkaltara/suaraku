# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Suaraku — internal staff platform for BPS Kaltara: ticketing (tiket), anonymous feedback (kritik & saran), a public-to-staff aspirations forum (forum aspirasi), a knowledge base (KB), and WhatsApp notifications. Next.js 16 (App Router, React 19), TypeScript strict, PostgreSQL via Prisma (`adapter-pg`), NextAuth v5 credentials. UI and all domain terms are **Indonesian** (bidang, kategori, tiket, kritik-saran, aspirasi, pelapor) — match this when adding text.

## Commands

```bash
pnpm dev            # dev server on :3003 (NOT 3000)
pnpm build          # next build
pnpm lint           # eslint
pnpm type-check     # tsc --noEmit  (run after edits; build also typechecks)
pnpm db:generate    # regenerate Prisma client → src/generated/prisma (run after schema edits)
pnpm db:push        # sync schema to DB (no migration)
pnpm db:migrate     # create + apply a dev migration
pnpm db:seed        # tsx prisma/seed.ts — refuses to run outside a non-prod localhost DB
pnpm db:studio      # Prisma Studio
```

- **Package manager is pnpm.** `pnpm install` needs `GITHUB_TOKEN` in env — `@bpsprovkaltara/design-system` is a private package on GitHub Packages (see `.npmrc`).
- Tests: vitest (`pnpm test`, files in `tests/**/*.test.ts`). "Verify" = `pnpm type-check` + `pnpm lint` + `pnpm test`.
- Env: copy `.env.example` → `.env` (`DATABASE_URL`, `AUTH_SECRET`, `NEXTAUTH_URL`).

## Architecture — Clean Architecture, dependencies point inward

```
app → interface-adapters → presentation → application → infrastructure → core
```

`src/core` is the innermost layer and depends on nothing outward. Import alias is `@/*` → `src/*`.

- **`core/`** — pure domain. `entities/` (classes: private constructor + static `create()` that validates invariants, immutable, `update()` returns a new instance, `toJSON()`). `repositories/` (interfaces + DTOs only). `use-cases/<module>/` (one class per operation, constructor-injected repos, `execute()` returns `Result<T, DomainError>`). `errors/domain-error.ts` (`DomainError` subclasses each carry a stable `.code: ErrorCode`). `auth/Actor.ts` (framework-free identity value object passed to use cases).
- **`shared-kernel/`** — `result.ts` (`Result<T,E>` = `ok()`/`err()` discriminated union) and `error-code.ts`. Use cases push **expected** business failures as `err(...)`; entities/use cases `throw` a `DomainError` only on broken invariants.
- **`infrastructure/`** — `database/repositories/Prisma*Repository.ts` implement core interfaces; each has a private `toDomain(row)` mapper (Prisma rows never leak past this layer). `auth/` holds NextAuth config + `BcryptPasswordHasher`.
- **`application/`** — wiring + delivery glue. `composition/<module>.ts` is the **DI root**: exports `resolve*UseCase()` factories that new up use cases with their Prisma repos. API routes call these resolvers and never instantiate repos directly. Also `auth/session.ts` (server-component guards), `rbac/` (nav + role homes), `policies/`, `errors/` (re-exports core errors as `AppError` + `isAppError`).
- **`interface-adapters/http/`** — REST plumbing: `withErrorMapping` (HOF wrapping route handlers in try/catch), `unwrap(result)` (turns `err` back into a throw for the HTTP boundary), `map-error-to-http` (`.code` → status), `api-response` (`ok`/`created`/`noContent`, all enveloped as `{ data }`), `guard` (`requireSession`, `requireRoles`, `parseBody`/`parseQuery` with Zod).
- **`presentation/`** — `lib/api-client.ts` (`api`/`qs`, base `/api/v1`, unwraps `{ data }`, throws `ApiClientError`), `hooks/use-*.ts` (react-query), `providers/`, `components/`, `styles/chrome.css`.

### Delivery mechanism
**REST API + react-query** — `src/app/api/v1/<module>/route.ts` handlers (`withErrorMapping` → guard → `parseBody` → resolve use case → `unwrap` → `ok/created`), consumed by `presentation/hooks/use-*.ts`. All client data access, including tickets, flows through this surface. Server components act as auth/role shells plus static chrome; they do not fetch ticket data directly.

### Adding a feature module (the established pattern)
entity → repository interface (+ DTOs) → use cases → Zod schema in `shared/validations/` → Prisma repo impl → `application/composition/<module>.ts` resolvers → `app/api/v1/<module>/route.ts` → `presentation/hooks/use-<module>.ts`. Mirror an existing module end-to-end (`bidang` is the canonical simple example; `kategori` shows a use case injecting a second repo to validate a foreign relation).

### Domain modules
Current modules (each follows the pattern above): `bidang`, `kategori`, `tickets`, `aspirasi`, `forum`, `kb`, `anon-feedback`, `feedback-kategori`, `notifications`, `users`, `webhooks`. **Route/UI name ≠ module name in two cases:** the **Kritik & Saran** surface (`/api/v1/kritik-saran/*`, `/kritik-saran` page) is the **`anon-feedback`** module; **Forum Aspirasi** (`/forum`) is the **`aspirasi`** module (posts) plus the **`forum`** module (comments / votes / accepted-solution).
- **users** — multi-role assignment + account ops: self-service password change (`ChangePassword` → `POST /users/me/password`), bulk WhatsApp password reset (`BulkResetPasswords` → `POST /users/reset-passwords`, mints temp passwords via `generate-password.ts` and sets `mustChangePassword`), plus create / update / deactivate. `mustChangePassword` forces a reset on next login.
- **anon-feedback → laporan** — `SubmitAnonFeedback`, `ListAnonFeedback`, and `GetFeedbackReport` (monthly recap of kritik & saran with month-over-month delta, **SUPERADMIN only** → `GET /kritik-saran/report`, rendered at `/laporan`). Still zero-knowledge (see gotchas).
- **WhatsApp** — ticket notifications dispatched via `POST /api/webhooks/new-reminder` (public prefix); delivery rows in `WaNotification`; admin view `/notifikasi` (`wa-notifications` hook). Ticket analytics at `/analitik`, ticket exports via `/tickets/laporan`.

## Auth & RBAC

- Roles: `PEGAWAI`, `ADMIN` (scoped to a `bidangId`), `SUPERADMIN`, `PIMPINAN`. **A user holds a SET of roles** (`User.roles: Role[]`), not one. The session carries both `user.roles` (full set) and `user.role` (the single *active* role). On login the active role defaults to the **lowest-privilege** role in the set (`lowestRole` in `core/entities/role-priority.ts` — security: least privilege by default). A multi-role user switches active role from the profile switcher in `presentation/components/app-shell.tsx`, which calls NextAuth `session.update({ role })`; `infrastructure/auth/auth.config.ts` validates the requested role is in the set before applying. `roleHome` and `NAV_BY_ROLE` key off the active `role`.
- Route protection lives in **`src/proxy.ts`** (Next 16 middleware): everything requires a session except `PUBLIC_PREFIXES` (`/login`, `/lacak`, `/faq`, `/api/auth`, `/api/webhooks`) and `/`. Logged-in users hitting `/login` are sent to their `roleHome`.
- Two guard layers, do not mix: **server components** use `requireUser()`/`requireRole()` from `application/auth/session.ts` (redirect on failure). **API routes** use `requireSession()`/`requireRoles()` from `interface-adapters/http` (throw → mapped to 401/403).
- **Authz placement convention:** coarse **role** gates live at the HTTP boundary (`requireRoles` in the route). Fine-grained **row-level / ownership** rules live in the **use case**, taking an `Actor` and consulting pure predicates (e.g. `canHandleTicket`, `canViewTicket` in `core/use-cases/tickets/ticket-authorization.ts`). Never re-implement ownership checks inline in a route — call the use case.
- Sidebar nav is role-driven via `NAV_BY_ROLE` in `application/rbac/nav.ts`.

## Conventions & gotchas

- Prisma client is generated to `src/generated/prisma` (gitignored, eslint-ignored). After any `schema.prisma` change run `pnpm db:generate`, or imports break.
- `ui_kits/` are static reference mockups (HTML/JSX), **not** application source — eslint-ignored, never imported.
- Styling: `@bpsprovkaltara/design-system` components (`Button`, `Label`, `Badge`, `Toaster`, `TooltipProvider`) + hand-written classes in `presentation/styles/chrome.css` (`t-*`) + HSL CSS-var theming (`hsl(var(--content-secondary))`). Icons go through `presentation/components/icon.tsx` (`<Icon name=... />`, typed `IconName`).
- App-wide providers (`SessionProvider`, react-query `QueryProvider`, tooltip, toaster) are in `src/app/providers.tsx`.
- `AnonFeedback` is a deliberate **zero-knowledge** channel: no user/IP/device link, `createdAt` rounded to the day. Never add identity to it.

## graphify

This project has a graphify knowledge graph at graphify-out/.

Rules:
- Before answering architecture or codebase questions, read graphify-out/GRAPH_REPORT.md for god nodes and community structure
- If graphify-out/wiki/index.md exists, navigate it instead of reading raw files
- After modifying code files in this session, run `python3 -c "from graphify.watch import _rebuild_code; from pathlib import Path; _rebuild_code(Path('.'))"` to keep the graph current
