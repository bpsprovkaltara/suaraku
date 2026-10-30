# Testing

Standar workspace ada di `TESTING.md` (§2–§4). Dokumen ini mencatat penerapannya di suaraku.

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

## Seed dev

```bash
bun run db:seed
```

Seed demo bersifat destruktif: semua tabel dikosongkan lalu diisi data demo dan akun uji di atas. Akun demo juga memakai `Test1234!`. Seed menolak bila `NODE_ENV=production`, host bukan localhost/127.0.0.1/[::1] (termasuk override `?host=`), atau nama DB bukan `suaraku`, `*_dev`, `*_test`. Seed produksi tetap `db:seed:prod`.

Guard nama DB uji ada di `tests/test-db.test.ts`; guard seed dan isi fixture di `tests/test-accounts.test.ts`; integrasi pertama di `tests/integration/user-repository.integration.test.ts`.
