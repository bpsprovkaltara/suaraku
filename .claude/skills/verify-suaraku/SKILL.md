---
name: verify-suaraku
description: Verifikasi UI Suaraku dan efek database menggunakan Playwright headless pada instance uji terisolasi.
---

# Verifikasi Suaraku

Baca [peta fitur](features/README.md) dan [testing](../../../docs/testing.md) untuk akun dan prasyarat. Jalankan dari root worktree milik sendiri. Siapkan dependensi `bun install --frozen-lockfile`, Prisma client `bun run db:generate`, dan `.env.test` berisi `TEST_DATABASE_URL` lokal dengan hak membuat database uji. Database produksi dan dev tidak digunakan.

## Launch dan drive

```sh
.claude/skills/verify-suaraku/scripts/run.ts
```

Helper memilih slug acak, menolak bila salah satu nama sudah ada, lalu memanggil Playwright repo melalui `scripts/browser-slot.sh`. Konfigurasi repo memigrasikan dan seed database `_test`, membangun aplikasi, serta memulai `next start` di port bebas. Ia tidak memakai `E2E_BASE_URL` atau server sesi lain. Skenario login mengisi form sebagai `pegawai`, memastikan halaman `Tiket Saya`, dan membaca akun dari database uji. Untuk fitur lain pada peta, perluas spec dan jalankan melalui helper yang sama; jangan mengganti alur pengguna dengan panggilan internal.

## Doctor

Jika gagal, periksa `pg_isready`, `.env.test`, `bun --version`, dan log Playwright. Pastikan database lokal dapat dibuat dan `with-browser-slot` tersedia. Server siap ketika Playwright berhasil membuka `/login`; kegagalan seed, build, atau autentikasi adalah kegagalan verifikasi.

## Evidence dan cleanup

Skenario menyimpan screenshot sebelum/sesudah, snapshot ARIA, dan baris akun fiktif di `test-results/verify/login/`. Untuk mutasi, simpan aksi dan hasil UI serta buktikan perubahan database; jangan simpan data riil. Helper menunggu Playwright berhenti lalu menghapus hanya dua database dengan slug acak miliknya; bukti tetap ada. Jika proses helper terputus paksa, periksa nama database uji yatim dengan `scripts/gc-test-dbs.py` workspace sebelum pembersihan manual. Slot menghentikan proses browser dan server yang dijalankannya.
