# Database

## Overview

Suaraku uses PostgreSQL and Prisma 7.8 with the PostgreSQL adapter. The current model and constraints are defined in [schema.prisma](../prisma/schema.prisma); migrations live in `prisma/migrations/`. The datasource URL is configured through the environment.

## Entity relationship diagram

```mermaid
erDiagram
  Bidang ||--o{ Kategori : groups
  User ||--o{ Ticket : reports
  Kategori ||--o{ Ticket : categorizes
  User ||--o{ Aspirasi : reports
  Aspirasi ||--o{ ForumComment : contains
  Voting ||--o{ VotingKategori : contains
  VotingKategori ||--o{ VotingKandidat : contains
  VotingKandidat ||--o{ VotingSuara : receives
```

## Tables

The schema defines these models. Consult the schema for fields, primary keys, uniqueness, indexes and relation deletion policies:

- `Bidang`
- `Kategori`
- `User`
- `Ticket`
- `Aspirasi`
- `TicketEvent`
- `Attachment`
- `KbArticle`
- `AnonFeedback`
- `FeedbackKategori`
- `NomorKode`
- `Notification`
- `Webhook`
- `LoginThrottle`
- `WaNotification`
- `PerangkatPush`
- `KirimanNotifikasi`
- `ForumComment`
- `ForumVote`
- `MenaraSyncState`
- `Voting`
- `VotingKategori`
- `VotingKandidat`
- `VotingSuara`

### Ticket and aspirasi codes

`NomorKode` holds the last number issued per prefix (`TKT-2027-`, `ASP-2027-`). `src/infrastructure/database/nomor-kode.ts` increments it in the same transaction that inserts the row, so concurrent submissions get different codes and the code of a deleted ticket is not issued again. The counter also catches up with higher codes written outside that function.

### Anonymous feedback

`AnonFeedback.id` is a random UUID. Do not use `cuid()` there: it encodes the submission time. `createdAt` holds only the local (WITA) date, stored as midnight UTC.

### Ticket SLA

`Kategori.slaJam` is the optional resolution target in calendar hours (1–2160; `null` means no SLA). When a ticket is created, `Ticket.tenggatAt` is set to the creation time plus that target, so a later change to the category only affects new tickets. The clock pauses while a ticket is `TERTUNDA`: `tertundaSejak` records the start and the deadline moves by the paused duration when the ticket resumes. `diselesaikanAt` records the first `SELESAI` transition and decides whether the target was met. The reminder job writes `slaMendekatiAt`, `slaTerlampauiAt`, `slaPengingatKe` and `slaPengingatAt` so each notice is sent once. Rules live in `src/core/services/tickets/sla-policy.ts`.

## Enums

`Role`, `TicketStatus`, `Priority`, `TicketEventType`, `NotifEvent`, `WaStatus`, `JenisKelamin`, `MenaraSyncStatus`. Their values are defined in the schema.

## Indexing strategy

Foreign-key and query indexes are declared with `@@index`; unique identities and vote constraints use `@unique` or `@@unique`. Check the schema and migration SQL before changing any constraint.

## Migrations

The migration directories present in this revision, in order:

- `20260610011213_init`
- `20260623000000_user_nip_fields`
- `20260624000000_sync_schema_drift`
- `20260625000000_multi_role_and_must_change_password`
- `20260625000001_aspirasi_forum`
- `20260808010000_menara_pegawai_sync`
- `20260810000000_voting`
- `20260811040000_voting_share_token`
- `20260812000000_add_user_email`
- `20260813000000_voting_ditutup_paksa`
- `20260814000000_login_throttle`
- `20260815102758_add_user_jenis_kelamin`
- `20261229000000_menara_konflik_reaktivasi`

Create a development migration with `bun run db:migrate` against an explicitly selected development database. Deployment uses `prisma migrate deploy`; see the Docker migrator configuration. Never point migration or test setup at a shared database unintentionally.

## Seeding

`bun run db:seed` resets a guarded local development database and loads demo data; it is destructive. `bun run db:seed:prod` is a separate production seed and requires `INITIAL_USER_PASSWORD`. See [testing](testing.md#development-seed).

## Data access rules

Repositories implement persistence boundaries in `src/infrastructure`; authorization and ownership are enforced in use cases. Anonymous feedback has no user, IP or device relation and timestamps are rounded to the day. Menara-owned attributes must follow the sync rules in [AGENTS.md](../AGENTS.md).
