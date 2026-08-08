# CLAUDE.md

Panduan mandiri ini berlaku bagi Claude saat bekerja di repository Suaraku.

## Identitas proyek

Suaraku adalah platform internal BPS Kaltara untuk tiket, kritik dan saran
anonim, forum aspirasi publik-ke-pegawai, knowledge base, dan notifikasi
WhatsApp. UI serta istilah domain memakai bahasa Indonesia (`bidang`,
`kategori`, `tiket`, `kritik-saran`, `aspirasi`, `pelapor`); pertahankan istilah
itu saat menambah copy.

## Sumber kebenaran

- Perilaku berjalan dan invariant: `src/`, `prisma/schema.prisma`, dan test di
  `tests/`.
- Versi, script, serta package manager: `package.json`, `pnpm-lock.yaml`, dan
  `.node-version`.
- Environment/deployment: `.env.example`, `next.config.ts`, `Dockerfile`,
  `docker-compose.yml`, `nixpacks.toml`, serta script terkait.
- Dokumen membantu orientasi. Jika bertentangan dengan source, schema, manifest,
  atau test, ikuti artefak executable lalu perbarui dokumentasi dalam scope.

## Stack terverifikasi

| Concern | Pilihan |
|---|---|
| Runtime | Node **24** (`.node-version`; `engines.node >=22.12.0`) |
| Framework | Next.js **16.2.5** App Router, React **19.2.4** |
| Bahasa | TypeScript 5, `strict: true`, target ES2017 |
| Database | PostgreSQL, Prisma **7.8.0**, `@prisma/adapter-pg` |
| Auth | NextAuth v5 credentials |
| Data client | REST `/api/v1` + TanStack React Query 5 |
| Form/validasi | React Hook Form, resolvers, Zod 4 |
| UI | `@bpsprovkaltara/design-system` 4.5.x, Tailwind CSS 4, Lucide, Motion |
| Package manager | pnpm yang dipin oleh `packageManager` |

## Command

```bash
pnpm dev            # dev server :3003, bukan :3000
pnpm build          # next build, output standalone
pnpm start          # production server :3003
pnpm lint           # eslint
pnpm type-check     # tsc --noEmit
pnpm test           # vitest run
pnpm test:watch     # vitest watch
pnpm db:generate    # generate Prisma client ke src/generated/prisma
pnpm db:push        # sinkronisasi schema tanpa migration
pnpm db:migrate     # buat dan terapkan dev migration
pnpm db:seed        # seed non-production localhost
pnpm db:seed:prod   # seed production; butuh INITIAL_USER_PASSWORD
pnpm db:studio      # Prisma Studio
```

- Package manager proyek adalah pnpm. `pnpm install` memerlukan `GITHUB_TOKEN`
  dari environment karena design system berasal dari GitHub Packages privat.
- Vitest membaca `tests/**/*.test.ts` di environment `node` dengan alias `@` ke
  `src`.
- Verifikasi standar adalah `pnpm type-check`, `pnpm lint`, lalu `pnpm test`.
  Jalankan gate yang proporsional dengan scope dan laporkan kegagalan apa adanya.

## Environment

Salin `.env.example` ke `.env`; jangan commit nilai riil.

| Variable | Fungsi |
|---|---|
| `DATABASE_URL` | koneksi PostgreSQL |
| `AUTH_SECRET` | secret NextAuth; buat dengan nilai acak kuat |
| `NEXTAUTH_URL` | base URL aplikasi, default lokal `http://localhost:3003` |
| `UPLOAD_DIR` | storage lampiran, default `./var/uploads` |
| `PORT` | port server, 3003 |
| `REMINDER_API_URL` / `REMINDER_API_KEY` | REST `new-reminder`; format key `nrk_…` |
| `REMINDER_WEBHOOK_SECRET` | HMAC callback; sama dengan `NOTIFY_WEBHOOK_SECRET` di `new-reminder` |
| `APP_PUBLIC_URL` | base URL yang dapat dijangkau worker untuk `callbackUrl`; fallback ke `NEXTAUTH_URL` |
| `INITIAL_USER_PASSWORD` | password seed production, minimal 8 karakter dan tanpa default lemah |
| `MENARA_BASE_URL` | base URL direktori kepegawaian Menara |
| `MENARA_API_KEY` | API key client `suaraku` scope `pegawai:read`, diterbitkan di Menara |
| `MENARA_READ_ONLY` | `"true"` mengunci profil user tertaut Menara agar hanya diubah lewat sync |

## Arsitektur

Dependency Clean Architecture mengarah ke dalam:

```text
app → interface-adapters → presentation → application → infrastructure → core
```

`src/core` tidak boleh mengimpor layer luar. Alias `@/*` mengarah ke `src/*`.

- `core/`: entity, repository interface/DTO, use case, domain error, dan `Actor`
  framework-free. Entity memakai private constructor + static `create()` untuk
  validasi invariant, immutable, `update()` mengembalikan instance baru, serta
  `toJSON()`.
- `shared-kernel/`: `Result<T, E>`, `ok`/`err`, dan stable error code. Expected
  business failure menjadi `err`; invariant yang rusak melempar typed
  `DomainError`. Jangan swallow error atau memberi fallback diam-diam.
- `infrastructure/`: implementasi `Prisma*Repository`, mapper row-ke-domain,
  auth adapter, notification adapter, dan storage. Prisma row tidak boleh bocor
  keluar layer ini.
- `application/`: composition root `resolve*UseCase()`, auth/session, RBAC,
  policy, serta error bridge. Route tidak boleh menginstansiasi repository
  secara langsung.
- `interface-adapters/http/`: `withErrorMapping`, `unwrap`, error-to-status
  mapping, envelope `{ data }`, session/role guard, dan Zod parser.
- `presentation/`: REST client `/api/v1`, React Query hooks, providers,
  components, forms, dan styling.

Alur data utama:

```text
UI → React Query hook → /api/v1 → HTTP guard/validation
   → composition root → use case → repository interface
   → Prisma repository → PostgreSQL

Suaraku → new-reminder /api/v1/notifications → queue/worker WhatsApp
Suaraku ← HMAC callback /api/webhooks/new-reminder ← new-reminder
```

Server component adalah shell auth/role dan chrome statis; data domain client,
termasuk tiket, melewati REST + React Query. Untuk modul baru, ikuti urutan:
entity → repository interface/DTO → use case → Zod schema di
`shared/validations/` → Prisma repository → composition → route → hook.
`bidang` adalah contoh sederhana; `kategori` menunjukkan validasi relasi melalui
repository kedua.

## Modul dan invariant domain

Modul aktif adalah `bidang`, `kategori`, `tickets`, `aspirasi`, `forum`, `kb`,
`anon-feedback`, `feedback-kategori`, `notifications`, `users`, `menara`, dan
`webhooks`.

- Surface **Kritik & Saran** (`/kritik-saran`,
  `/api/v1/kritik-saran/*`) memetakan ke modul `anon-feedback`.
- Surface **Forum Aspirasi** (`/forum`) memakai `aspirasi` untuk post serta
  `forum` untuk comment, vote, dan accepted solution.
- Modul `users` menangani multi-role, ganti password mandiri, bulk reset
  password WhatsApp, create/update/deactivate, serta `mustChangePassword`.
  Password sementara dibuat oleh `generate-password.ts`; user wajib mengganti
  password setelah login/reset.
- Modul `menara` menyinkronkan profil pegawai dari direktori Menara. Untuk user
  tertaut (`menaraPegawaiId` terisi), Menara memiliki
  `nama`/`nip`/`nipBps`/`unitKerja`/`username`/`nomorWa`/`foto`. Sync dapat
  **membuat** akun baru dengan peran `PEGAWAI` dan `mustChangePassword`, tak
  pernah mengaktifkan kembali akun yang nonaktif, tak pernah menonaktifkan
  SUPERADMIN, dan tak pernah menulis `roles`/`passwordHash`/`bidangId`/
  `inisial`. Panel `/pengguna` (SUPERADMIN saja) menjalankan pratinjau,
  sinkronisasi incremental, dan snapshot penuh lewat
  `GET`/`POST /api/v1/integrations/menara/sync`.
- `AnonFeedback` adalah kanal **zero-knowledge**: jangan simpan atau menambahkan
  relasi user, IP, maupun device; `createdAt` dibulatkan ke hari.
  `GetFeedbackReport` menyediakan rekap bulanan beserta delta month-over-month
  hanya untuk `SUPERADMIN` melalui `GET /kritik-saran/report` dan halaman
  `/laporan`.
- Notifikasi tiket dikirim lewat `POST /api/webhooks/new-reminder`; audit
  delivery disimpan dalam `WaNotification` dan ditampilkan di `/notifikasi`.
  Analytics tiket berada di `/analitik`, sedangkan laporan/export tiket melalui
  `/tickets/laporan`.

## Auth dan RBAC

- Role adalah `PEGAWAI`, `ADMIN` yang scoped ke `bidangId`, `SUPERADMIN`, dan
  `PIMPINAN`. User memiliki himpunan `roles`; session membawa himpunan itu serta
  satu active `role`.
- Active role default adalah role dengan privilege terendah melalui
  `lowestRole`. Pergantian active role lewat session update hanya boleh ke role
  dalam himpunan user; `roleHome` dan `NAV_BY_ROLE` memakai active role.
- `mustChangePassword` memaksa ganti password setelah login/reset. Jangan memberi
  akses aplikasi sebelum kewajiban selesai.
- `src/proxy.ts` melindungi semua route kecuali `PUBLIC_PREFIXES` (`/login`,
  `/lacak`, `/faq`, `/api/auth`, `/api/webhooks`) dan `/`. User terautentikasi
  yang membuka `/login` diarahkan ke `roleHome`.
- Server component memakai `requireUser()`/`requireRole()` dan redirect saat
  gagal. API memakai `requireSession()`/`requireRoles()` yang melempar typed
  error lalu dipetakan ke 401/403.
- Coarse role gate berada di HTTP boundary. Ownership/row-level authorization
  berada di use case dengan `Actor` dan policy murni seperti
  `canHandleTicket`/`canViewTicket`; jangan duplikasi check kepemilikan di route.

## Konvensi dan batas keamanan

- Prisma client dihasilkan ke `src/generated/prisma`; jalankan
  `pnpm db:generate` setelah perubahan schema.
- `ui_kits/` hanya referensi mockup statis, diabaikan lint, dan tidak boleh
  diimpor ke aplikasi.
- Gunakan komponen design system, class `t-*` di
  `presentation/styles/chrome.css`, dan token HSL. Ikon melewati
  `presentation/components/icon.tsx`.
- Provider session, query, tooltip, dan toaster berada di `src/app/providers.tsx`.
- Validasi seluruh input di boundary dengan schema; authorization wajib
  fail-closed.
- Secret (`AUTH_SECRET`, credential database, GitHub token, API key, dan HMAC
  secret) hanya melalui environment/secret manager. Jangan tulis nilai riil ke
  source, fixture, log, atau dokumentasi.
- Upload tiket/aspirasi wajib memakai policy ukuran/jumlah dan allowlist MIME,
  deteksi magic bytes, serta penolakan spoofing. Sanitasi nama/storage key dan
  pastikan `path.resolve` tetap di bawah `UPLOAD_DIR`; jangan percaya MIME/path
  dari klien dan jangan izinkan SVG inline.
- Webhook keluar yang dapat dikonfigurasi wajib melewati SSRF guard: larang
  credential di URL serta loopback, link-local, metadata, dan jaringan privat;
  utamakan HTTPS.
- Callback masuk `POST /api/webhooks/new-reminder` wajib memverifikasi
  HMAC-SHA256 terhadap raw body memakai `REMINDER_WEBHOOK_SECRET` dengan
  constant-time comparison sebelum parsing/proses bisnis.

## Deployment

- `next build` menghasilkan bundle standalone; entry production adalah
  `.next/standalone/server.js`.
- Docker memakai multi-stage image Node 24: install private package via build
  secret, Prisma generate/build, migrator untuk `prisma migrate deploy`, dan
  runner non-root.
- Stack lokal memakai `docker-compose.yml`, `.env.docker.example`, dan
  `docker-entrypoint.sh`.
- Nixpacks/Coolify memakai `scripts/build-standalone.sh`. Build membutuhkan
  `GITHUB_TOKEN` dengan `read:packages`; jangan set `NODE_ENV=production` saat
  build karena dev dependency masih diperlukan.

## Workflow perubahan

- Nyatakan asumsi material dan trade-off sebelum implementasi bila permintaan
  ambigu; jangan mengarang konteks.
- Mulai dari working copy saat ini. Buat perubahan sekecil mungkin, jangan
  refactor/rename/reformat di luar permintaan, dan pertahankan dirty worktree.
- Untuk bug/fitur, gunakan TDD: test reproduksi yang gagal, implementasi minimal,
  lalu refactor. Validasi baru harus memiliki negative-path test.
- Buat object baru dan pertahankan immutability; jangan mutasi entity/state.
- Validasi input pada system boundary, handle error pada setiap layer, dan
  perbaiki root cause pada jalur yang dipakai semua caller.
- Review `git status` serta `git diff` sebelum selesai.

## Matriks pengujian

| Perubahan | Verifikasi minimum |
|---|---|
| Entity, value object, policy, use case | Unit test happy path, error domain, authorization/invariant |
| Prisma repository/schema | Unit/integration repository; `pnpm db:generate`; review migration |
| Route `/api/v1` atau webhook | Guard, validation, status/envelope, authz, HMAC/SSRF bila relevan |
| Hook/form/komponen | Test logic/state dan alur kritis; jangan hanya snapshot |
| Auth, upload, anon-feedback, integrasi | Negative-path dan regression test wajib |

Target coverage adalah **≥80% untuk kode baru/berubah**. Repo memiliki Vitest
dan package coverage, tetapi `vitest.config.ts` belum menetapkan threshold
repo-wide; jangan mengklaim gate otomatis yang tidak ada. Jalankan coverage
relevan bila memungkinkan dan laporkan hasil aktual.

## Definition of Done

- Outcome permintaan bekerja dan perubahan tetap surgical.
- Invariant domain, dependency direction, authz, upload boundary, SSRF/HMAC,
  serta zero-knowledge tetap terjaga.
- Test/regresi relevan ditambahkan; `pnpm type-check`, `pnpm lint`, dan
  `pnpm test` lulus, atau kegagalan/skipped gate dilaporkan dengan alasan.
- Coverage kode baru/berubah ditargetkan ≥80%; jangan menyatakan angka tanpa
  hasil alat.
- Diff direview; docs, env example, schema/migration, atau deployment
  diperbarui bila kontrak terkait berubah.

## Batas operasi

- Jangan reset/clean/delete massal, membuang dirty worktree, menimpa
  migration/data, menjalankan `prisma db push` ke database bersama/produksi,
  atau seed production tanpa target dan persetujuan eksplisit.
- Jangan commit, push, merge, publish, deploy, mengubah credential, atau
  memodifikasi resource pihak ketiga tanpa permintaan eksplisit pengguna.

## Arahan khusus Claude

- Untuk API Next.js, Prisma, NextAuth, React Query, atau library yang mungkin
  berubah, cek dokumentasi resmi/Context7 sesuai versi manifest sebelum
  mengusulkan API.
- Gunakan pola yang sudah ada di repo sebagai rujukan utama; jangan menghasilkan
  abstraksi baru hanya karena contoh generik framework berbeda.
- Pertahankan istilah Indonesia dan komponen/design token proyek saat menulis UI.

## Graphify

Knowledge graph tersedia di `graphify-out/`.

- Sebelum menjawab pertanyaan arsitektur/codebase, baca
  `graphify-out/GRAPH_REPORT.md`; jika ada `graphify-out/wiki/index.md`,
  navigasikan wiki sebelum membaca raw file secara luas.
- Setelah mengubah **file kode**, jalankan
  `python3 -c "from graphify.watch import _rebuild_code; from pathlib import Path; _rebuild_code(Path('.'))"`.
- Perubahan dokumentasi saja tidak memerlukan rebuild Graphify.

<!-- SKILL-ROUTING:START -->
## Skill Routing — Claude Code

Terakhir diaudit: 2026-07-29

Repository instructions override skills. Classify effects as `READ_ONLY`, `LOCAL_WRITE`, `EXTERNAL_WRITE`, or `DESTRUCTIVE`; the last two need explicit approval. Lifecycle: `everything-claude-code:coding-standards`/context → `superpowers:brainstorming` or `superpowers:writing-plans` → `superpowers:test-driven-development` or `superpowers:systematic-debugging` → domain work → review → `superpowers:verification-before-completion`.

### Skills

`hexagonal-architecture`, `api-design`, `api-connector-builder`, `database-migrations`, `postgres-patterns`, `everything-claude-code:documentation-lookup`, `frontend-patterns`, `design-system` untuk audit/preservasi, `vercel-react-best-practices`, `vercel-composition-patterns`, `impeccable`, `accessibility`, `browser-qa`, `nextjs-turbopack`, `docker-patterns`, `deployment-patterns`, dan `graphify`. Review keamanan wajib untuk webhook, feedback anonim, auth, dan RBAC.

### Pemicu repo

| Kelompok | Pemicu repo | Rute dan alasan |
|---|---|---|
| Arsitektur/backend | “webhook WA”, “kontrak notifikasi”, “use-case tiket” | connector/API dan hexagonal. |
| Data/security | “anonimitas”, “RBAC”, “migrasi aspirasi” | PostgreSQL dan review keamanan wajib. |
| Frontend | “form publik”, “DS BPS”, “polish aspirasi” | preservasi DS, UX, dan a11y. |
| QA/ops | “notifikasi gagal”, “Nixpacks”, “graph” | debugging, deploy, dan peta kode. |

### Agents

Use `everything-claude-code:code-reviewer` and `everything-claude-code:typescript-reviewer` for JS/TS; use `everything-claude-code:database-reviewer` for PostgreSQL/Prisma; use `everything-claude-code:security-reviewer` for sensitive work.

### Commands

Explicit-only: `/everything-claude-code:build-fix`, `/everything-claude-code:test-coverage`, `/everything-claude-code:refactor-clean`, `/everything-claude-code:code-review`; `/commit-commands:commit` only on an explicit commit request.

### LATER

- `e2e-testing` hanya setelah suite Playwright dipelihara.
- `shadcn` dan generic `frontend-design` tetap tidak dirutekan.
- Regenerasi `graphify` hanya atas permintaan `LOCAL_WRITE`.

### Conditional and anti-routing rules

Frontend order when relevant: `frontend-patterns` → `impeccable` → `vercel-react-best-practices` → `vercel-composition-patterns` for component APIs → `accessibility` → `browser-qa` → `superpowers:verification-before-completion`. `impeccable` is for visual/UX work and requires product/design context (initialize it when absent), not nonvisual client API, transforms, state, or types. Do not default-route `tdd-workflow`; use `test-driven-development`. `verification-loop` is broad-QA explicit-only. Graphify reports are read-only; regeneration is explicit `LOCAL_WRITE`. Do not default-route AI/eval/content/media/social/investor skills. `security-scan` audits agent configuration; dashboard skills are not product UI; notification-ops skills operate live services.
<!-- SKILL-ROUTING:END -->
