# Panduan Agent — Suaraku

Platform internal BPS Kaltara: tiket, kritik dan saran anonim, forum aspirasi
publik-ke-pegawai, knowledge base, dan notifikasi WhatsApp. Berlaku untuk
seluruh repositori, agent mana pun. Perubahan sekecil mungkin, jaga perilaku
yang tidak diminta, buktikan dengan pemeriksaan.

UI dan istilah domain memakai Bahasa Indonesia (`bidang`, `kategori`, `tiket`,
`kritik-saran`, `aspirasi`, `pelapor`) — pertahankan istilah itu saat menambah copy.

## Arsitektur

Next.js `16.2.5` App Router + React `19.2.4`, TypeScript 5 `strict`, target
ES2017. Node 24 (`.node-version`; `engines.node >=22.12.0`), pnpm `10.30.0`.
PostgreSQL lewat Prisma `7.8.0` + `@prisma/adapter-pg`, client digenerate ke
`src/generated/prisma`. Auth NextAuth v5 credentials. Data client REST
`/api/v1` + TanStack React Query 5. Form React Hook Form + Zod 4. UI
`@bpsprovkaltara/design-system` + Tailwind CSS 4 + Lucide + Motion.

Dependency Clean Architecture mengarah ke dalam. `src/core` **tidak boleh**
mengimpor layer luar. Alias `@/*` → `src/*`.

```text
app → interface-adapters → presentation → application → infrastructure → core
```

- **`core/`** — entity, repository interface/DTO, use case, domain error, dan
  `Actor`, semuanya framework-free. Entity memakai private constructor + static
  `create()` untuk validasi invariant, immutable, `update()` mengembalikan
  instance baru, plus `toJSON()`.
- **`shared-kernel/`** — `Result<T, E>`, `ok`/`err`, stable error code. Expected
  business failure jadi `err`; invariant yang rusak melempar typed `DomainError`.
  Jangan swallow error atau memberi fallback diam-diam.
- **`infrastructure/`** — `Prisma*Repository`, mapper row-ke-domain, auth
  adapter, notification adapter, storage. **Prisma row tidak boleh bocor keluar
  layer ini.**
- **`application/`** — composition root `resolve*UseCase()`, auth/session, RBAC,
  policy, error bridge. Route **tidak** menginstansiasi repository langsung.
- **`interface-adapters/http/`** — `withErrorMapping`, `unwrap`,
  error-to-status mapping, envelope `{ data }`, session/role guard, Zod parser.
- **`presentation/`** — REST client `/api/v1`, React Query hooks, providers,
  components, forms, styling.

Alur data:

```text
UI → React Query hook → /api/v1 → HTTP guard/validation
   → composition root → use case → repository interface
   → Prisma repository → PostgreSQL

Suaraku → new-reminder /api/v1/notifications → queue/worker WhatsApp
Suaraku ← HMAC callback /api/webhooks/new-reminder ← new-reminder
```

Server component adalah shell auth/role dan chrome statis; data domain client —
termasuk tiket — melewati REST + React Query. Untuk modul baru ikuti urutan:
entity → repository interface/DTO → use case → Zod schema di
`shared/validations/` → Prisma repository → composition → route → hook.
`bidang` adalah contoh paling sederhana; `kategori` menunjukkan validasi relasi
lewat repository kedua.

## Sumber kebenaran

Perilaku berjalan dan invariant di `src/`, `prisma/schema.prisma`, dan `tests/` ·
versi/script/package manager di `package.json`, `pnpm-lock.yaml`,
`.node-version` · environment dan deployment di `.env.example`,
`next.config.ts`, `Dockerfile`, `docker-compose.yml`, `nixpacks.toml`.
Dokumen membantu orientasi; bila bertentangan dengan source, schema, manifest,
atau test, ikuti artefak executable lalu perbarui dokumentasinya dalam scope.

## Perintah

```bash
pnpm dev            # dev server :3003, bukan :3000
pnpm build          # next build, output standalone
pnpm start          # production server :3003
pnpm lint           # eslint
pnpm type-check     # tsc --noEmit
pnpm test           # vitest run; test:watch tersedia
pnpm db:generate    # generate Prisma client ke src/generated/prisma
pnpm db:push        # sinkronisasi schema tanpa migration
pnpm db:migrate     # buat dan terapkan dev migration
pnpm db:seed        # seed non-production localhost
pnpm db:seed:prod   # seed production; butuh INITIAL_USER_PASSWORD
pnpm db:studio
```

`pnpm install` memerlukan `GITHUB_TOKEN` di environment karena design system
berasal dari GitHub Packages privat. Vitest membaca `tests/**/*.test.ts` di
environment `node` dengan alias `@` → `src`.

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
`.next/standalone/server.js`. Docker multi-stage Node 24 — install private
package via build secret, Prisma generate/build, migrator `prisma migrate
deploy`, runner non-root. Nixpacks/Coolify memakai
`scripts/build-standalone.sh`; build butuh `GITHUB_TOKEN` dengan
`read:packages`, dan **jangan set `NODE_ENV=production` saat build** karena dev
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
| Prisma repository/schema | unit/integration repository; `pnpm db:generate`; review migration |
| Route `/api/v1` atau webhook | guard, validation, status/envelope, authz, HMAC/SSRF bila relevan |
| Hook/form/komponen | test logic/state dan alur kritis; jangan hanya snapshot |
| Auth, upload, anon-feedback, integrasi | negative-path dan regression test wajib |

Verifikasi standar: `pnpm type-check` → `pnpm lint` → `pnpm test`. Jalankan gate
yang proporsional dengan scope dan laporkan kegagalan apa adanya.

CI (`.github/workflows/ci.yml`) menjalankan `pnpm install --frozen-lockfile` →
`db:generate` → `type-check` → `lint` → `test`.

Target coverage **>=80% untuk kode baru/berubah**. `vitest.config.ts` belum
menetapkan threshold repo-wide — jangan mengklaim gate otomatis yang tidak ada,
dan jangan menyebut angka coverage tanpa hasil alat.

## Definition of Done

Outcome permintaan bekerja dan perubahan tetap surgical · invariant domain,
arah dependency, authz, upload boundary, SSRF/HMAC, dan zero-knowledge tetap
terjaga · test/regresi relevan ditambahkan · `pnpm type-check`, `pnpm lint`,
`pnpm test` lulus, atau kegagalan/skip dilaporkan beserta alasannya · coverage
kode baru/berubah ditargetkan >=80% · diff direview; docs, env example,
schema/migration, atau deployment diperbarui bila kontraknya berubah.

Jangan reset/clean/delete massal, membuang dirty worktree, menimpa
migration/data, menjalankan `prisma db push` ke database bersama/produksi, atau
seed production tanpa target dan persetujuan eksplisit. Jangan commit, push,
merge, publish, deploy, mengubah credential, atau memodifikasi resource pihak
ketiga tanpa permintaan eksplisit.

## Workflow lintas-agent

- Baca `../WORKFLOW.md` sebelum memulai perubahan.
- Untuk detail mode/scope dan quality gate, buka `../PLAYBOOKS.md` bila relevan.
- Saat bekerja melalui Pi dengan extension `bigpowers` aktif dan task berskala
  kompleks/lifecycle-driven, gunakan lifecycle bigpowers yang berlaku untuk
  proyek ini.
- Saat bekerja melalui Claude Code, atau bila `bigpowers` tidak tersedia pada
  runtime Pi, ikuti workflow generic workspace. Jangan menganggap capability
  extension tersedia tanpa memeriksa runtime aktif.

## Rujukan

`docs/README.md` adalah indeks dokumentasi mendalam. Cakupan produk di
`PRODUCT.md`, bahasa visual di `DESIGN.md`, penyiapan lingkungan di `README.md`.
