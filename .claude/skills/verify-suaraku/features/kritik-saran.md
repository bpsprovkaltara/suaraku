# Kritik dan saran anonim

## Sub-features

Pengguna mengirim masukan tanpa identitas.

## How to get to it (user POV)

Masuk sebagai pegawai dan buka `/kritik-saran`.

## Driving it with Playwright

Isi `Masukan Anda` dengan teks fiktif unik, pilih kategori opsional lalu klik `Kirim Masukan`. Pastikan konfirmasi tampak dan query baris `AnonFeedback` untuk isi, kategori, tanggal, serta ketiadaan kolom identitas.

## Gotchas

Periksa schema dan DB: tanggal dibulatkan ke hari, tidak ada user/IP/perangkat. Jangan menulis identitas di isi.
