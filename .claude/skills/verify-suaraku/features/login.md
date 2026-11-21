# Login dan peran

## Sub-features

Masuk sebagai pengguna aktif; peran menentukan halaman utama.

## How to get to it (user POV)

Buka `/login`; gunakan username dan sandi akun uji.

## Driving it with Playwright

Isi label `Username` dan `Kata sandi`, klik `Masuk`, pastikan pegawai tiba di `/tiket-saya` dan heading `Tiket Saya` terlihat. Buktikan baris akun aktif dan perannya di DB; helper menjalankan ini.

## Gotchas

Matriks semua peran dan akun nonaktif tersedia di `e2e/role-matrix.spec.ts`.
