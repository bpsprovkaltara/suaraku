---
name: Suaraku
description: Ruang Kendali Layanan yang resmi, tenang, dan efisien
primaryColor: "#18314D"
accentColor: "#F59E0B"
backgroundColor: "#FAF8F5"
surfaceColor: "#FFFFFF"
textColor: "#0D2135"
fontFamily: Geist
---

## Overview

North star Suaraku adalah **Ruang Kendali Layanan**: permukaan kerja administratif
yang padat tetapi teratur. Gunakan AppShell DS 4.6 apa adanya untuk geometri utama:
sidebar 280/64 px, topbar 64 px, dan drawer pada layar kecil. Konten menggunakan
lebar maksimum 1180 px dengan padding responsif 16/24/32 px. Brand hadir jelas
melalui wordmark yang proporsional, bukan melalui elemen dekoratif besar.

## Colors

Gunakan semantic token DS, bukan warna literal di komponen. Canvas
`--surface-canvas: 33 20% 97%` (#FAF8F5), raised surface putih, primary content
`--content-primary: 215 60% 13%` (#0D2135), secondary content
`--content-secondary: 215 19% 35%`, dan primary brand
`--brand-primary: 214 52% 20%` (#18314D). Amber `--brand-accent: 35 93% 54%`
menandai perhatian atau aksen, bukan menjadi warna dominan. Success, warning,
danger, dan info selalu memakai token feedback beserta background pasangannya.
Semua pasangan teks dan surface harus memenuhi WCAG 2.2 AA.

## Typography

Geist Sans adalah typeface antarmuka; Geist Mono untuk kode tiket, angka tabular,
dan identifier; Fraunces hanya untuk display editorial yang benar-benar perlu.
Hierarchy kerja memakai body 14-16 px, caption 12 px, heading panel 18-24 px, dan
weight 400/500/600/700. Letter spacing tetap 0 pada UI aplikasi. Jangan memakai
display typography di sidebar, topbar, card, tabel, atau dialog.

## Elevation

Utamakan border semantic dan perbedaan surface. Radius dasar 6 px, card maksimum
8 px kecuali komponen DS menentukan lain. Gunakan `--elevation-1` untuk control
ringan, `--elevation-2` untuk menu, dan `--elevation-3` untuk popover/dialog;
hindari shadow pada section halaman. Motion memakai 120/200/320 ms dengan easing
DS, menghormati `prefers-reduced-motion`.

## Components

AppShell mempertahankan sidebar, collapse control, topbar, drawer, tooltip, dan
focus behavior DS 4.6. Wordmark desktop harus muat dalam tinggi 40 px; favicon
collapsed 34 px. Breadcrumb berupa hierarchy ringkas tanpa indent list: ancestor
secondary dan dapat menyusut, current item foreground semibold dan diprioritaskan.
Gunakan table untuk perbandingan, badge untuk status, tabs untuk view, serta icon
Lucide pada command yang sudah punya simbol umum. Card hanya membingkai item,
modal, atau tool yang memang berdiri sendiri.

## Do's and Don'ts

Do: pertahankan density kerja, hierarchy scan, focus visible, target sentuh, label
Indonesia, dan scroll lokal pada tabel. Do: tampilkan empty, loading, error, dan
disabled state secara lengkap. Don't: membuat hero, nested card, pill dekoratif,
gradient/orb, atau logo yang melebihi header. Don't: menyembunyikan current
breadcrumb, mengandalkan placeholder sebagai label, atau memakai tertiary text
untuk informasi yang harus terbaca.

