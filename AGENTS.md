# AGENTS.md

Panduan ini berlaku untuk agen Codex yang bekerja di repository Suaraku. File ini mandiri; jangan mengandalkan `CLAUDE.md` sebagai include atau sumber aturan tersirat.

## Identitas proyek

Suaraku adalah platform internal BPS Kaltara untuk tiket, kritik dan saran anonim, forum aspirasi publik-ke-pegawai, knowledge base, dan notifikasi WhatsApp. UI serta istilah domain memakai bahasa Indonesia (`bidang`, `kategori`, `tiket`, `kritik-saran`, `aspirasi`, `pelapor`); pertahankan istilah itu.

## Sumber kebenaran

- Perilaku berjalan dan invariant: `src/`, `prisma/schema.prisma`, dan test di `tests/`.
- Versi, script, serta package manager: `package.json`, `pnpm-lock.yaml`, dan `.node-version`.
- Environment/deployment: `.env.example`, `next.config.ts`, `Dockerfile`, `docker-compose.yml`, `nixpacks.toml`, serta script terkait.
- Dokumen membantu orientasi, tetapi jika bertentangan dengan source, schema, manifest, atau test, ikuti artefak executable tersebut lalu perbarui dokumentasi dalam scope.

## Stack terverifikasi

| Concern | Pilihan |
|---|---|
| Runtime | Node **24** (`.node-version`; `engines.node >=22.12.0`) |
| Framework | Next.js **16.2.5** App Router, React **19.2.4** |
| Language | TypeScript 5, `strict: true`, target ES2017 |
| Database | PostgreSQL, Prisma **7.8.0**, `@prisma/adapter-pg` |
| Auth | NextAuth v5 credentials |
| Data client | REST `/api/v1` + TanStack React Query 5 |
| Form/validation | React Hook Form, resolvers, Zod 4 |
| UI | `@bpsprovkaltara/design-system` 4.5.x, Tailwind CSS 4, Lucide, Motion |
| Package manager | pnpm yang dipin oleh `packageManager` |

## Command

Gunakan `rtk` sebagai prefix command shell dalam sesi Codex; contoh `rtk pnpm test` atau `rtk git diff --check`.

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

- Package manager proyek adalah pnpm. `pnpm install` memerlukan `GITHUB_TOKEN` dari environment karena design system berasal dari GitHub Packages privat.
- Vitest membaca `tests/**/*.test.ts` di environment `node` dengan alias `@` ke `src`.
- Verifikasi standar adalah `pnpm type-check`, `pnpm lint`, lalu `pnpm test`. Jalankan hanya gate yang proporsional dengan scope dan laporkan kegagalan apa adanya.

## Environment

Salin `.env.example` ke `.env`; jangan commit nilai riil.

| Variable | Fungsi |
|---|---|
| `DATABASE_URL` | koneksi PostgreSQL |
| `AUTH_SECRET` | secret NextAuth |
| `NEXTAUTH_URL` | base URL aplikasi, default lokal `http://localhost:3003` |
| `UPLOAD_DIR` | storage lampiran, default `./var/uploads` |
| `PORT` | port server, 3003 |
| `REMINDER_API_URL` / `REMINDER_API_KEY` | REST `new-reminder` |
| `REMINDER_WEBHOOK_SECRET` | HMAC callback; sama dengan `NOTIFY_WEBHOOK_SECRET` di `new-reminder` |
| `APP_PUBLIC_URL` | base URL yang dapat dijangkau worker untuk `callbackUrl` |
| `INITIAL_USER_PASSWORD` | password seed production, minimal 8 karakter |

## Arsitektur

Dependency Clean Architecture mengarah ke dalam:

```text
app → interface-adapters → presentation → application → infrastructure → core
```

`src/core` tidak boleh mengimpor layer luar.

- `core/`: entity immutable, repository interface/DTO, use case, domain error, dan `Actor` framework-free. Entity memakai private constructor + `create()`, `update()` mengembalikan instance baru.
- `shared-kernel/`: `Result<T, E>`, `ok`/`err`, dan stable error code. Expected business failure menjadi `err`; invariant yang rusak melempar typed `DomainError`. Jangan swallow error.
- `infrastructure/`: implementasi `Prisma*Repository`, mapper row-ke-domain, auth adapter, notification adapter, dan storage. Prisma row tidak boleh bocor keluar.
- `application/`: composition root `resolve*UseCase()`, auth/session, RBAC, policy, dan error bridge. Route tidak menginstansiasi repository secara langsung.
- `interface-adapters/http/`: `withErrorMapping`, `unwrap`, error-to-status mapping, envelope `{ data }`, session/role guard, dan Zod parser.
- `presentation/`: REST client `/api/v1`, React Query hooks, providers, components, forms, dan styling.

Alur data:

```text
UI → React Query hook → /api/v1 → HTTP guard/validation
   → composition root → use case → repository interface
   → Prisma repository → PostgreSQL

Suaraku → new-reminder /api/v1/notifications → queue/worker WhatsApp
Suaraku ← HMAC callback /api/webhooks/new-reminder ← new-reminder
```

Server component adalah shell auth/role dan chrome statis; data domain client melewati REST + React Query. Untuk modul baru, ikuti urutan entity → repository interface/DTO → use case → Zod schema → Prisma repository → composition → route → hook. `bidang` adalah contoh sederhana; `kategori` menunjukkan validasi relasi via repo kedua.

## Modul dan invariant domain

- Modul aktif: `bidang`, `kategori`, `tickets`, `aspirasi`, `forum`, `kb`, `anon-feedback`, `feedback-kategori`, `notifications`, `users`, dan `webhooks`.
- Surface **Kritik & Saran** (`/kritik-saran`, `/api/v1/kritik-saran`) memetakan ke modul `anon-feedback`.
- Surface **Forum Aspirasi** (`/forum`) memakai `aspirasi` untuk post serta `forum` untuk comment, vote, dan accepted solution.
- `AnonFeedback` adalah kanal **zero-knowledge**: jangan simpan/menambahkan relasi user, IP, atau device; `createdAt` dibulatkan ke hari. Laporan kritik-saran hanya untuk `SUPERADMIN`.
- User memiliki himpunan role, sedangkan session memiliki satu active role. Active role default adalah role dengan privilege terendah; pergantian hanya boleh ke role dalam himpunan user.
- `mustChangePassword` memaksa ganti password setelah login/reset. Jangan memberi akses aplikasi sebelum kewajiban selesai.
- Coarse role gate berada di HTTP boundary; ownership/row-level authorization berada di use case dengan `Actor` dan policy murni. Jangan duplikasi check kepemilikan di route.
- Server component memakai `requireUser()`/`requireRole()`; API memakai `requireSession()`/`requireRoles()` yang melempar typed error lalu dipetakan boundary.
- `src/proxy.ts` melindungi route kecuali prefix publik yang terdaftar. Perubahan daftar publik adalah perubahan security-sensitive.
- Prisma client dihasilkan ke `src/generated/prisma`; jalankan `pnpm db:generate` setelah perubahan schema.
- `ui_kits/` hanya referensi statis dan tidak boleh diimpor ke aplikasi.

## Batas keamanan

- Validasi seluruh input di boundary dengan schema; authorization wajib fail-closed.
- Secret (`AUTH_SECRET`, credential database, GitHub token, API key, dan HMAC secret) hanya melalui environment/secret manager. Jangan tulis nilai riil ke source, fixture, log, atau dokumentasi.
- Upload tiket/aspirasi wajib memakai policy ukuran/jumlah dan allowlist MIME, deteksi magic bytes, serta penolakan spoofing. Sanitasi nama/storage key dan pastikan `path.resolve` tetap di bawah `UPLOAD_DIR`; jangan percaya MIME/path dari klien dan jangan izinkan SVG inline.
- Webhook keluar yang dapat dikonfigurasi wajib melewati SSRF guard: larang credential di URL serta loopback, link-local, metadata, dan jaringan privat; utamakan HTTPS.
- Callback masuk `POST /api/webhooks/new-reminder` wajib memverifikasi HMAC-SHA256 terhadap raw body memakai `REMINDER_WEBHOOK_SECRET` dan constant-time comparison sebelum parsing/proses bisnis.
- Pertahankan least privilege active role, zero-knowledge feedback, rate/abuse guard yang ada, dan data minimization pada log/error.

## Deployment

- `next build` menghasilkan bundle standalone; entry production `.next/standalone/server.js`.
- Docker memakai multi-stage image Node 24, install private package via build secret, Prisma generate/build, migrator, dan runner non-root.
- Nixpacks/Coolify memakai `scripts/build-standalone.sh`. Build membutuhkan `GITHUB_TOKEN` dengan `read:packages`; jangan set `NODE_ENV=production` saat build karena dev dependency masih diperlukan.

## Workflow perubahan

- Mulai dari working copy saat ini. Buat perubahan sekecil mungkin, jangan refactor/rename/reformat di luar permintaan, dan pertahankan dirty worktree pengguna.
- Untuk bug/fitur, gunakan TDD: test yang mereproduksi kegagalan lebih dahulu, implementasi minimal, lalu refactor. Validasi baru harus memiliki negative-path test.
- Buat object baru dan pertahankan immutability; jangan mutasi entity/state yang sudah ada.
- Validasi input pada system boundary, handle error pada setiap layer, dan jangan menambahkan fallback diam-diam.
- Review `git status` serta `git diff` sebelum selesai.

## Matriks pengujian

| Perubahan | Verifikasi minimum |
|---|---|
| Entity, value object, policy, use case | Unit test happy path, error domain, authorization/invariant |
| Prisma repository/schema | Unit/integration repository; `pnpm db:generate`; review migration |
| Route `/api/v1` atau webhook | Guard, validation, status/envelope, authz, HMAC/SSRF bila relevan |
| Hook/form/komponen | Test logic/state dan alur kritis; jangan hanya snapshot |
| Auth, upload, anon-feedback, integrasi | Negative-path dan regression test wajib |

Target coverage adalah **≥80% untuk kode baru/berubah**. Repo memiliki Vitest dan package coverage, tetapi `vitest.config.ts` belum menetapkan threshold repo-wide; jangan mengklaim gate otomatis yang tidak ada. Jalankan coverage relevan bila memungkinkan dan laporkan hasil aktual.

## Definition of Done

- Outcome permintaan bekerja dan perubahan tetap surgical.
- Invariant domain, dependency direction, authz, upload boundary, SSRF/HMAC, serta zero-knowledge tetap terjaga.
- Test/regresi yang relevan ditambahkan; `pnpm type-check`, `pnpm lint`, dan `pnpm test` lulus, atau kegagalan/skipped gate dilaporkan dengan alasan.
- Coverage kode baru/berubah ditargetkan ≥80%; jangan menyatakan angka tanpa hasil alat.
- Diff direview; docs, env example, schema/migration, atau deployment diperbarui bila kontrak terkait berubah.

## Larangan operasi destruktif dan eksternal

- Jangan reset/clean/delete massal, membuang dirty worktree, menimpa migration/data, menjalankan `prisma db push` ke database bersama/produksi, atau seed production tanpa target dan persetujuan eksplisit.
- Jangan commit, push, merge, publish, deploy, mengubah credential, atau memodifikasi resource pihak ketiga tanpa permintaan eksplisit pengguna.

## Aturan Codex

- Gunakan `rg`/`rg --files` untuk pencarian dan `rtk` sebagai prefix command jika didukung.
- Gunakan `apply_patch` untuk edit manual dan inspeksi diff setelahnya.
- Untuk API Next.js, Prisma, NextAuth, React Query, atau library yang mungkin berubah, cek dokumentasi resmi/Context7 sesuai versi manifest.
- Tidak perlu menjalankan Graphify ulang bila hanya file Markdown yang berubah.

## Graphify

Knowledge graph tersedia di `graphify-out/`.

- Sebelum menjawab pertanyaan arsitektur/codebase, baca `graphify-out/GRAPH_REPORT.md`; jika ada `graphify-out/wiki/index.md`, navigasikan wiki sebelum membaca raw file secara luas.
- Setelah mengubah **file kode**, jalankan `python3 -c "from graphify.watch import _rebuild_code; from pathlib import Path; _rebuild_code(Path('.'))"`.
- Perubahan dokumentasi saja tidak memerlukan rebuild Graphify.

<!-- SKILL-ROUTING:START -->
## Skill Routing

Katalog lengkap ada di level user dan tidak dipangkas. Blok ini cuma menunjuk
yang relevan untuk repo ini. Regenerasi: `/skill-routing`.
Terakhir diperbarui: 2026-07-28

### NOW
| Skill | Untuk apa di repo ini | Frasa pemicu |
|---|---|---|
| agent `everything-claude-code:security-reviewer` | anonimitas kritik dan saran, multi-role, visibilitas tiket per bidang | "cek keamanan", "anonimitas bocor?", "role bidang bisa lihat?" |
| agent `everything-claude-code:database-reviewer` | Prisma + adapter `pg`, riwayat drift schema dan migrasi aspirasi/forum | "review schema", "migrasi drift", "cek relasi" |
| `everything-claude-code:postgres-patterns` | query kotak masuk, badge jumlah, dan laporan kritik-saran | "query lambat", "badge salah hitung", "tambah index" |
| `impeccable` | riwayat padat `feat(ui)`/`fix` layout detail aspirasi, selector role, paginasi | "rapikan layout", "polish halaman", "UI detail aspirasi" |
| `ui-ux-pro-max` | halaman baru masih sering dirancang dari nol, bukan hanya menyelaraskan DS | "desain halaman", "atur spacing", "state kosong" |
| `everything-claude-code:api-design` | integrasi notifikasi WhatsApp keluar ke `new-reminder` lewat API key | "kontrak notifikasi", "integrasi WA", "desain endpoint" |
| agent `everything-claude-code:typescript-reviewer` | TypeScript strict, banyak boundary zod ↔ Prisma ↔ form | "review tipe", "validasi zod" |
| `everything-claude-code:test-coverage` | vitest + `@vitest/coverage-v8` terpasang, coverage masih tipis | "cek coverage", "test kurang" |
| `everything-claude-code:build-fix` | Next 16 + `type-check`, riwayat build Nixpacks rewel | "build gagal", "typecheck merah" |
| `superpowers:systematic-debugging` | bug visibilitas dan notifikasi lintas modul butuh isolasi bertahap | "kenapa nggak muncul", "notifikasi nggak jalan", "bug tiket" |
| `graphify` | `graphify-out/` ada; empat modul domain (tiket, K&S, aspirasi, KB) | "rebuild graph", "peta kode" |
| `superpowers:verification-before-completion` | DoD + matriks pengujian ada di `CLAUDE.md` | "sudah selesai?", "cek DoD" |
| `commit-commands:commit` | Conventional Commits berbahasa Indonesia | "commit", "buat commit" |

### LATER
- `everything-claude-code:e2e-testing` — aktifkan kalau `@playwright/test` masuk `devDependencies`; alur tiket multi-role layak diuji end-to-end.
- `dataviz` — aktifkan kalau laporan kritik-saran menambah grafik.
- `everything-claude-code:docker-patterns` dan `everything-claude-code:deployment-patterns` — aktifkan saat menyentuh Nixpacks, Dockerfile, atau Coolify.
- `document-skills:xlsx` — aktifkan kalau ekspor laporan tiket ke Excel diminta.
- `everything-claude-code:accessibility` — aktifkan saat audit form aspirasi publik.
- `mattpocock-skills:codebase-design` — aktifkan kalau ada `page.tsx` melewati ~500 baris.
- `vercel-react-view-transitions` — aktifkan kalau `motion` mau diganti transisi rute native.

### NEVER
Bahasa lain (Go, Rust, Java/Spring, Kotlin, C++, C#, Python, Perl, Dart/Flutter, Swift), mobile native, framework frontend lain (Vue, Svelte, Angular, Laravel, Django), domain bisnis lain (healthcare, logistik, finance, energy, customs, investor/market research, web3/DeFi) — tetap terpasang untuk proyek lain.

### BROKEN
- `everything-claude-code:docs-lookup` (agent) — frontmatter `tools:` menyebut `mcp__context7__*`, nama nyata di harness `mcp__plugin_everything-claude-code_context7__*`; agent tidak bisa memanggil MCP-nya.
- `~/.claude/skills/learned/` — direktori kosong tanpa `SKILL.md`, tidak pernah termuat.
- Sebagian besar command `everything-claude-code:*` (mis. `jira`, `instinct-*`, `pm2`) tidak punya `description`, jadi tidak pernah tersaring otomatis — panggil eksplisit atau abaikan.
<!-- SKILL-ROUTING:END -->
