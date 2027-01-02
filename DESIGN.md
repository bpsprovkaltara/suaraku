---
name: Suaraku
description: Ruang Kendali Layanan yang resmi, tenang, dan efisien
colors:
  brand-primary: "hsl(214 52% 20%)"
  brand-primary-fg: "hsl(0 0% 100%)"
  brand-accent: "hsl(35 93% 54%)"
  brand-accent-fg: "hsl(218 70% 8%)"
  content-accent: "hsl(28 87% 37%)"
  surface-canvas: "hsl(33 20% 97%)"
  surface-raised: "hsl(0 0% 100%)"
  surface-sunken: "hsl(34 29% 94%)"
  surface-inverse: "hsl(215 60% 13%)"
  content-primary: "hsl(215 60% 13%)"
  content-secondary: "hsl(215 19% 35%)"
  content-tertiary: "hsl(215 20% 65%)"
  content-disabled: "hsl(213 27% 84%)"
  content-inverse: "hsl(0 0% 100%)"
  border-subtle: "hsl(36 30% 89%)"
  border-default: "hsl(214 32% 91%)"
  border-strong: "hsl(213 27% 84%)"
  border-focus: "hsl(214 52% 20%)"
  feedback-success: "hsl(161 94% 30%)"
  feedback-success-bg: "hsl(152 81% 96%)"
  feedback-warning: "hsl(32 95% 44%)"
  feedback-warning-bg: "hsl(40 100% 97%)"
  feedback-danger: "hsl(0 72% 51%)"
  feedback-danger-bg: "hsl(0 86% 97%)"
  feedback-info: "hsl(214 89% 40%)"
  feedback-info-bg: "hsl(214 100% 96%)"
  navy-50: "hsl(210 40% 98%)"
  sidebar-bg: "hsl(218 70% 8%)"
  sidebar-foreground: "hsl(0 0% 100%)"
  sidebar-muted: "hsl(213 27% 64%)"
  sidebar-active: "hsl(35 93% 54%)"
  sidebar-border: "hsl(214 52% 20%)"
typography:
  display:
    fontFamily: "var(--font-fraunces), Georgia, \"Times New Roman\", serif"
    fontSize: "2.5rem"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.008em"
  pagehead:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "23px"
    fontWeight: 500
    letterSpacing: "-0.015em"
  body:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
  badge:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: "1rem"
  label:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.4
  button:
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  mono:
    fontFamily: "var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: "0"
  xs: "0.125rem"
  sm: "0.25rem"
  md: "0.375rem"
  lg: "0.5rem"
  xl: "0.625rem"
  full: "9999px"
spacing:
  space-1: "0.25rem"
  space-2: "0.5rem"
  space-3: "0.75rem"
  space-4: "1rem"
  space-5: "1.25rem"
  space-6: "1.5rem"
  space-8: "2rem"
  space-10: "2.5rem"
  space-12: "3rem"
  space-16: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.brand-primary}"
    textColor: "{colors.navy-50}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "color-mix(in oklab, hsl(214 52% 20%) 90%, transparent)"
    textColor: "{colors.navy-50}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.content-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "36px"
  button-outline-hover:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.content-primary}"
  input:
    backgroundColor: "transparent"
    textColor: "{colors.content-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  badge-pending:
    backgroundColor: "{colors.feedback-warning-bg}"
    textColor: "{colors.feedback-warning}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  panel:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.content-primary}"
    rounded: "{rounded.lg}"
  chip-kategori:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.content-secondary}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: "3px 9px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.sidebar-muted}"
    typography: "{typography.button}"
    rounded: "{rounded.lg}"
    padding: "10px 12px"
  nav-item-active:
    backgroundColor: "hsl(0 0% 100% / 0.1)"
    textColor: "{colors.sidebar-foreground}"
    rounded: "{rounded.lg}"
    padding: "10px 12px"
  ticket-card:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.content-primary}"
    rounded: "{rounded.lg}"
    padding: "15px 18px"
---

# Design System: Suaraku

## Overview

**Creative North Star: "Ruang Kendali Layanan"**

Suaraku adalah ruang kendali layanan internal BPS Provinsi Kalimantan Utara untuk tiket, kritik dan saran anonim, forum aspirasi, basis pengetahuan, dan notifikasi. Pengguna utamanya adalah pegawai, admin bidang, pimpinan, dan super admin yang perlu memindai status serta mengambil tindakan dengan cepat. Permukaan kerjanya administratif: padat tetapi teratur.

Karakter yang mengikat tampilan adalah resmi, tenang, efisien, dan manusiawi. Resmi berarti jelas, dapat dipertanggungjawabkan, dan konsisten dengan identitas BPS. Tenang berarti hierarchy kuat tanpa dekorasi yang bersaing dengan pekerjaan. Efisien berarti informasi padat, tindakan terdekat mudah ditemukan, dan navigasi stabil. Manusiawi berarti bahasa Indonesia langsung dan status sistem mudah dipahami. Shell tetap sama lintas modul dan peran. Komponen serta token memakai salinan registry design system BPS (`src/presentation/components/ui`, `src/styles/bps-tokens.css`); hierarchy dan kebutuhan domain tetap milik Suaraku, bukan tiruan Menara atau Kinara.

Aplikasi mengunci `color-scheme: light`. Mode gelap yang ada di paket design system tidak dipakai. Semua pasangan teks dan surface harus memenuhi WCAG 2.2 AA, termasuk kontras, focus visible, target sentuh, dan reduced motion.

**Key Characteristics:**

- Padat tetapi teratur, dengan shell yang sama di setiap modul.
- Token semantik design system, bukan warna literal di komponen.
- Navy untuk struktur, amber hanya untuk perhatian, feedback untuk status.
- Border dan perbedaan surface lebih dulu daripada bayangan.
- Label Indonesia, kode tiket, dan tindakan tetap terbaca.

## Colors

Palet mengikuti token semantik design system. Nilai di frontmatter adalah saluran HSL yang dipakai aplikasi terang, dibungkus `hsl()` agar menjadi warna CSS. Jangan menimpa saluran ini dengan hex lain.

### Primary

- **Brand navy** (`brand-primary`, hsl(214 52% 20%)): warna utama tombol default, fokus, dan teks bermerek. Teks di atasnya pada tombol memakai `navy-50` (hsl(210 40% 98%)), yaitu `--primary-foreground`. `--brand-primary-fg` sendiri putih (hsl(0 0% 100%)).
- **Sidebar** (`sidebar-bg`, hsl(218 70% 8%)): rel aplikasi. Teks sidebar hsl(0 0% 100%), label nonaktif `sidebar-muted` (hsl(213 27% 64%)), garis `sidebar-border` (hsl(214 52% 20%)). Item aktif memakai lapisan putih 10% dan batang 3px `sidebar-active` (amber yang sama dengan `brand-accent`, hsl(35 93% 54%)).

### Secondary

- **Amber perhatian** (`brand-accent`, hsl(35 93% 54%)): aksen, bukan warna dominan. Teks aksen yang harus kontras memakai `content-accent` (hsl(28 87% 37%)), yaitu amber-700. Foreground aksen adalah `brand-accent-fg` (hsl(218 70% 8%)).

### Tertiary

- **Feedback berpasangan:** success hsl(161 94% 30%) dengan latar hsl(152 81% 96%); warning hsl(32 95% 44%) dengan latar hsl(40 100% 97%); danger hsl(0 72% 51%) dengan latar hsl(0 86% 97%); info hsl(214 89% 40%) dengan latar hsl(214 100% 96%). Status selalu memakai warna dan latar pasangannya, tidak warna semata.

### Neutral

- **Canvas** (`surface-canvas`, hsl(33 20% 97%)): latar halaman.
- **Raised** (`surface-raised`, hsl(0 0% 100%)): panel, kartu, dan permukaan terangkat.
- **Sunken** (`surface-sunken`, hsl(34 29% 94%)): area inset, chip, dan hover sekunder.
- **Teks** (`content-primary`, hsl(215 60% 13%)); sekunder hsl(215 19% 35%); tersier hsl(215 20% 65%); disabled hsl(213 27% 84%); teks pada permukaan gelap hsl(0 0% 100%).
- **Garis:** subtle hsl(36 30% 89%), default hsl(214 32% 91%), strong hsl(213 27% 84%), focus hsl(214 52% 20%).

**The Token Semantik Rule.** Komponen memakai token semantik, bukan warna literal. Pasangan feedback tidak dipisah dari latarnya.

**The Amber Terbatas Rule.** Amber menandai perhatian atau aksen. Kelangkaannya yang membuatnya berarti; jangan menjadi warna dominan layar.

## Typography

**Display Font:** Fraunces, lewat `var(--font-fraunces)`, dengan Georgia dan Times New Roman. Hanya untuk display editorial yang benar-benar perlu. Paket memuat weight 400, 500, dan 600.
**Body Font:** Geist Sans, lewat `var(--font-geist-sans)`, dengan system-ui, -apple-system, dan sans-serif. Ini typeface antarmuka; binding di `globals.css` menimpa IBM Plex milik paket.
**Label/Mono Font:** Geist Mono, lewat `var(--font-geist-mono)`, dengan ui-monospace, SFMono-Regular, dan monospace. Untuk kode tiket, angka tabular, dan identifier.
**Landing Font:** Albert Sans, hanya di halaman depan `/` untuk tamu (`src/presentation/components/landing/`) serta halaman masuk `/login` dan `/auth/sso/complete`, yang memakai logo, air malam, dan judul halaman depan. Warnanya di `src/styles/landing.css` dan tidak dipakai di layar aplikasi.

**Character:** Sans untuk kerja yang dipindai. Mono untuk kode. Fraunces tidak masuk sidebar, topbar, card, tabel, atau dialog.

### Hierarchy

- **Display** (500, 2.5rem, line-height 1.15, letter-spacing -0.015em): langkah display-lg design system. Bukan judul halaman aplikasi.
- **Headline** (600, 2rem, line-height 1.2, letter-spacing -0.01em): h1 semantik design system.
- **Title** (600, 1.5rem, line-height 1.3, letter-spacing -0.008em): h2. Batas atas heading panel yang disebut 18–24px. h4 design system 1.125rem, weight 600, line-height 1.4, letter-spacing 0, adalah batas bawah rentang itu.
- **Judul halaman** (500, 23px, letter-spacing -0.015em): `.t-pagehead h1` di chrome aplikasi. Subjudulnya 13.5px, warna `content-secondary`. Ini pengecualian letter-spacing di judul halaman, bukan izin display type di shell.
- **Body** (400, 1rem, line-height 1.55) dan **body kecil** (400, 0.875rem, line-height 1.5): teks kerja. Hierarchy kerja memakai 14–16px.
- **Caption** (500, 0.75rem, line-height 1.4): caption 12px. Badge status memakai ukuran yang sama dengan weight 600 dan line-height 1rem.
- **Label** (600, 0.8125rem, line-height 1.4): label form design system.
- **Button** (500, 0.875rem, line-height 1.5): label tombol default.
- **Mono** (400, 0.875rem, line-height 1.5): kode dan identifier. Kode tiket di kartu memakai 11px.

Weight yang dipakai UI: 400, 500, 600, dan 700. Huruf kecil 11px weight 700 dengan letter-spacing 0.07em dan uppercase hanya untuk eyebrow chrome, bukan untuk body.

**The Bukan Display Rule.** Jangan memakai display typography di sidebar, topbar, card, tabel, atau dialog.

## Layout

Geometri utama adalah AppShell design system apa adanya. Sidebar melebar 17.5rem (280px) dan menyempit 4rem (64px). Topbar dan header sidebar sama tinggi, 4rem (64px), supaya membentuk satu garis. Suaraku memakai `desktopBreakpoint` md, yaitu 48rem; di bawah itu navigasi menjadi drawer. Lebar konten maksimum 1180px. Padding konten 16px, lalu 24px dari 640px, lalu 32px dari 1024px.

Skala jarak berbasis 4px: 4, 8, 12, 16, 20, 24, 32, 40, 48, dan 64px, sesuai `--space-1` sampai `--space-16` tanpa langkah 7, 9, dan 11. Irama yang paling sering di shell adalah 16, 24, dan 32px.

Wordmark desktop muat dalam tinggi 40px (aset 83×40). Mark collapsed 34px. Breadcrumb adalah hierarchy ringkas tanpa indent list: ancestor secondary dan boleh menyusut; item kini foreground, semibold, dan diprioritaskan. Saat ruang sempit, konten aktif yang dipertahankan; ancestor boleh terpotong. Tabel membandingkan data dengan scroll horizontal lokal, bukan halaman yang melebar.

Breakpoint yang dipakai layout: 640px, 768px, 1024px, dan 1280px. Itu juga lebar container design system sm sampai xl.

## Elevation & Depth

Kedalaman terutama dari border semantik dan perbedaan canvas, raised, serta sunken. Bayangan bukan pola section halaman. Kontrol ringan memakai `--elevation-1`. Menu memakai `--elevation-2`. Popover dan dialog memakai `--elevation-3`. Panel aplikasi (`.t-panel`) dan kartu tiket memakai `--shadow-sm` atau `--shadow-xs`, yang pada tema terang mengarah ke elevasi yang sama.

- **Elevation 0** (`none`): permukaan diam yang hanya dipisah border.
- **Elevation 1** (`0 1px 2px 0 rgba(8, 28, 52, 0.06)`): kontrol ringan. Alias `--shadow-xs`.
- **Elevation 2** (`0 2px 4px 0 rgba(8, 28, 52, 0.06), 0 1px 2px 0 rgba(8, 28, 52, 0.04)`): menu, dan bayangan tombol utama saat diam.
- **Elevation 3** (`0 8px 16px -2px rgba(8, 28, 52, 0.08), 0 2px 4px 0 rgba(8, 28, 52, 0.04)`): popover, dialog, dan hover tombol utama. Alias `--shadow-md`.
- **Shadow sm** (`0 1px 3px 0 rgba(8, 28, 52, 0.06), 0 1px 2px -1px rgba(8, 28, 52, 0.04)`): panel dan toolbar filter.

`--elevation-4` dan `--elevation-5` ada di paket untuk lapisan yang lebih tinggi; halaman kerja tidak memakainya sebagai section. Aplikasi menaikkan `--z-dropdown` menjadi 450 agar popover berada di atas modal (400). Skala z design system yang lain tetap: raised 10, dropdown bawaan 100, popover 150, sticky 200, overlay 300, modal 400, toast 500.

Motion: 50ms instant, 120ms fast, 200ms base, 320ms slow, 480ms slower. Easing keluar `cubic-bezier(0.16, 1, 0.3, 1)`, in-out `cubic-bezier(0.65, 0, 0.35, 1)`, spring `cubic-bezier(0.34, 1.56, 0.64, 1)`. Tombol memakai 120ms ease-out. Lebar sidebar pada komponen bertransisi 300ms ease-in-out, sementara token `--transition-sidebar` adalah 320ms. `prefers-reduced-motion: reduce` pada tokens design system memendekkan animasi dan transisi menjadi 0.01ms. Chrome juga mematikan shimmer skeleton.

Aplikasi mengikuti motion standard BPS Kaltara (T1 sampai T7), dengan animasi masuk/keluar dari `tw-animate-css` yang diimpor token design system:

- **Halaman (T6):** `src/app/(app)/template.tsx` membungkus konten dengan `animate-page-in` (fade + naik 8px, 200ms). Sidebar, topbar, dan breadcrumb di layout tidak ikut beranimasi; tidak ada animasi keluar. Bar tipis `t-navprogress` di tepi atas berjalan sejak tautan internal diklik sampai rute baru tampil.
- **Panel yang berganti (T6):** isi tab dan langkah wizard memakai `SwitchReveal`, yang menganimasikan isi baru hanya setelah pengguna berpindah, tidak pada render pertama.
- **Kelas siap pakai:** `src/presentation/lib/motion-classes.ts` (`REVEAL`, `FADE_IN`, `ALERT_IN`, `DISCLOSE_IN`, `EXPAND_IN`, `POP_IN`). Skeleton ke konten memakai `FADE_IN`; pesan galat memakai `ALERT_IN`; item baru di timeline dan diskusi memakai `REVEAL` lewat `useNewKeys`.
- **Kelas `t-*` (T1):** transisi menyebut properti eksplisit lewat `--t-transition-ui` (120ms ease-out), bukan `all`. Kartu dan chip mengecil sedikit saat ditekan, dan bar data tumbuh dari kiri saat tampil; keduanya hanya bila `prefers-reduced-motion: no-preference`.
- **Motion (JS):** varian di `src/presentation/lib/motion.ts` memakai durasi dan easing yang sama. Stagger daftar 40ms per item dan berhenti di item keenam. `MotionConfig reducedMotion="user"` di `providers.tsx` menghormati preferensi pengguna.
- **Daftar di `/m`:** laporan di beranda dan notifikasi masuk bergiliran dengan CSS, `STAGGER_IN` + `staggerDelay(index)` (40ms per butir, berhenti di butir keenam), supaya runtime Motion tidak ikut dimuat di aplikasi ponsel.
- **Halaman masuk/daftar:** selain kartu form (`t-card-in`), panel merek tampil bergiliran (logo, judul, kalimat, angka, kaki) lewat `t-brand-in`, 480ms, hanya bila `prefers-reduced-motion: no-preference`.
- **Halaman depan (`/`):** memakai Motion lewat `src/presentation/components/landing/motion.tsx` (`LazyMotion` strict, fitur `domAnimation` diunduh terpisah), dengan kurva sendiri `[0.2, 0.8, 0.2, 1]` dan durasi lebih panjang (0,9 detik) karena halaman ini bercerita, bukan UI kerja. Layar pertama (logo, judul kata demi kata, kalimat, isian) memakai CSS `.enter` di `landing.css`, bukan Motion, supaya terlihat sejak HTML awal tanpa menunggu skrip; airnya berpindah ke bab berikutnya begitu judul bab itu muncul dari bawah layar (`useStep(72)`), dibuka dengan satu lingkaran dari titik suaranya, sementara baris bab lama memudar satu per satu di tepi atas layar (`.melt`, `opacity` saja, mengikuti guliran lewat `animation-timeline: view()`; jangan memakai `mask`, karena gulirannya tersendat di komputer tanpa kartu grafis; tanpa dukungan peramban atau dengan reduced motion teksnya bergulir biasa); tulisan yang terapung di air hanya tampil selama satu bab memenuhi layar supaya tidak menimpa teks yang lewat; tiap bab (judul, kalimat, contoh) naik bergiliran sekali saat mulai terlihat; balasan bidang dan judul bab tanpa nama berganti dengan `Swap` (lama memudar ke atas, baru naik masuk); panduan yang cocok muncul lagi dengan naik pendek; penutup naik saat terlihat. Pergeseran ditulis sebagai `transform` utuh (bukan `y`) agar berjalan di compositor lewat Web Animations, bukan dihitung JavaScript tiap frame; karena itu `useGerak()` membuat pergeserannya instan sendiri bila pengunjung meminta gerak dikurangi, sehingga teks hanya memudar.
- **Air di halaman masuk (`/login`):** air 3D-nya memenuhi halaman di belakang formulir dan memudar bertahap ke arahnya (`.login-fade` di `landing.css`), tanpa panel terpisah supaya tidak ada garis di samping formulir. Riaknya tidak seragam: tinggi, jarak, dan bentuk tiap lingkaran berbeda, di atas alun pelan yang gelombang panjangnya berjalan lebih cepat daripada yang pendek (`surface()` di `water.tsx`, dipakai juga halaman depan).
- **Halaman masuk (`/login`) tanpa kartu grafis:** adegan air 3D diputar sebagai rekaman berulang (`login-loop.tsx`, `public/landing/air-masuk.mp4` dan `.webm`), 8,4 detik atau dua periode riaknya, dengan satu detik terakhir melebur ke awal supaya sambungannya tidak terlihat. Rekam ulang bila `POOL` di `login-water.tsx` atau shader air berubah. Dengan reduced motion yang tampil gambar diamnya.
- **Batas:** animasikan hanya opacity dan transform; tanpa pantulan pada UI fungsional; keluar lebih singkat daripada masuk.

**The Datar dulu Rule.** Utamakan border semantik dan perbedaan surface. Jangan memberi bayangan pada section halaman. Bayangan hanya untuk kontrol, menu, popover, dialog, dan panel yang memang terangkat.

## Shapes

Sudut ditahan agar terasa institusional. Radius dasar kontrol, tombol, dan input adalah 6px (`--radius-md`, 0.375rem). Panel, dialog, dan kartu domain memakai 8px (`--radius-lg`, 0.5rem). Token `--radius-xl` adalah 10px (0.625rem) untuk sheet dan popover; Card design system memakai utilitas `rounded-xl`, jadi sudutnya mengikuti token itu, bukan 8px. Badge status dan chip status memakai pill (`9999px`). Chip kategori memakai 4px (`--radius-sm`). Avatar lingkaran. Jangan menambah pill dekoratif di luar status.

**The Radius Tertahan Rule.** Radius dasar 6px. Card dan panel domain maksimum 8px, kecuali komponen design system sudah menentukan lain.

## Components

### Buttons

- **Shape:** sudut 6px (`rounded.md`), tinggi default 36px, padding horizontal 16px. Ukuran lain di design system: xs 24px, sm 32px, lg 44px dengan radius 8px.
- **Primary:** latar `brand-primary`, teks `navy-50`, weight 500, bayangan elevation 2.
- **Hover / Focus:** hover mencampur 90% primary dengan transparan, bayangan naik ke elevation 3, dan bergeser 1px ke atas. Active kembali rata dengan elevation 1. Focus visible: cincin 2px warna `border-focus` dengan offset 2px. Disabled opacity 0.5 dan kursor not-allowed.
- **Outline:** garis `border-default`, latar transparan, teks primary. Hover: latar sunken dan garis strong.
- **Lainnya yang ada:** secondary (latar sunken), ghost, link, tertiary, success, destructive, dan danger-outline. Ghost tidak punya latar sampai hover.

### Chips

- **Kategori** (`.t-cat`): latar sunken, teks secondary, garis subtle, radius 4px, padding 3px 9px, 12px weight 500.
- **Status:** badge design system pill. Pending memakai latar dan teks warning. Success, danger, dan info memakai pasangan feedback yang sama. Jangan mengandalkan warna tanpa teks.

### Cards / Containers

- **Panel domain** (`.t-panel`): latar raised, garis subtle 1px, radius 8px, bayangan sm. Kepala panel padding 15px 18px, judul 14px weight 700.
- **Card design system:** garis default, radius token xl (10px), bayangan sm, padding isi 24px. Varian surface memakai radius lebih besar dari skala Tailwind `rounded-2xl` dan bayangan elevation 1. Pakai card hanya untuk item, modal, atau alat yang berdiri sendiri. Jangan menumpuk card.
- **Kartu tiket** (`.t-tkcard`): padding 15px 18px, radius 8px, bayangan xs. Hover: garis strong dan bayangan sm, 150ms. Kode tiket mono 11px, warna tertiary. Judul 14.5px weight 600.

### Inputs / Fields

- **Style:** tinggi 36px, radius 6px, garis `border-subtle`, latar transparan, padding 4px 12px, teks body 14px, bayangan xs. Placeholder memakai `content-tertiary`.
- **Focus:** cincin 2px `border-focus`, offset 2px.
- **Error / Disabled:** `aria-invalid` mengganti garis ke danger. Disabled opacity 0.5 dan kursor not-allowed. Label tetap terlihat; placeholder bukan label.

### Navigation

Sidebar gelap selebar 280px atau 64px, tinggi header 64px. Item: radius 8px, padding 10px 12px, 14px weight 500, jarak ikon 12px. Diam: teks `sidebar-muted`. Hover: putih 6% dan teks sidebar. Aktif: putih 10%, teks putih, batang kiri 3px `sidebar-active`. Collapsed menyembunyikan label dan menampilkan tooltip. Di bawah 768px sidebar menjadi drawer. Transisi lebar 300ms.

Breadcrumb: daftar tanpa margin dan indent, 12px, gap 4px (6px dari sm). Ancestor medium, secondary, menyusut lebih dulu (maks 120px, 200px dari md). Item kini semibold, foreground, maks 160px (280px dari md), tidak disembunyikan.

## Do's and Don'ts

### Do:

- **Do** pertahankan density kerja, hierarchy yang bisa dipindai, focus visible, target sentuh, label Indonesia, dan scroll lokal pada tabel.
- **Do** tampilkan empty, loading, error, dan disabled secara lengkap.
- **Do** jadikan status, pemilik, tenggat, dan tindakan berikutnya mudah dipindai.
- **Do** pakai token semantik dan pasangan feedback. Penuhi WCAG 2.2 AA.
- **Do** utamakan konten aktif saat ruang sempit; ancestor boleh terpotong, item kini tidak.

### Don't:

- **Don't** membuat hero pemasaran, nested card, pill dekoratif, gradient, atau orb.
- **Don't** membuat logo melebihi header. Wordmark desktop tetap dalam tinggi 40px.
- **Don't** menyembunyikan breadcrumb item kini, mengandalkan placeholder sebagai label, atau memakai teks tertiary untuk informasi yang harus terbaca.
- **Don't** membungkus setiap informasi dengan card, atau mengorbankan label, kode tiket, dan tindakan demi whitespace.
- **Don't** membuat antarmuka monokrom navy. Amber, hijau, merah, dan netral dipakai secara semantik.
- **Don't** meniru Menara atau Kinara. Keselarasan ada pada design system dan shell, bukan pada hierarchy domain mereka.
