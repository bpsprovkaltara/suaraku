# Plan: Format Ekspor Laporan Bulanan Profesional (Terpisah)

## Context

Halaman `/laporan` saat ini memiliki dua jenis laporan: **Laporan Kinerja Tiket** dan **Rekap Ide dan Masukan**. Kedua laporan menggunakan `window.print()` untuk ekspor PDF — yang pada dasarnya mencetak halaman website apa adanya (termasuk sidebar, toolbar, dan layout web). Hasilnya tidak profesional dan kedua laporan tercampur dalam satu cetakan.

**Tujuan:** Buat format laporan profesional yang terpisah untuk tiket dan untuk ide/masukan, dengan layout dokumen resmi (kop surat, tabel data, footer), bukan screenshot halaman web.

## Approach

Buat **halaman cetak terpisah** — route standalone tanpa AppShell yang merender dokumen laporan profesional dengan CSS khusus cetak. Tombol "Cetak / PDF" akan membuka halaman ini di tab baru, yang otomatis memanggil dialog cetak browser.

### Struktur dokumen profesional

- **Kop Surat**: Logo BPS + "BADAN PUSAT STATISTIK PROVINSI KALIMANTAN UTARA" + garis pemisah
- **Judul Laporan**: Rata tengah, tebal, dengan periode
- **Info Meta**: Periode, tanggal cetak, klasifikasi
- **Ringkasan KPI**: Kotak metrik profesional (bukan kartu web)
- **Tabel Data**: Tabel bersih dengan header, border, dan baris zebra
- **Footer**: Nomor halaman, timestamp cetak, nama sistem

## Files to Modify

| File | Perubahan |
|------|-----------|
| `src/app/(app)/laporan/report-view.tsx` | Ganti tombol "Cetak / PDF" agar buka tab baru ke halaman cetak |
| `src/presentation/styles/chrome.css` | Tambah CSS untuk `.rpt-*` (kelas cetak dokumen profesional) |

## Files to Create

| File | Fungsi |
| ------ | -------- |
| `src/app/(print)/layout.tsx` | Layout standalone untuk halaman cetak (tanpa AppShell, include CSS cetak) |
| `src/app/(print)/laporan/tiket/page.tsx` | Server component: ambil data tiket, render laporan profesional |
| `src/app/(print)/laporan/tiket/print-report.tsx` | Template dokumen: kop, KPI, tabel status, kategori, admin, kepuasan |
| `src/app/(print)/laporan/masukan/page.tsx` | Server component: ambil data masukan, render laporan profesional |
| `src/app/(print)/laporan/masukan/print-report.tsx` | Template dokumen: kop, ringkasan, tabel kategori, daftar masukan |

## Reuse (kode yang sudah ada)

- `resolveGetMonthlyReportUseCase()` — dari `src/application/composition/tickets.ts` (fetch data tiket server-side)
- `resolveGetFeedbackReportUseCase()` — dari `src/application/composition/anon-feedback.ts` (fetch data masukan server-side)
- `inboxScopeFor(user)` — dari `src/core/use-cases/tickets/ticket-authorization.ts` (scope bidang)
- `requireRoles()` + `requireSession()` — dari `src/interface-adapters/http` (autentikasi)
- `BULAN_ID_FULL`, `currentMonth`, `lastFullMonth` — dari `src/core/use-cases/tickets/analytics-math.ts`
- `STATUS_CONFIG` — dari `src/application/tickets/status.ts` (label status tiket)
- `/public/favicon.svg` — logo BPS untuk kop surat
- `GeistSans` + `GeistMono` — font yang sudah ter-load di root layout

## Steps

- [ ] **Step 1: Buat route group `(print)` dengan layout standalone**
  - `src/app/(print)/layout.tsx` — layout tanpa AppShell, import chrome.css + tambah CSS cetak, include auto-print script
  - Validasi sesi di level page (bukan layout)

- [ ] **Step 2: Tambah CSS kelas profesional di `chrome.css`**
  - `.rpt-page` — container A4, margin, font
  - `.rpt-kop` — kop surat (flex logo + teks institusi + garis)
  - `.rpt-title` — judul laporan rata tengah
  - `.rpt-meta` — baris info meta (periode, tanggal)
  - `.rpt-kpis` — grid KPI profesional (border, tidak ada shadow)
  - `.rpt-table` — tabel data bersih (border-collapse, header gelap, zebra)
  - `.rpt-footer` — footer fixed dengan nomor halaman
  - `.rpt-section` — divider section dengan judul
  - Print-specific: `@page { size: A4; margin: 18mm; }`

- [ ] **Step 3: Buat halaman cetak laporan tiket**
  - `src/app/(print)/laporan/tiket/page.tsx` — server component, parse query `bulan`/`tahun`, validasi sesi+role, fetch data via use case
  - `src/app/(print)/laporan/tiket/print-report.tsx` — template:
    - Kop surat BPS
    - Judul: "Laporan Kinerja Tiket Bulanan"
    - Periode + tanggal cetak
    - Ringkasan KPI (Masuk, Selesai, Rasio, Avg Hari, Kepuasan) — dalam tabel kotak
    - Tabel distribusi status tiket
    - Tabel kategori terbanyak
    - Tabel kinerja admin
    - Tabel kepuasan per bintang
    - Footer dengan info cetak

- [ ] **Step 4: Buat halaman cetak laporan ide & masukan**
  - `src/app/(print)/laporan/masukan/page.tsx` — server component, parse query, validasi SUPERADMIN, fetch data
  - `src/app/(print)/laporan/masukan/print-report.tsx` — template:
    - Kop surat BPS
    - Judul: "Rekap Ide dan Masukan Bulanan"
    - Periode + tanggal cetak + catatan "Kanal Anonim"
    - Ringkasan: total masukan
    - Tabel distribusi per kategori
    - Tabel daftar masukan (No, Tanggal, Kategori, Isi)
    - Footer dengan info cetak

- [ ] **Step 5: Ubah tombol "Cetak / PDF" di `report-view.tsx`**
  - Tiket: `window.open(\`/laporan/cetak/tiket?bulan=${bulan}&tahun=${tahun}\`, "_blank")`
  - Masukan: `window.open(\`/laporan/cetak/masukan?bulan=${bulan}&tahun=${tahun}\`, "_blank")`
  - Hapus `window.print()` lama

- [ ] **Step 6: Auto-print script**
  - Di setiap print page: `<script>` kecil yang panggil `window.print()` setelah load
  - Gunakan Next.js `<Script>` atau inline `<script>` dengan `window.onload`

## Verification

1. Login sebagai SUPERADMIN → buka `/laporan`
2. Pilih bulan/tahun → klik "Cetak / PDF" untuk Tiket → tab baru terbuka dengan dokumen profesional
3. Klik "Cetak / PDF" untuk Masukan → tab baru terbuka dengan dokumen profesional terpisah
4. Verifikasi di dialog cetak browser: format A4, kop surat BPS terlihat, tabel rapi, tidak ada sidebar/toolbar web
5. Coba login sebagai PIMPINAN → pastikan hanya bisa cetak tiket (tidak bisa cetak masukan)
6. Coba akses langsung `/laporan/cetak/tiket` tanpa login → redirect ke login
7. Run `pnpm type-check` dan `pnpm lint` untuk verifikasi tidak ada error
