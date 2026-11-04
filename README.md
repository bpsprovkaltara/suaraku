# Suaraku — Tiket, Aspirasi, dan Kritik & Saran

Platform internal BPS Provinsi Kalimantan Utara untuk tiket layanan, kanal
kritik dan saran anonim, forum aspirasi, knowledge base, dan notifikasi
WhatsApp. Pegawai melaporkan kendala, petugas menindaklanjuti, dan siapa pun
dapat mengirim masukan tanpa jejak identitas.

![version](https://img.shields.io/badge/version-0.1.0-blue)
![Next.js](https://img.shields.io/badge/Next.js-16.2-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![license](https://img.shields.io/badge/lisensi-privat-lightgrey)

## Fitur

- **Tiket** — pegawai membuat tiket lewat wizard terpandu; petugas melakukan
  triase di kotak masuk, menugaskan, membalas, mengubah status, dan menutup.
  Tersedia analitik di `/analitik` serta laporan dan ekspor di `/tickets/laporan`.
- **Kritik & Saran** — kanal anonim **zero-knowledge**: tidak ada relasi ke user,
  IP, maupun perangkat, dan `createdAt` dibulatkan ke hari. Rekap bulanan
  beserta delta antar bulan hanya untuk `SUPERADMIN`.
- **Forum Aspirasi** — post aspirasi dengan komentar, voting, dan penandaan
  solusi yang diterima.
- **Knowledge base** — artikel bantuan yang dapat dirujuk dari tiket.
- **Notifikasi WhatsApp** — dikirim lewat layanan [new-reminder](../new-reminder);
  audit pengiriman tersimpan dan tampil di `/notifikasi`.
- **Manajemen pengguna** — multi-peran, ganti password mandiri, reset massal
  lewat WhatsApp, aktivasi/nonaktivasi, dan pemaksaan ganti password.
- **Master data** — bidang, kategori, dan kategori kritik & saran.
- **REST API berversi** `/api/v1` dengan envelope respons seragam dan pemetaan
  error terpusat.

Istilah domain sengaja berbahasa Indonesia (`bidang`, `kategori`, `tiket`,
`kritik-saran`, `aspirasi`, `pelapor`). Pertahankan istilah ini saat menambah
copy.

## Teknologi

| Area | Pilihan |
|---|---|
| Runtime | Bun 1.3.14 (`engines.bun >=1.3.14`; server standalone `bun server.js`) |
| Framework | Next.js 16.2.5 (App Router) + React 19.2.4 |
| Bahasa | TypeScript 5, `strict: true`, target ES2017 |
| Basis data | PostgreSQL, Prisma 7.8 + `@prisma/adapter-pg` |
| Auth | NextAuth v5 (credentials), bcryptjs |
| Data | REST `/api/v1` + TanStack React Query 5 |
| Form | React Hook Form + Zod 4 |
| UI | `@bpsprovkaltara/design-system` 4.5, Tailwind CSS 4, Lucide, Motion |
| Uji | Vitest 4 (`bun --bun vitest`), environment Node |
| Paket | Bun 1.3.14 (package manager dan runtime) |

### Arsitektur

Clean Architecture; dependency mengarah ke dalam:

```text
app → interface-adapters → presentation → application → infrastructure → core
```

`src/core/` tidak boleh mengimpor layer luar. Alias `@/*` menunjuk `src/*`.

- **`core/`** — entity, interface repository dan DTO, use case, domain error, dan
  `Actor`, semuanya bebas framework. Entity memakai private constructor +
  `create()` statik untuk validasi invariant, bersifat immutable, `update()`
  mengembalikan instance baru, dan menyediakan `toJSON()`.
- **`shared-kernel/`** — `Result<T, E>`, `ok`/`err`, dan kode error stabil.
  Kegagalan bisnis terduga menjadi `err`; invariant yang rusak melempar
  `DomainError` terketik. Tidak ada error yang ditelan diam-diam.
- **`infrastructure/`** — implementasi `Prisma*Repository`, mapper baris ke
  domain, adapter auth/notifikasi/storage. Baris Prisma tidak boleh bocor keluar
  layer ini.
- **`application/`** — composition root `resolve*UseCase()`, session, RBAC,
  policy. Route tidak pernah menginstansiasi repository langsung.
- **`interface-adapters/http/`** — `withErrorMapping`, `unwrap`, pemetaan error ke
  status, envelope `{ data }`, guard session/role, dan parser Zod.
- **`presentation/`** — klien REST, hook React Query, provider, komponen, form,
  dan styling.

Alur data:

```text
UI → hook React Query → /api/v1 → guard + validasi HTTP
   → composition root → use case → interface repository
   → Prisma repository → PostgreSQL

Suaraku → new-reminder /api/v1/notifications → antrean/worker WhatsApp
Suaraku ← callback HMAC /api/webhooks/new-reminder ← new-reminder
```

Server component hanya berperan sebagai shell auth/role dan chrome statis; data
domain — termasuk tiket — mengalir lewat REST + React Query.

Untuk modul baru, ikuti urutan: entity → interface repository/DTO → use case →
schema Zod di `shared/validations/` → Prisma repository → composition → route →
hook. Modul `bidang` adalah contoh paling sederhana; `kategori` menunjukkan
validasi relasi lewat repository kedua.

## Peran dan akses

| Peran | Cakupan |
|---|---|
| `PEGAWAI` | Membuat dan memantau tiket miliknya |
| `ADMIN` | Penanganan tiket, dibatasi `bidangId` |
| `SUPERADMIN` | Akses penuh, termasuk laporan kritik & saran |
| `PIMPINAN` | Pandangan pimpinan |

Seorang pengguna memiliki himpunan `roles` plus satu peran aktif. Peran aktif
default adalah yang paling rendah privilegenya; pergantian hanya boleh ke peran
di dalam himpunan pengguna tersebut.

`src/proxy.ts` melindungi seluruh route kecuali `/`, `/login`, `/lacak`, `/faq`,
`/api/auth`, dan `/api/webhooks`. Gate peran kasar berada di boundary HTTP,
sedangkan otorisasi tingkat baris berada di use case lewat `Actor` dan policy
murni seperti `canHandleTicket` / `canViewTicket` — jangan menduplikasi
pemeriksaan kepemilikan di route.

## Prasyarat

- Bun 1.3.14 (`packageManager`; pnpm/npm ditolak `preinstall`).
- PostgreSQL.
- `GITHUB_TOKEN` dengan scope `read:packages` — `@bpsprovkaltara/design-system`
  disajikan dari GitHub Packages privat (lihat `.npmrc`).

## Mulai cepat

```bash
export GITHUB_TOKEN=<token>          # wajib untuk memasang design system privat
bun install
cp .env.example .env                 # isi DATABASE_URL dan AUTH_SECRET
bun run db:generate && bun run db:push && bun run db:seed
bun run dev                          # http://localhost:3003
```

Dev server dan server produksi sama-sama memakai port **3003**, bukan 3000.

## Variabel lingkungan

| Nama | Wajib | Default | Keterangan |
|---|---|---|---|
| `DATABASE_URL` | ya | — | Koneksi PostgreSQL |
| `AUTH_SECRET` | ya | — | Secret NextAuth v5 (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | ya | `http://localhost:3003` | Base URL aplikasi |
| `NODE_ENV` | tidak | `development` | Skrip seder menolak berjalan kecuali non-produksi di localhost |
| `UPLOAD_DIR` | tidak | `./var/uploads` | Direktori penyimpanan lampiran |
| `PORT` | tidak | `3003` | Informasional — `dev` dan `start` sudah mengunci `-p 3003` |
| `REMINDER_API_URL` / `REMINDER_API_KEY` | tidak | — | REST `new-reminder`; format key `nrk_…` |
| `REMINDER_WEBHOOK_SECRET` | tidak | — | Secret HMAC callback; harus sama dengan `NOTIFY_WEBHOOK_SECRET` di `new-reminder` |
| `APP_PUBLIC_URL` | tidak | `NEXTAUTH_URL` | Base URL yang bisa dijangkau worker untuk `callbackUrl` |
| `INITIAL_USER_PASSWORD` | saat seed produksi | — | Minimal 8 karakter, tanpa nilai default lemah |
| `GITHUB_TOKEN` | saat install | — | Autentikasi paket design system privat |

Secret hanya boleh melalui environment atau secret manager. Jangan menulis nilai
sebenarnya ke source, fixture, log, atau dokumentasi.

## Perintah

| Perintah | Kegunaan |
|---|---|
| `bun run dev` | Dev server pada port 3003 |
| `bun run build` | Build produksi, output standalone |
| `bun run start` | Jalankan build produksi pada port 3003 |
| `bun run lint` | ESLint |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run check` | lint + typecheck + `test:unit`, tanpa DB |
| `bun run test` / `bun run test:watch` | Vitest: project `unit` + `integration` |
| `bun run test:unit` / `bun run test:integration` | Satu project Vitest ([testing](docs/testing.md#lane-dan-perintah)) |
| `bun run test:coverage` | Gate CI: Vitest dengan threshold coverage |
| `bun run test:e2e` | Playwright: smoke matriks peran di Chromium headless ([testing](docs/testing.md#e2e)) |
| `bun run db:generate` | Generate Prisma client ke `src/generated/prisma` |
| `bun run db:push` | Sinkronkan skema tanpa migrasi |
| `bun run db:migrate` | Buat dan terapkan migrasi dev |
| `bun run db:seed` | Seed demo + akun uji (`Test1234!`) ke DB lokal `suaraku`/`*_dev`/`*_test` |
| `bun run db:seed:prod` | Seed produksi — butuh `INITIAL_USER_PASSWORD` |
| `bun run db:studio` | Prisma Studio |

Verifikasi standar: `bun run typecheck` → `bun run lint` → `bun run test`.

## Struktur direktori

```text
src/
├── app/                 # App Router — halaman, layout, route /api/v1, providers
├── proxy.ts             # Gate route; PUBLIC_PREFIXES dikecualikan
├── core/                # Entity, use case, interface repository, domain error, Actor
├── application/         # Composition root (DI), auth/RBAC, policy
├── infrastructure/      # Repository Prisma, adapter auth/notifikasi/storage
├── interface-adapters/  # HTTP: guard, pemetaan error, envelope respons
├── presentation/        # Hook React Query, klien API, komponen, form, styles/chrome.css
├── shared/              # Schema validasi Zod
├── shared-kernel/       # Result + kode error
├── generated/           # Prisma client (gitignored)
└── types/               # Augmentasi tipe (mis. next-auth)
prisma/                  # schema.prisma, seed, seed-prod
tests/                   # Vitest — tests/**/*.test.{ts,tsx}; integrasi DB di *.integration.test.ts (docs/testing.md)
docs/                    # Dokumentasi pendukung
ui_kits/                 # Mockup statis — referensi saja, TIDAK boleh diimpor
```

Modul domain aktif: `bidang`, `kategori`, `tickets`, `aspirasi`, `forum`, `kb`,
`anon-feedback`, `feedback-kategori`, `notifications`, `users`, `webhooks`.
Permukaan `/kritik-saran` memetakan ke modul `anon-feedback`; `/forum` memakai
`aspirasi` untuk post dan `forum` untuk komentar, vote, serta solusi diterima.

## Pengujian

```bash
bun run typecheck
bun run lint
bun run test
```

| Perubahan | Verifikasi minimum |
|---|---|
| Entity, value object, policy, use case | Unit test happy path, error domain, otorisasi/invariant |
| Repository atau skema Prisma | Unit/integration repository; `bun run db:generate`; review migrasi |
| Route `/api/v1` atau webhook | Guard, validasi, status/envelope, authz, HMAC/SSRF bila relevan |
| Hook, form, komponen | Uji logika dan state pada alur kritis — jangan hanya snapshot |
| Auth, upload, anon-feedback, integrasi | Uji negative-path dan regresi wajib |

Target coverage ≥80% untuk kode baru atau berubah. `vitest.config.ts` **belum**
menetapkan threshold repo-wide, jadi jangan mengklaim ada gate otomatis —
jalankan coverage yang relevan dan laporkan angka sebenarnya.

## Keamanan

- Validasi seluruh input di boundary dengan schema; otorisasi wajib fail-closed.
- Kanal kritik & saran bersifat zero-knowledge. Jangan menambahkan relasi user,
  IP, atau perangkat, dan jangan mengembalikan presisi waktu di luar hari.
- Unggahan tiket dan aspirasi wajib melewati policy ukuran/jumlah, allowlist
  MIME, deteksi magic bytes, dan penolakan spoofing. Nama serta storage key
  disanitasi dan `path.resolve` harus tetap berada di bawah `UPLOAD_DIR`. MIME
  dan path dari klien tidak dipercaya; SVG inline tidak diizinkan.
- Webhook keluar yang dapat dikonfigurasi wajib melewati SSRF guard: tolak
  kredensial di URL serta alamat loopback, link-local, metadata, dan jaringan
  privat; utamakan HTTPS.
- Callback masuk `POST /api/webhooks/new-reminder` wajib memverifikasi
  HMAC-SHA256 terhadap raw body memakai `REMINDER_WEBHOOK_SECRET` dengan
  perbandingan constant-time, **sebelum** parsing atau pemrosesan bisnis.
- `mustChangePassword` memaksa ganti password setelah login atau reset. Jangan
  memberi akses aplikasi sebelum kewajiban itu selesai.

## Deployment

- `next build` menghasilkan bundle standalone; entry produksi
  `.next/standalone/server.js`.
- Docker memakai image multi-stage `oven/bun:1.3.14-slim`: pasang paket privat lewat build
  secret, `prisma generate` dan build, migrator menjalankan
  `prisma migrate deploy`, runner berjalan non-root. Stack lokal memakai
  `docker-compose.yml`, `.env.docker.example`, dan `docker-entrypoint.sh`.
- Nixpacks/Coolify memakai `scripts/build-standalone.sh`. Build memerlukan
  `GITHUB_TOKEN` dengan `read:packages`, dan **jangan** menyetel
  `NODE_ENV=production` saat build karena dev dependency masih dibutuhkan.
- Sebelum seed produksi, salin roster lokal yang gitignored ke container
  aplikasi, lalu jalankan seed dari toolchain migrasi:

  ```bash
  APP_CONTAINER=<nama-atau-id-container>
  docker exec -u root "$APP_CONTAINER" mkdir -p /migrate/prisma/data/private
  docker cp prisma/data/private/pegawai.ts "$APP_CONTAINER":/migrate/prisma/data/private/pegawai.ts
  docker exec -w /migrate -e INITIAL_USER_PASSWORD="$INITIAL_USER_PASSWORD" "$APP_CONTAINER" bun run db:seed:prod
  ```

## Dokumentasi

- [CLAUDE.md](./CLAUDE.md) / [AGENTS.md](./AGENTS.md) — arsitektur, konvensi,
  invariant domain, matriks pengujian, Definition of Done.
- [docs/design.md](./docs/design.md) — bahasa visual, token, catatan pemakaian
  design system, dan konteks produk.
- [docs/architecture.md](./docs/architecture.md) — kontrak arsitektur yang
  ditegakkan lint.
- `graphify-out/GRAPH_REPORT.md` — knowledge graph kode.

## Proyek terkait

- [new-reminder](../new-reminder) — layanan notifikasi WhatsApp.
- [`@bpsprovkaltara/design-system`](../bpskaltara-design-system) — komponen UI.

## Kontribusi

- Conventional Commits berbahasa Indonesia.
- Untuk bug dan fitur, mulai dari uji reproduksi yang gagal, lalu implementasi
  minimal, lalu refactor. Validasi baru wajib punya uji negative-path.
- Perubahan sekecil mungkin; jangan refactor, rename, atau reformat di luar
  permintaan.
- Bangun UI dari design system, kelas `t-*` di
  `presentation/styles/chrome.css`, dan token HSL. Ikon lewat
  `presentation/components/icon.tsx`.
- Jalankan `bun run db:generate` setelah setiap perubahan skema.
- Review `git status` dan `git diff` sebelum menyatakan selesai.

## Lisensi

Privat — penggunaan internal BPS Provinsi Kalimantan Utara. Paket ditandai
`"private": true`; tidak ada lisensi publik yang diberikan.
