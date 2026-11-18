# Testing

Standar workspace ada di `TESTING.md` (§2–§5). Dokumen ini mencatat penerapannya di suaraku.

## Lane dan perintah

Lane suaraku: server-bun, e2e, docker (`TESTING.md` §2a). Kode server dites di Bun (`bun --bun vitest`); Playwright berjalan di Node 24 (`.node-version`); job CI `e2e` belum memasang `setup-node`, menyusul di tiket CI.

| Tier | Perintah | Isi |
|---|---|---|
| Cepat, tanpa service | `bun run check` | lint + typecheck + `test:unit` |
| Unit | `bun run test:unit` | project Vitest `unit`: semua `tests/**/*.test.{ts,tsx}` kecuali `*.integration.test.ts`; tanpa DB/Redis/jaringan |
| Integrasi | `bun run test:integration` | project `integration`: `tests/**/*.integration.test.ts` terhadap DB uji worktree |
| Keduanya | `bun run test` | unit + integrasi |
| Gate CI | `bun run test:coverage` | unit + integrasi dengan threshold coverage |
| E2E | `bun run test:e2e` | Playwright, smoke matriks peran + axe |

- Test yang memakai `testDatabaseUrl()` wajib bernama `*.integration.test.ts`. Di project `unit` helper itu melempar error, jadi salah tempat gagal, bukan skip diam-diam.
- Project `integration` tanpa `TEST_DATABASE_URL` gagal di globalSetup. `bun run check` tidak butuh DB.
- Jalankan Vitest lewat script di atas atau `bun --bun vitest`: adapter hash memakai `Bun.password`, yang tidak ada bila Vitest jalan di Node (`bunx vitest`). `Bun.*` hanya ada di adapter itu dan di skrip seed (`prisma/seed*.ts`).

## Coverage

Provider istanbul (V8 butuh `node:inspector`, tidak ada di Bun). `include` mencakup seluruh `src/`; exclude hanya client Prisma hasil generate dan berkas `*.d.ts` (`vitest.config.ts`, alasan per baris).

| Metrik | Baseline | Threshold | Diukur | Tindak lanjut |
|---|---|---|---|---|
| lines | 26,66% | 26 | 2026-11-03 | menuju 80%, [#14](https://github.com/bpsprovkaltara/suaraku/issues/14) |
| functions | 17,90% | 17 | 2026-11-03 | menuju 80%, [#14](https://github.com/bpsprovkaltara/suaraku/issues/14) |
| branches | 22,55% | 22 | 2026-11-03 | menuju 80%, [#14](https://github.com/bpsprovkaltara/suaraku/issues/14) |
| statements | 26,15% | 26 | 2026-11-03 | menuju 80%, [#14](https://github.com/bpsprovkaltara/suaraku/issues/14) |

Diukur tiga kali di DB uji worktree dengan `bun run test:coverage`; ketiga run identik. Threshold = floor baseline dan hanya boleh naik.

## Aturan lint test

`eslint.config.mjs` (blok `test/*`) menegakkan `TESTING.md` §5b sebagai error: `@vitest/eslint-plugin` di `tests/`, `eslint-plugin-playwright` di `e2e/`, dan `require-description` dari `@eslint-community/eslint-plugin-eslint-comments` di keduanya.

- Hasil `Result` dan `safeParse` ditegaskan dengan `assertOk`, `assertErr`, dan `assertSuccess` dari `tests/helpers/assert-result.ts`, bukan `if (isOk(res)) expect(...)`. Helper itu gagal bila cabangnya salah dan sekaligus mempersempit tipe.
- Di `e2e/`, helper `expectHome` dan `checkAccessibility` dihitung sebagai assertion.

## Database uji

`tests/global-setup.ts` (project `integration`) menyiapkan DB integrasi sekali per run lewat `tests/helpers/test-db.ts`:

| Database | Nama |
|---|---|
| Templat | `suaraku_<slug>_tmpl_test` |
| Run | `suaraku_<slug>_test` |

- Slug `main` di checkout utama, `snake(basename)` di worktree; `TEST_DB_SLUG` menimpanya.
- Nama harus cocok `^[a-z0-9_]+_test$` sebelum query pertama dikirim.
- Templat dibangun ulang dengan `prisma migrate deploy` hanya bila hash `prisma/migrations` berubah (disimpan sebagai komentar DB). DB run dibuat ulang setiap run dengan `CREATE DATABASE ... TEMPLATE`.
- `TEST_DATABASE_URL` menunjuk server lokal saja, tanpa nama DB dan tanpa `?host=`. `DATABASE_URL` aplikasi tidak pernah dipakai.

```bash
cp .env.test.example .env.test   # isi USER
bun run test
```

Helper hanya membaca variabel `TEST_*` dari `.env.test`. Worktree tanpa `.env.test` memakai milik checkout utama. CI memakai `postgres:16` dan `TEST_DATABASE_URL` tanpa nama DB, sehingga run CI memakai `suaraku_main_test`.

## Akun uji

Sumber tunggal: `prisma/test-accounts.ts`. Login memakai username; sandi semua akun `TEST_PASSWORD=Test1234!` (bukan rahasia).

| Username | Peran | Aktif | Kegunaan |
|---|---|---|---|
| `superadmin` | SUPERADMIN | ya | Superadmin |
| `admin` | ADMIN (bidang IPDS) | ya | Admin |
| `pimpinan` | PIMPINAN | ya | Pimpinan |
| `pegawai` | PEGAWAI | ya | Pegawai, unit Statistik Sosial |
| `pegawai2` | PEGAWAI | ya | Isolasi: peran sama, unit Neraca Wilayah |
| `nonaktif` | PEGAWAI | tidak | Login harus ditolak |
| `tanpaunit` | PEGAWAI | ya | Tanpa unit kerja |

## E2E

```bash
bunx playwright install chromium   # sekali per mesin
bun run test:e2e
E2E_SKIP_BUILD=1 bun run test:e2e   # pakai .next yang sudah ada
E2E_BASE_URL=http://127.0.0.1:3003 bun run test:e2e   # server luar, tanpa webServer dan DB lokal
```

`playwright.config.ts` menjalankan `next start` di port bebas (`reuseExistingServer: false`). Sebelum server start, `e2e/setup-db.ts` membuat ulang `suaraku_<slug>_e2e_test` dari templat worktree dan menjalankan `prisma/seed.ts` (demo + akun uji). Lalu `bun run build`, kecuali `E2E_SKIP_BUILD=1`. `AUTH_SECRET` acak per run. DB E2E terpisah dari DB Vitest, jadi keduanya bisa berjalan bersamaan.

- `e2e/auth.setup.ts` login lewat UI sekali per akun aktif dan menyimpan `storageState` di `e2e/.auth/` (gitignored).
- `e2e/role-matrix.spec.ts` membuka halaman utama tiap akun (`roleHome`), lalu satu halaman peran lain yang harus dikembalikan `requireRole` ke halaman utama:

| Akun | Halaman utama | Halaman peran lain |
|---|---|---|
| `superadmin` | `/kotak-masuk` | tidak ada (SUPERADMIN boleh semua) |
| `admin` | `/kotak-masuk` | `/pengguna` |
| `pimpinan` | `/analitik` | `/pengguna` |
| `pegawai`, `pegawai2`, `tanpaunit` | `/tiket-saya` | `/analitik` |

- `nonaktif` ditolak dengan pesan "Username atau kata sandi salah."
- Halaman utama tiap akun dipindai axe (`e2e/accessibility.ts`): tag WCAG 2.0/2.1/2.2 A dan AA, pelanggaran serious atau critical gagal. Scan menunggu animasi masuk selesai. Aturan yang dimatikan tercatat di berkas itu beserta issue-nya.
- Flake: `forbidOnly` dan `failOnFlakyTests` aktif di CI; retry 1 di CI hanya untuk merekam trace, 0 di lokal. Test yang lulus setelah retry tetap menggagalkan run.

Chromium headless. Trace, screenshot, dan video hanya disimpan saat gagal (`test-results/`). Job CI `e2e` memakai `postgres:16` dan mengunggah `test-results/` serta `playwright-report/` sebagai artefak `e2e-trace` bila gagal.

## Profil lane

Suaraku adalah Next.js full stack. Bobot utama pengujian berada pada unit
dan integrasi melalui use case, repository, route handler, dan Server Action.
Browser dipakai untuk smoke matriks peran dan beberapa journey pengguna.
`test:e2e` melalui `scripts/browser-slot.sh` mengambil slot mesin sebelum
menyalakan browser; CI menjalankan perintah langsung. Worker lokal berasal
dari `PW_WORKERS` (default 2), CI tetap satu worker, dan seluruh run dibatasi
45 menit. Sub-agent menjalankan tier tanpa browser; gate menjalankan E2E
sekali setelah hasil digabung (workspace `TESTING.md` §5e).

Wrapper `with-browser-slot` harus ada di PATH, dipasang melalui machine-sync
workspace. Bila slot sibuk, tunggu pemegangnya; jangan menyalakan Chromium
melalui perintah lain. Untuk verifikasi perjalanan pengguna dan peta fitur,
lihat [verify-suaraku](../.claude/skills/verify-suaraku/SKILL.md).

## Seed dev

```bash
bun run db:seed
```

Seed demo bersifat destruktif: semua tabel dikosongkan lalu diisi data demo dan akun uji di atas. Akun demo juga memakai `Test1234!`. Seed menolak bila `NODE_ENV=production`, host bukan localhost/127.0.0.1/[::1] (termasuk override `?host=`), atau nama DB bukan `suaraku`, `*_dev`, `*_test`. Seed produksi tetap `db:seed:prod`.

Guard nama DB uji ada di `tests/test-db.test.ts`; guard seed dan isi fixture di `tests/test-accounts.test.ts`; integrasi pertama di `tests/integration/user-repository.integration.test.ts`.
