---
score: 27
maxScore: 40
p0: 0
p1: 2
p2: 1
timestamp: 2026-07-29T06-13-02Z
slug: src-presentation-components-app-shell-tsx
---
# Critique: App Shell Suaraku

## Ringkasan

Baseline shell DS 4.6 mempertahankan struktur responsif yang benar, tetapi detail
brand dan hierarchy breadcrumb menyimpang dari tampilan Suaraku sebelumnya.

## Temuan

- P1: Wordmark desktop dirender sekitar 180x87 karena reset `img { height: auto }`,
  melampaui header 64 px dan terpotong pada sumbu vertikal.
- P1: Ancestor breadcrumb memakai `text-content-tertiary` dengan rasio kontras
  sekitar 2.26:1 pada topbar, tidak memenuhi WCAG 2.2 AA.
- P2: List breadcrumb mewarisi `padding-inline-start: 1.5em`; pada detail mobile
  semua label ikut menyusut sehingga kode tiket aktif kehilangan prioritas.

## Skor Baseline

27/40. Tidak ada temuan P0. Pertahankan mekanika AppShell DS 4.6 dan pulihkan
proporsi brand serta hierarchy informasi melalui override konsumen yang sempit.
