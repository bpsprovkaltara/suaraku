# Suaraku agent guide

## Project identity

Suaraku is a role-based service-ticket, aspiration and anonymous-feedback application using Next.js, Prisma and PostgreSQL.

## Stack

See `docs/architecture.md` and `README.md`; package manifests and lockfile are authoritative for versions.

## Commands

```sh
bun install --frozen-lockfile
bun run dev
bun run db:generate
bun run typecheck
bun run lint
bun run test
bun run test:coverage
bun run build
```

See `docs/development.md` and `docs/testing.md` for all scripts, migration commands and test database setup. Migration, database push and seeds change data; verify the selected database and authorization. `db:seed` resets a guarded development database; production seed is separate.

## Source of truth

The working tree, manifests, schema and migrations, active implementation and tests precede documentation. Do not expose real environment values or infer deployed settings from examples.

## Structure / Layers

See `docs/architecture.md`. Maintain the existing domain/application, interface adapter and infrastructure boundaries. `ui_kits/` contains static mockups and must never be imported by the app. Domain entities are immutable: use private constructors and factory validation; updates return new instances. Expected business failures use `Result`; do not swallow errors or silently fall back. Routes do not instantiate repositories or expose Prisma rows.

The BPS design-system components in `src/presentation/components/ui/`, `patterns/`, selected hooks and `src/styles/bps-tokens.css` are vendored shadcn registry copies. Do not edit them locally: fix the upstream design-system and pull the reviewed registry update. `bps-ui.lock.json` records the copies; use `node scripts/bps-ui.mjs status`, `update` and `check` (`bun run ui:check`, also in CI). Application-specific components belong outside the vendored folders. UI copy and domain names remain Indonesian. Use `AppShell`, `CommandSearch`, `ConfirmDialog`, `Tabs`, and `Modal`/`Drawer` wrappers; do not add legacy `t-modal`, `t-drawer`, `t-notif`, `t-tsearch` or `t-tabs` classes. New list links using BPS row/link/pagination/filter components use `asChild` or `renderLink`.

## Invariants and flows

- `Kritik & Saran` maps to `anon-feedback`; Forum Aspirasi uses `aspirasi` posts and `forum` comments, votes and accepted solutions.
- `AnonFeedback` is zero-knowledge: no user, IP or device relation, and timestamps round to the day. The monthly report is SUPERADMIN-only.
- Users may hold multiple roles (`PEGAWAI`, `ADMIN`, `SUPERADMIN`, `PIMPINAN`); a session has one active role, defaulting to lowest privilege. Switching is limited to assigned roles. Enforce required password changes before application access, except for Accounts SSO sessions (`authMethod: "sso"`).
- Server components use `requireUser()`/`requireRole()` redirects; APIs use `requireSession()`/`requireRoles()` typed errors mapped to 401/403. Coarse gates belong at HTTP boundaries; ownership belongs in use-case policies through `Actor` checks in `src/core/services/tickets/ticket-authorization.ts` (`canHandleTicket`, `canViewTicket`, `canAssignTicket`), never duplicated in routes. `src/proxy.ts` protects every route except `PUBLIC_PREFIXES` (`/login`, `/daftar`, `/lacak`, `/faq`, `/api/auth`, `/api/webhooks`, `/auth/sso`, `/v/s`); changing that list is security-sensitive. The proxy only reads the JWT, so only the `/login` page, which checks the database, may redirect a signed-in user away from `/login`. The proxy starts the silent Accounts check only for visitors without any session.
- Menara owns `nama`, `nip`, `nipBps`, `unitKerja`, `username`, `nomorWa` and `foto` for linked users. Sync may create `PEGAWAI` accounts requiring password change, but never reactivates disabled users, disables SUPERADMIN, or writes roles, password hash, bidang or initials.
- Ticket notifications go through the rules in `src/core/services/notifications/aturan-notifikasi.ts` and the `KirimanNotifikasi` outbox (push via Firebase); WhatsApp and push texts never carry the ticket title. WhatsApp uses new-reminder's `suaraku` application profile with delivery audit in `WaNotification`. Address Menara-linked users by `menaraPegawaiId` (no phone stored or logged); only local users fall back to their phone. Callbacks verify against `NEW_REMINDER_WEBHOOK_SECRET` and, during the cutover, the legacy `REMINDER_WEBHOOK_SECRET`. Maintain upload and report ownership checks.

## Security

Validate all input at the boundary and fail authorization closed. Store credentials in environment/secret management, never source, fixtures, logs or docs. Uploads require size/count limits, MIME allowlist, magic-byte verification, sanitized storage names and path containment under `UPLOAD_DIR`; reject inline SVG and spoofed content. Configurable outbound webhooks require SSRF protection against credentials, loopback, link-local, metadata and private networks; prefer HTTPS. The incoming `/api/webhooks/new-reminder` verifies HMAC-SHA256 of the raw body with constant-time comparison before parsing. Keep existing abuse guards and minimize personal data in logs.

## How to work

Follow the workspace rules in `../../WORKFLOW.md` when available. For linked worktrees, resolve the workspace from the main checkout using `git rev-parse --path-format=absolute --git-common-dir`. A standalone clone needs only this repository.

Preserve concurrent work. Use test-first reproduction for bugs and features, cover validation failures, verify current framework documentation, and review status and diff before handoff. Use the existing design system, `t-*` classes and HSL tokens; icons come through `presentation/components/icon.tsx`. Do not set `NODE_ENV=production` during the standalone build because build dependencies are required.

## Verification

| Change | Minimum |
|---|---|
| Documentation | Verify claims, links, headings and `git diff --check` |
| Domain/use case | Happy path, errors and authorization/invariant tests |
| Schema/repository | Relevant unit/integration tests, Prisma generation and migration review |
| Route/webhook | Authentication, authorization, validation, status/envelope and HMAC/SSRF negative cases |
| UI | Relevant behavior/state tests and affected critical flows |

Run relevant `bun run typecheck`, `bun run lint` and `bun run test`; report actual results. Changed code targets 80% coverage; preserve configured global thresholds and do not claim unmeasured coverage. Use only disposable test databases.

## Definition of Done

Meet the requested scope, preserve invariants and unrelated work, record proportional verification and limitations, and address review feedback. Do not reset, clean or discard unrelated work, overwrite data or migrations, run database push against shared or production databases, or run production seeds without an explicit target and approval. Commit, deploy, publish, change credentials or mutate shared resources only when explicitly authorized.

<!-- SKILL-ROUTING:START -->
## Skills

| Skill | When to use |
|---|---|
| `verify-suaraku` | Optional: headless browser verification of UI flows and database effects on an isolated test instance (`.claude/skills/verify-suaraku/features/`). |
| `bps-ui-sync` | Pull or update BPS Design System components from the shadcn registry without editing the vendored copies locally. |
<!-- SKILL-ROUTING:END -->

## References

`README.md`, `DESIGN.md`, `docs/architecture.md`, `docs/api.md`, `docs/database.md`, `docs/development.md`, `docs/operations.md`, `docs/testing.md`, `docs/agents/`.
