# Testing

Standar workspace ada di `TESTING.md` (§2–§5). Dokumen ini mencatat penerapannya di suaraku.

## Database uji

`bun run test` menjalankan seluruh Vitest. `tests/global-setup.ts` menyiapkan DB integrasi sekali per run lewat `tests/helpers/test-db.ts`:

| Database | Nama |
|---|---|
| Templat | `suaraku_<slug>_tmpl_test` |
| Run | `suaraku_<slug>_test` |

- Slug `main` di checkout utama, `snake(basename)` di worktree; `TEST_DB_SLUG` menimpanya.
- Nama harus cocok `^[a-z0-9_]+_test$` sebelum query pertama dikirim.
- Templat dibangun ulang dengan `prisma migrate deploy` hanya bila hash `prisma/migrations` berubah (disimpan sebagai komentar DB). DB run dibuat ulang setiap run dengan `CREATE DATABASE ... TEMPLATE`.
- `TEST_DATABASE_URL` menunjuk server lokal saja, tanpa nama DB dan tanpa `?host=`. `DATABASE_URL` aplikasi tidak pernah dipakai.
- Tanpa `TEST_DATABASE_URL`, suite di `tests/integration/` di-skip dengan peringatan; unit test tetap jalan.

```bash
cp .env.test.example .env.test   # isi USER
bun run test
```

Helper hanya membaca variabel `TEST_*` dari `.env.test`. Worktree tanpa `.env.test` memakai milik checkout utama. CI memakai `postgres:16` dan `TEST_DATABASE_URL` tanpa nama DB, sehingga run CI memakai `suaraku_main_test`.

Jalankan Vitest lewat `bun run test` atau `bun --bun vitest`: adapter hash memakai `Bun.password`, yang tidak ada bila Vitest jalan di Node (`bunx vitest`).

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

Chromium headless. Trace, screenshot, dan video hanya disimpan saat gagal (`test-results/`). Job CI `e2e` memakai `postgres:16` dan mengunggah `test-results/` serta `playwright-report/` sebagai artefak `e2e-trace` bila gagal.

## Seed dev

```bash
bun run db:seed
```

Seed demo bersifat destruktif: semua tabel dikosongkan lalu diisi data demo dan akun uji di atas. Akun demo juga memakai `Test1234!`. Seed menolak bila `NODE_ENV=production`, host bukan localhost/127.0.0.1/[::1] (termasuk override `?host=`), atau nama DB bukan `suaraku`, `*_dev`, `*_test`. Seed produksi tetap `db:seed:prod`.

Guard nama DB uji ada di `tests/test-db.test.ts`; guard seed dan isi fixture di `tests/test-accounts.test.ts`; integrasi pertama di `tests/integration/user-repository.integration.test.ts`.
