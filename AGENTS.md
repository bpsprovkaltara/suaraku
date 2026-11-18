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

Next.js `16.3.3` App Router + React `19.2.8`, TypeScript 5 `strict`, target
ES2017. Bun `1.3.14` sebagai package manager dan runtime dev/build/test/server
(`packageManager`, `engines.bun >=1.3.14`; pnpm/npm ditolak `preinstall`).
PostgreSQL lewat Prisma `7.8.0` + `@prisma/adapter-pg`, client digenerate ke
`src/generated/prisma`. Auth NextAuth v5 credentials. Data client REST
`/api/v1` + TanStack React Query 5. Form React Hook Form + Zod 4. UI
salinan registry design system BPS + Tailwind CSS 4 + Lucide + Motion.

Dependency Clean Architecture mengarah ke dalam. `src/core` **tidak boleh**
mengimpor layer luar. Alias `@/*` → `src/*`. Batasnya ditegakkan
`eslint.config.mjs` dan gagal di CI, bukan sekadar tertulis di sini.

```text
app/ ─────────► application/composition ─────────► core/
presentation/ ─┘                    │
                                    └──► infrastructure/ ──► core/
```

- **`core/`** — entity, repository interface/DTO, use case, domain error, dan
  `Actor`, semuanya framework-free. Entity memakai private constructor + static
  `create()` untuk validasi invariant, immutable, `update()` mengembalikan
  instance baru, plus `toJSON()`. `core/services/` menampung fungsi murni tanpa
  I/O — policy, validasi, kalkulasi — dan **boleh** diimpor UI supaya klien
  menegakkan aturan yang sama dengan server; `core/ports/` menampung antarmuka
  ke dunia luar (`INotifier`, `IPasswordHasher`, `IMenaraDirectory`). Begitu
  sebuah fungsi butuh repository, ia use case dan hanya dirakit di
  `application/composition/`.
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

**Pola ini sedang berubah.** Sebagian besar halaman masih mengambil data domain
lewat REST `/api/v1` + React Query dari klien. Arah yang dituju mengikuti
anjuran Next.js: Server Component mengambil data langsung lewat composition,
mutasi dari klien memakai Server Action tipis, dan route handler disediakan
untuk konsumen di luar aplikasi. React Query tetap dipakai untuk kebutuhan
klien sejati — polling, optimistic update, infinite scroll. `page.tsx` dan
`layout.tsx` sudah dipagari agar tidak mengimpornya. Kode baru mengikuti pola
baru; konversi halaman lama berjalan bertahap.

Untuk modul baru ikuti urutan:
entity → repository interface/DTO → use case → Zod schema di
`shared/validations/` → Prisma repository → composition → route → hook.
`bidang` adalah contoh paling sederhana; `kategori` menunjukkan validasi relasi
lewat repository kedua.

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

- Baca `../../WORKFLOW.md` sebelum memulai perubahan.
- Untuk detail mode/scope dan quality gate, buka `../../PLAYBOOKS.md` bila relevan.
- Berlaku sama di Claude Code dan OpenCode — keduanya membaca file ini dan
  skill di `.claude/skills/`. Jangan menganggap capability tool tersedia tanpa
  memeriksa runtime aktif.
- OpenCode tidak memuat `../../WORKFLOW.md` otomatis; baca sendiri saat memulai.

## Rujukan

Indeks dokumentasi: `README.md` di root. Arsitektur mendalam di
`docs/architecture.md`, bahasa visual di `docs/design.md`, penyiapan
lingkungan di `README.md`; dokumen PRD produk: `PRD - Suaraku.docx`.
Lihat juga `DESIGN.md`, `docs/testing.md`, dan `docs/agents/`.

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

<!-- NEXT-AGENTS-MD-START -->[Next.js Docs Index]|root: ./node_modules/next/dist/docs|STOP. What you remember about Next.js is WRONG for this project. Always search docs and read before any task.|If docs missing, run this command first: bunx @next/codemod agents-md --output AGENTS.md|01-app:{04-glossary.md}|01-app/01-getting-started:{01-installation.md,02-project-structure.md,03-layouts-and-pages.md,04-linking-and-navigating.md,05-server-and-client-components.md,06-fetching-data.md,07-mutating-data.md,08-caching.md,09-revalidating.md,10-error-handling.md,11-css.md,12-images.md,13-fonts.md,14-metadata-and-og-images.md,15-route-handlers.md,16-proxy.md,17-deploying.md,18-upgrading.md}|01-app/02-guides:{adopting-partial-prefetching.md,ai-agents.md,analytics.md,authentication-with-cache-components.md,authentication.md,backend-for-frontend.md,building.md,caching-without-cache-components.md,cdn-caching.md,ci-build-caching.md,content-security-policy.md,css-in-js.md,custom-server.md,data-security.md,debugging.md,deploying-to-platforms.md,draft-mode.md,environment-variables.md,forms.md,how-revalidation-works.md,incremental-static-regeneration-cache-components.md,incremental-static-regeneration.md,instant-navigation.md,instrumentation.md,interactive-apps.md,internationalization.md,json-ld.md,lazy-loading.md,local-development.md,mcp.md,mdx.md,memory-usage.md,migrating-to-cache-components.md,multi-tenant.md,multi-zones.md,offline-support.md,open-telemetry.md,optimizing-prefetching.md,package-bundling.md,ppr-platform-guide.md,prefetching.md,preserving-ui-state.md,preventing-flash-before-hydration.md,production-checklist.md,progressive-web-apps.md,public-static-pages.md,redirecting.md,rendering-philosophy.md,sass.md,scripts.md,self-hosting.md,server-actions.md,server-and-client-boundary.md,single-page-applications.md,static-exports.md,streaming.md,tailwind-v3-css.md,third-party-libraries.md,videos.md,view-transitions.md}|01-app/02-guides/client-side-data-fetching:{swr.md,tanstack-query.md}|01-app/02-guides/migrating:{app-router-migration.md,from-create-react-app.md,from-vite.md}|01-app/02-guides/testing:{cypress.md,jest.md,playwright.md,vitest.md}|01-app/02-guides/upgrading:{codemods.md,version-14.md,version-15.md,version-16.md}|01-app/03-api-reference:{07-edge.md,08-turbopack.md}|01-app/03-api-reference/01-directives:{use-cache-private.md,use-cache-remote.md,use-cache.md,use-client.md,use-server.md}|01-app/03-api-reference/02-components:{font.md,form.md,image.md,link.md,script.md}|01-app/03-api-reference/03-file-conventions/01-metadata:{app-icons.md,manifest.md,opengraph-image.md,robots.md,sitemap.md}|01-app/03-api-reference/03-file-conventions/02-route-segment-config:{dynamicParams.md,instant.md,maxDuration.md,preferredRegion.md,prefetch.md,runtime.md}|01-app/03-api-reference/03-file-conventions:{default.md,dynamic-routes.md,error.md,forbidden.md,instrumentation-client.md,instrumentation.md,intercepting-routes.md,layout.md,loading.md,mdx-components.md,middleware.md,not-found.md,page.md,parallel-routes.md,proxy.md,public-folder.md,route-groups.md,route.md,src-folder.md,template.md,unauthorized.md}|01-app/03-api-reference/04-functions:{after.md,cacheLife.md,cacheTag.md,catchError.md,connection.md,cookies.md,draft-mode.md,fetch.md,forbidden.md,generate-image-metadata.md,generate-metadata.md,generate-sitemaps.md,generate-static-params.md,generate-viewport.md,headers.md,image-response.md,io.md,next-request.md,next-response.md,next-root-params.md,not-found.md,permanentRedirect.md,redirect.md,refresh.md,revalidatePath.md,revalidateTag.md,unauthorized.md,unstable_cache.md,unstable_noStore.md,unstable_rethrow.md,updateTag.md,use-link-status.md,use-offline.md,use-params.md,use-pathname.md,use-report-web-vitals.md,use-router.md,use-search-params.md,use-selected-layout-segment.md,use-selected-layout-segments.md,userAgent.md}|01-app/03-api-reference/05-config/01-next-config-js:{adapterPath.md,allowedDevOrigins.md,appDir.md,assetPrefix.md,authInterrupts.md,basePath.md,cacheComponents.md,cacheHandlers.md,cacheLife.md,cacheMaxMemorySize.md,compress.md,crossOrigin.md,cssChunking.md,deploymentId.md,devIndicators.md,distDir.md,env.md,expireTime.md,exportPathMap.md,generateBuildId.md,generateEtags.md,headers.md,htmlLimitedBots.md,httpAgentOptions.md,images.md,incrementalCacheHandlerPath.md,inlineCss.md,instrumentationClientInject.md,logging.md,mdxRs.md,onDemandEntries.md,optimizePackageImports.md,output.md,outputHashSalt.md,pageExtensions.md,partialPrefetching.md,poweredByHeader.md,prefetchInlining.md,productionBrowserSourceMaps.md,proxyClientMaxBodySize.md,reactCompiler.md,reactMaxHeadersLength.md,reactStrictMode.md,redirects.md,rewrites.md,sassOptions.md,serverActions.md,serverComponentsHmrCache.md,serverExternalPackages.md,staleTimes.md,staticGeneration.md,supportsImmutableAssets.md,taint.md,trailingSlash.md,transpilePackages.md,turbopack.md,turbopackChunking.md,turbopackFileSystemCache.md,turbopackIgnoreIssue.md,turbopackLocalPostcssConfig.md,turbopackMemoryEviction.md,turbopackRustReactCompiler.md,typedRoutes.md,typescript.md,urlImports.md,useLightningcss.md,useOffline.md,useTypeScriptCli.md,webVitalsAttribution.md,webpack.md}|01-app/03-api-reference/05-config:{02-typescript.md,03-eslint.md}|01-app/03-api-reference/06-cli:{create-next-app.md,next.md}|01-app/03-api-reference/07-adapters:{01-configuration.md,02-creating-an-adapter.md,03-api-reference.md,04-testing-adapters.md,05-routing-with-next-routing.md,06-implementing-ppr-in-an-adapter.md,07-runtime-integration.md,08-invoking-entrypoints.md,09-output-types.md,10-routing-information.md,11-use-cases.md,12-immutable-static-assets.md}|02-pages/01-getting-started:{01-installation.md,02-project-structure.md,04-images.md,05-fonts.md,06-css.md,11-deploying.md}|02-pages/02-guides:{analytics.md,authentication.md,babel.md,ci-build-caching.md,content-security-policy.md,css-in-js.md,custom-server.md,debugging.md,draft-mode.md,environment-variables.md,forms.md,incremental-static-regeneration.md,instrumentation.md,internationalization.md,lazy-loading.md,mdx.md,multi-zones.md,open-telemetry.md,package-bundling.md,post-css.md,preview-mode.md,production-checklist.md,redirecting.md,sass.md,scripts.md,self-hosting.md,static-exports.md,tailwind-v3-css.md,third-party-libraries.md}|02-pages/02-guides/migrating:{app-router-migration.md,from-create-react-app.md,from-vite.md}|02-pages/02-guides/testing:{cypress.md,jest.md,playwright.md,vitest.md}|02-pages/02-guides/upgrading:{codemods.md,version-10.md,version-11.md,version-12.md,version-13.md,version-14.md,version-9.md}|02-pages/03-building-your-application/01-routing:{01-pages-and-layouts.md,02-dynamic-routes.md,03-linking-and-navigating.md,05-custom-app.md,06-custom-document.md,07-api-routes.md,08-custom-error.md}|02-pages/03-building-your-application/02-rendering:{01-server-side-rendering.md,02-static-site-generation.md,04-automatic-static-optimization.md,05-client-side-rendering.md}|02-pages/03-building-your-application/03-data-fetching:{01-get-static-props.md,02-get-static-paths.md,03-get-server-side-props.md,05-client-side.md}|02-pages/03-building-your-application/06-configuring:{12-error-handling.md}|02-pages/04-api-reference:{06-edge.md,08-turbopack.md}|02-pages/04-api-reference/01-components:{font.md,form.md,head.md,image-legacy.md,image.md,link.md,script.md}|02-pages/04-api-reference/02-file-conventions:{instrumentation.md,proxy.md,public-folder.md,src-folder.md}|02-pages/04-api-reference/03-functions:{catchError.md,get-initial-props.md,get-server-side-props.md,get-static-paths.md,get-static-props.md,next-request.md,next-response.md,use-params.md,use-report-web-vitals.md,use-router.md,use-search-params.md,userAgent.md}|02-pages/04-api-reference/04-config/01-next-config-js:{adapterPath.md,allowedDevOrigins.md,assetPrefix.md,basePath.md,bundlePagesRouterDependencies.md,compress.md,crossOrigin.md,deploymentId.md,devIndicators.md,distDir.md,env.md,exportPathMap.md,generateBuildId.md,generateEtags.md,headers.md,httpAgentOptions.md,images.md,logging.md,onDemandEntries.md,optimizePackageImports.md,output.md,pageExtensions.md,poweredByHeader.md,productionBrowserSourceMaps.md,proxyClientMaxBodySize.md,reactStrictMode.md,redirects.md,rewrites.md,serverExternalPackages.md,trailingSlash.md,transpilePackages.md,turbopack.md,turbopackChunking.md,typescript.md,urlImports.md,useLightningcss.md,useTypeScriptCli.md,webVitalsAttribution.md,webpack.md}|02-pages/04-api-reference/04-config:{01-typescript.md,02-eslint.md}|02-pages/04-api-reference/05-cli:{create-next-app.md,next.md}|02-pages/04-api-reference/06-adapters:{01-configuration.md,02-creating-an-adapter.md,03-api-reference.md,04-testing-adapters.md,05-routing-with-next-routing.md,06-runtime-integration.md,07-invoking-entrypoints.md,08-output-types.md,09-routing-information.md,10-use-cases.md}|03-architecture:{accessibility.md,fast-refresh.md,nextjs-compiler.md,supported-browsers.md}|04-community:{01-contribution-guide.md,02-rspack.md}<!-- NEXT-AGENTS-MD-END -->
