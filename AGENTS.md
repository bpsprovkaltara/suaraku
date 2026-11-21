# Panduan Agent — Suaraku

Platform internal BPS Kaltara: tiket, kritik dan saran anonim, forum aspirasi
publik-ke-pegawai, knowledge base, dan notifikasi WhatsApp. Berlaku untuk
seluruh repositori, agent mana pun. Perubahan sekecil mungkin, jaga perilaku
yang tidak diminta, buktikan dengan pemeriksaan.

UI dan istilah domain memakai Bahasa Indonesia (`bidang`, `kategori`, `tiket`,
`kritik-saran`, `aspirasi`, `pelapor`) — pertahankan istilah itu saat menambah copy.

Navigasi dan overlay memakai komponen design system BPS: `AppShell`,
`CommandSearch`, `ConfirmDialog` untuk hapus/reset, `Tabs` untuk tab dalam
halaman, `FormDialog`/`FormSheet` lewat wrapper `Modal`/`Drawer`. Jangan
menambah class `t-modal` / `t-drawer` / `t-notif` / `t-tsearch` / `t-tabs`.
Halaman daftar baru yang memakai `RowDetailLink` / `LinkButton` /
`TablePagination` / `FilterChips` wajib `asChild` atau `renderLink` (pola
adapter `ds-link` di Menara). Rujukan: repo design-system
(`design-system`), `docs/consumer-chrome.md`.

Komponen design system adalah **salinan shadcn registry BPS**
(`https://design.kaltarastats.id/r`, ADR 0003 di repo design-system), bukan
paket npm: `src/presentation/components/ui/`, `src/presentation/components/patterns/`,
`src/presentation/hooks/use-toast.ts`, `src/presentation/hooks/use-persisted-collapsed.ts`,
`src/presentation/lib/utils.ts`, dan `src/styles/bps-tokens.css`. Salinan itu
diabaikan ESLint dan coverage, dan **jangan diedit di sini**: perbaiki di repo
design-system, lalu tarik dengan
`bunx shadcn@4.22.1 add @bps/<item> --overwrite` dan tinjau diff-nya. Impor per
modul, misalnya `import { Button } from "@/presentation/components/ui/button";`.
Komponen khusus Suaraku ditulis di `src/presentation/components/` di luar
subfolder salinan.

## Arsitektur

Lapisan, arah dependency, dan alur data: [arsitektur](docs/architecture.md).
`src/core` **tidak boleh** mengimpor layer luar (eslint/CI). Prisma row tidak
boleh bocor keluar `infrastructure/`. Route tidak menginstansiasi repository
langsung — wiring hanya di `application/composition/`.

## Sumber kebenaran

Perilaku berjalan dan invariant di `src/`, `prisma/schema.prisma`, dan `tests/` ·
versi/script/package manager di `package.json`, `bun.lock` · environment dan deployment di `.env.example`,
`next.config.ts`, `Dockerfile`, `docker-compose.yml`, `nixpacks.toml`.
Dokumen membantu orientasi; bila bertentangan dengan source, schema, manifest,
atau test, ikuti artefak executable lalu perbarui dokumentasinya dalam scope.

## Perintah

```bash
bun run dev            # dev server :3003, bukan :3000
bun run build          # next build, output standalone
bun run start          # production server :3003
bun run lint           # eslint
bun run typecheck      # tsc --noEmit
bun run check          # lint + typecheck + test:unit, tanpa DB
bun run test           # unit + integrasi; test:unit, test:integration, test:watch tersedia
bun run test:coverage  # gate CI: test dengan threshold coverage
bun run db:generate    # generate Prisma client ke src/generated/prisma
bun run db:push        # sinkronisasi schema tanpa migration
bun run db:migrate     # buat dan terapkan dev migration
bun run db:seed        # seed non-production localhost
bun run db:seed:prod   # seed production; butuh INITIAL_USER_PASSWORD
bun run db:studio
```

`bun install` tidak memerlukan token apa pun. Vitest membaca `tests/**/*.test.{ts,tsx}` di
environment `node` dengan alias `@` → `src`, dalam project `unit` dan
`integration`. Project integrasi (`*.integration.test.ts`) memakai DB nyata
`suaraku_<slug>_test` dari `TEST_DATABASE_URL` dan gagal tanpa variabel itu; akun uji dan seed ada di
[testing](docs/testing.md). `bun run test:e2e` menjalankan smoke matriks
peran Playwright (Chromium headless) terhadap `next start` di port bebas.

Environment penting (`.env.example`; jangan commit nilai riil): `DATABASE_URL` ·
`AUTH_SECRET` · `NEXTAUTH_URL` (lokal `http://localhost:3003`) · `UPLOAD_DIR`
(default `./var/uploads`) · `PORT` 3003 · `REMINDER_API_URL`/`REMINDER_API_KEY`
(format key `nrk_…`) · `REMINDER_WEBHOOK_SECRET` — **harus sama** dengan
`NOTIFY_WEBHOOK_SECRET` di `new-reminder` · `APP_PUBLIC_URL` base URL yang bisa
dijangkau worker untuk `callbackUrl`, fallback ke `NEXTAUTH_URL` ·
`INITIAL_USER_PASSWORD` minimal 8 karakter tanpa default lemah ·
`MENARA_BASE_URL`/`MENARA_API_KEY` (client `suaraku`, scope `pegawai:read`,
diterbitkan di Menara) · `MENARA_READ_ONLY` `"true"` mengunci profil user
tertaut Menara agar hanya berubah lewat sync.

## Invariant dan alur

Modul aktif: `bidang`, `kategori`, `tickets`, `aspirasi`, `forum`, `kb`,
`anon-feedback`, `feedback-kategori`, `notifications`, `users`, `menara`,
`webhooks`.

- Surface **Kritik & Saran** (`/kritik-saran`, `/api/v1/kritik-saran/*`)
  memetakan ke modul `anon-feedback`. Surface **Forum Aspirasi** (`/forum`)
  memakai `aspirasi` untuk post dan `forum` untuk comment, vote, serta accepted
  solution.
- **`AnonFeedback` adalah kanal zero-knowledge.** Jangan menyimpan atau
  menambahkan relasi user, IP, maupun device; `createdAt` dibulatkan ke hari.
  `GetFeedbackReport` menyediakan rekap bulanan + delta month-over-month, hanya
  untuk `SUPERADMIN`, lewat `GET /kritik-saran/report` dan halaman `/laporan`.
- Modul `users` menangani multi-role, ganti password mandiri, bulk reset password
  WhatsApp, create/update/deactivate, dan `mustChangePassword`. Password
  sementara dibuat `generate-password.ts`; user wajib mengganti password setelah
  login/reset.
- Modul `menara` menyinkronkan profil pegawai dari direktori Menara. Untuk user
  tertaut (`menaraPegawaiId` terisi), **Menara pemilik**
  `nama`/`nip`/`nipBps`/`unitKerja`/`username`/`nomorWa`/`foto`. Sync boleh
  **membuat** akun baru berperan `PEGAWAI` dengan `mustChangePassword`; sync
  **tidak pernah** mengaktifkan kembali akun nonaktif, **tidak pernah**
  menonaktifkan SUPERADMIN, dan **tidak pernah** menulis
  `roles`/`passwordHash`/`bidangId`/`inisial`. Panel `/pengguna` (SUPERADMIN
  saja) menjalankan pratinjau, sync incremental, dan snapshot penuh lewat
  `GET`/`POST /api/v1/integrations/menara/sync`.
- Notifikasi tiket dikirim lewat `new-reminder`; audit delivery disimpan di
  `WaNotification` dan tampil di `/notifikasi`. Analytics tiket di `/analitik`,
  laporan/export tiket lewat `/tickets/laporan`.

### Auth dan RBAC

- Role: `PEGAWAI`, `ADMIN` (scoped ke `bidangId`), `SUPERADMIN`, `PIMPINAN`.
  User punya himpunan `roles`; session membawa himpunan itu **plus satu active
  role**.
- Active role default adalah privilege terendah lewat `lowestRole`. Pergantian
  active role lewat session update hanya boleh ke role yang ada dalam himpunan
  user. `roleHome` dan `NAV_BY_ROLE` memakai active role.
- `mustChangePassword` memaksa ganti password setelah login/reset — jangan
  memberi akses aplikasi sebelum kewajiban itu selesai.
- `src/proxy.ts` melindungi semua route kecuali `PUBLIC_PREFIXES` (`/login`,
  `/lacak`, `/faq`, `/api/auth`, `/api/webhooks`) dan `/`. **Mengubah daftar
  publik adalah perubahan security-sensitive**, bukan penyesuaian rutin. User
  terautentikasi yang membuka `/login` diarahkan ke `roleHome`.
- Server component memakai `requireUser()`/`requireRole()` dan redirect saat
  gagal. API memakai `requireSession()`/`requireRoles()` yang melempar typed
  error lalu dipetakan ke 401/403. Jangan menukar kedua semantik itu.
- Coarse role gate ada di HTTP boundary. **Ownership/row-level authorization ada
  di use case** lewat `Actor` dan policy murni seperti
  `canHandleTicket`/`canViewTicket` — jangan menduplikasi check kepemilikan di
  route.

## Keamanan dan kontrak

- Validasi seluruh input di boundary dengan schema; authorization wajib
  **fail-closed**.
- Secret (`AUTH_SECRET`, credential database, GitHub token, API key, HMAC
  secret) hanya lewat environment/secret manager. Jangan menulis nilai riil ke
  source, fixture, log, atau dokumentasi.
- Upload tiket/aspirasi wajib memakai policy ukuran/jumlah + allowlist MIME +
  deteksi magic bytes + penolakan spoofing. Sanitasi nama/storage key dan
  pastikan `path.resolve` tetap di bawah `UPLOAD_DIR`. Jangan percaya MIME/path
  dari klien, dan **jangan izinkan SVG inline**.
- Webhook keluar yang dapat dikonfigurasi wajib melewati **SSRF guard**: larang
  credential di URL, loopback, link-local, metadata, dan jaringan privat;
  utamakan HTTPS.
- Callback masuk `POST /api/webhooks/new-reminder` wajib memverifikasi
  **HMAC-SHA256 terhadap raw body** memakai `REMINDER_WEBHOOK_SECRET` dengan
  constant-time comparison, **sebelum** parsing atau proses bisnis apa pun.
- Pertahankan least privilege active role, zero-knowledge feedback, rate/abuse
  guard yang sudah ada, dan data minimization pada log/error.
- `ui_kits/` hanya referensi mockup statis, diabaikan lint, **tidak boleh
  diimpor** ke aplikasi.
- Gunakan komponen design system, class `t-*` di
  `presentation/styles/chrome.css`, dan token HSL. Ikon lewat
  `presentation/components/icon.tsx`. Provider session/query/tooltip/toaster ada
  di `src/app/providers.tsx`.

Deployment: `next build` menghasilkan bundle standalone, entry production
`.next/standalone/server.js`. Docker multi-stage `oven/bun:1.3.14-slim` — install
dependency, Prisma generate/build, migrator `prisma migrate
deploy`, runner non-root. Nixpacks/Coolify memakai
`scripts/build-standalone.sh`; **jangan set `NODE_ENV=production` saat build** karena dev
dependency masih diperlukan.

## Cara kerja

- Nyatakan asumsi material dan trade-off bila permintaan ambigu; jangan
  mengarang konteks.
- Mulai dari working copy saat ini. Perubahan sekecil mungkin, jangan
  refactor/rename/reformat di luar permintaan, pertahankan dirty worktree.
- TDD untuk bug dan fitur: test reproduksi yang gagal → implementasi minimal →
  refactor. Validasi baru wajib punya negative-path test.
- Buat object baru dan pertahankan immutability; jangan mutasi entity/state.
- Validasi input di system boundary, tangani error di setiap layer, dan perbaiki
  root cause pada jalur yang dipakai semua caller — bukan di satu pemanggil saja.
- **Jangan mengandalkan ingatan model untuk API framework.** Cocokkan ke
  manifest, lalu rujuk dokumentasi resmi versi aktif untuk Next.js, Prisma,
  NextAuth, dan React Query.
- Pakai pola yang sudah ada di repo sebagai rujukan utama; jangan membuat
  abstraksi baru hanya karena contoh generik framework berbeda.
- Review `git status` dan `git diff` sebelum menyatakan selesai.

## Verifikasi

| Perubahan | Verifikasi minimum |
|---|---|
| Entity, value object, policy, use case | unit test happy path, error domain, authorization/invariant |
| Prisma repository/schema | unit/integration repository; `bun run db:generate`; review migration |
| Route `/api/v1` atau webhook | guard, validation, status/envelope, authz, HMAC/SSRF bila relevan |
| Hook/form/komponen | test logic/state dan alur kritis; jangan hanya snapshot |
| Auth, upload, anon-feedback, integrasi | negative-path dan regression test wajib |

Verifikasi standar: `bun run typecheck` → `bun run lint` → `bun run test`. Jalankan gate
yang proporsional dengan scope dan laporkan kegagalan apa adanya.

CI (`.github/workflows/ci.yml`) menjalankan `bun install --frozen-lockfile` →
`db:generate` → `typecheck` → `lint` → `test:coverage`.

Target coverage **>=80% untuk kode baru/berubah**. `vitest.config.ts` menetapkan
threshold global sebesar baseline terukur (`docs/testing.md`); threshold hanya
boleh naik. Jangan menyebut angka coverage tanpa hasil alat.

## Definition of Done

Outcome permintaan bekerja dan perubahan tetap surgical · invariant domain,
arah dependency, authz, upload boundary, SSRF/HMAC, dan zero-knowledge tetap
terjaga · test/regresi relevan ditambahkan · `bun run typecheck`, `bun run lint`,
`bun run test` lulus, atau kegagalan/skip dilaporkan beserta alasannya · coverage
kode baru/berubah ditargetkan >=80% · diff direview; docs, env example,
schema/migration, atau deployment diperbarui bila kontraknya berubah.

Jangan reset/clean/delete massal, membuang dirty worktree, menimpa
migration/data, menjalankan `prisma db push` ke database bersama/produksi, atau
seed production tanpa target dan persetujuan eksplisit. Jangan commit, push,
merge, publish, deploy, mengubah credential, atau memodifikasi resource pihak
ketiga tanpa permintaan eksplisit.

## Workflow lintas-agent

Jika `../../WORKFLOW.md` ada, repo ini berada di workspace pemilik: baca dan ikuti aturan workspace yang relevan sebagai tambahan. Jika tidak ada, instruksi dalam repo ini sudah cukup; ketiadaan dokumen atau tool workspace bukan penghalang untuk mengembangkan proyek.

Invariant, keamanan, dan verifikasi di file ini tetap berlaku di kedua
lingkungan. Jika aturan tambahan bertentangan dengan aturan repo, jelaskan
konfliknya. Jangan melemahkan invariant, keamanan, atau verifikasi.

## Rujukan

[README](README.md), [DESIGN](DESIGN.md), [arsitektur](docs/architecture.md),
[design](docs/design.md), [testing](docs/testing.md),
[`docs/agents/`](docs/agents/).

## Agent skills

### Issue tracker

Issue hidup di GitHub Issues (`bpsprovkaltara/suaraku`), dioperasikan lewat `gh`
CLI. Lihat `docs/agents/issue-tracker.md`.

### Triage labels

Lima peran triage kanonik dipetakan 1:1 ke label GitHub: `needs-triage`,
`needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Lihat
`docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` + `docs/adr/` di root repo, dibuat lazy oleh
`/domain-modeling` saat keputusan/istilah benar-benar ter-resolve. Lihat
`docs/agents/domain.md`.

<!-- SKILL-ROUTING:START -->
## Skills

Skill khusus repo ini ada di `.claude/skills/` dan otomatis terbaca Claude Code
maupun OpenCode saat sesi dibuka dari root repo ini. Skill metodologi (Superpowers,
`documentation-lookup`, dll.) global — tidak diulang di sini.

| Skill | Kondisi Pemicu (Trigger) |
|---|---|
| `verify-suaraku` | Buka untuk membuktikan perilaku Suaraku melalui UI dan database uji terisolasi |
| `impeccable` | Buka sebelum menyentuh file di `src/presentation/components/` atau `src/app/**/page.tsx` yang mengubah tampilan, state kosong, atau hierarki visual |
| `prisma-cli` | Buka sebelum menjalankan command migrasi, seeding, db push, atau generate Prisma |
| `prisma-client-api` | Buka sebelum menulis query Prisma apa pun yang menyentuh relasi, `$transaction`, atau tipe hasil — jangan menjawab dari ingatan |
| `tanstack-query` | Buka sebelum membuat/mengubah hook query di `src/presentation/hooks/`, mutasi, invalidasi cache, atau penanganan server state |
| `vercel-composition-patterns` | Buka sebelum merancang atau refactoring komponen reusable lintas modul (compound components, render props) |
| `vercel-react-best-practices` | Buka saat mengoptimalkan performa Server/Client Components, re-render, waterfall data fetching, atau bundle size |
<!-- SKILL-ROUTING:END -->
