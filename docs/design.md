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


---

# Catatan pemakaian design system (eksklampiran design-system-notes.md)


Catatan hasil inspeksi package terinstal di `node_modules/@bpsprovkaltara/design-system`.
Dipakai sebagai referensi saat porting `ui_kits/ticketing/*` ke React/Tailwind.

## Status migrasi (2026-07)

| Area | Status |
|------|--------|
| Providers (`Toaster`, `TooltipProvider`) | Done |
| Atoms (`Button`, `Input`, `Select`, `Label`, `KpiCard`) | Done |
| Overlay (`Modal` → DS `Dialog`, `Drawer` → DS `Sheet`) | Done (wrapper API lama dipertahankan) |
| `ComingSoon` → `PageHeader` + `EmptyState` | Done |
| `Skeleton` primitive → DS `Skeleton` | Done |
| Empty states inbox / tiket saya → `EmptyState` | Done (sebagian) |
| Form (`Textarea`, `Checkbox` di KB bahan) | Partial |
| App shell, sidebar, topbar | Done (`AppShell`, grouped navigation, mobile sheet) |
| Breadcrumb | Done (DS primitives; ticket detail dan fallback `/buat` dipertahankan) |
| Pagination | Done (`TablePagination`, delapan call site) |
| Status/prioritas/role | Done (`StatusBadge tone`; mapping enum tetap di aplikasi) |
| Ticket-domain UI (`TCat`, `Stars`, avatar tiket) | Tetap lokal |

## Cara import

Package adalah ESM (`"type": "module"`) dengan barrel export di root + subpath per komponen.

```tsx
// 1. Barrel import (paling umum) — semua komponen UI diekspor dari root:
import { Button, Input, Badge, Alert, KpiCard, cn } from "@bpsprovkaltara/design-system";

// 2. Subpath canonical per komponen (file kebab-case):
import { Button } from "@bpsprovkaltara/design-system/button";
import { KpiCard } from "@bpsprovkaltara/design-system/kpi-card";

// 3. Pattern / hook subpaths:
import { EmptyState } from "@bpsprovkaltara/design-system/patterns/empty-state";
import { useToast } from "@bpsprovkaltara/design-system/hooks/use-toast";
```

> Catatan: subpath komponen UI memetakan ke `dist/components/ui/<name>.js` (lihat
> `exports["./*"]` di package.json). Untuk kesederhanaan, gunakan **barrel import** dari
> root kecuali ada alasan tree-shaking khusus.

## CSS / token

Di `src/app/globals.css` (pola menara — sudah diterapkan di repo ini):

```css
@import "tailwindcss";
@import "@bpsprovkaltara/design-system/tokens.css";
@source "../../node_modules/@bpsprovkaltara/design-system/dist";
```

- `tokens.css` → `@theme` + design tokens + `@utility` DS (TANPA preflight, jadi tidak ada double reset).
- `@source` membuat Tailwind men-scan bundle DS sehingga utility class komponen ikut ter-generate.
- Subpath CSS lain yang tersedia: `@bpsprovkaltara/design-system/styles.css` (compiled, ~118KB — TIDAK dipakai; kita pakai tokens + @source), `.../fonts.css` (DS v4 tidak lagi bundle Google Fonts; kita self-host Geist via next/font).
- Ada juga `@bpsprovkaltara/design-system/tailwind-preset` bila ingin pakai sebagai preset Tailwind.

## Daftar ekspor (root barrel — `dist/index.d.ts`)

### Primitives / form
- `cn` (util className merge — clsx + tailwind-merge)
- `Button` (+ `buttonVariants`, type `ButtonProps`)
- `Input`, `Textarea`, `Label`, `Checkbox`, `Switch`, `Slider`
- `RadioGroup`, `RadioGroupItem`
- `Select` (+ `SelectGroup/Value/Trigger/Content/Label/Item/Separator/ScrollUpButton/ScrollDownButton`)
- `Combobox`, `Calendar`, `DatePicker`
- `Toggle` (+ `toggleVariants`), `ToggleGroup`, `ToggleGroupItem`
- `FileUpload`
- `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage`, `useFormField` (integrasi react-hook-form)

### Feedback / status
- `Alert`, `AlertTitle`, `AlertDescription` (variants: default | info | success | warning | danger; prop `showIcon`)
- `Badge` (+ `badgeVariants`; variants: default | secondary | destructive | outline | ghost | link)
- `StatusBadge` (variants: default | secondary | destructive | outline | draft | pending | revised | approved)
- `Skeleton`, `Spinner`, `Progress`
- `Toast` (+ `ToastAction/Close/Description/Provider/Title/Viewport`), `Toaster`, `useToast`
- `Tooltip`, `TooltipContent`, `TooltipProvider`, `TooltipTrigger`
- `ValidationSummary`, `DataStatePanel`, `EmptyState` (pattern)

### Layout / overlay
- `Card`, `CardHeader`, `CardFooter`, `CardTitle`, `CardDescription`, `CardContent`
- `Dialog` (+ `DialogPortal/Overlay/Trigger/Close/Content/Header/Footer/Title/Description`)
- `Drawer`, `Sheet` (full slot set masing-masing)
- `Popover`, `PopoverTrigger`, `PopoverContent`
- `DropdownMenu` (+ full slot set: Trigger/Content/Item/CheckboxItem/RadioItem/Label/Separator/Shortcut/Group/Portal/Sub/SubContent/SubTrigger/RadioGroup)
- `ScrollArea`, `ScrollBar`, `Separator`, `Accordion` (+ Item/Trigger/Content), `Tabs` (+ List/Trigger/Content)
- `ConfirmActionDialog`

### Navigation
- `NavigationMenu` (+ List/Item/Content/Trigger/Link/Indicator/Viewport, `navigationMenuTriggerStyle`)
- `Breadcrumb` (+ List/Item/Link/Page/Separator/Ellipsis)
- `Pagination` (+ Content/Ellipsis/Item/Link/Next/Previous)
- `AppShell`, `AppSidebar`, `AppTopbar`, `PageHeader`

### Data display
- `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableHead`, `TableRow`, `TableCell`, `TableCaption`
- `DataTable`, `TablePagination`, `FilterBar`, `BulkActionBar`
- `Avatar`, `AvatarImage`, `AvatarFallback`, `AvatarGroup`
- `DescriptionList`, `DescriptionListItem`, `DescriptionTerm`, `DescriptionDetails`
- `Carousel` (+ Content/Item/Previous/Next, type `CarouselApi`)
- `Command` (+ Dialog/Input/List/Empty/Group/Item/Shortcut/Separator)

### Dashboard / domain widgets
- `KpiCard` — props: `{ title: string; value: string; helper?: string; icon?: ReactNode }`
- `PerformanceCard` (+ type `PerformanceCardProps`)
- `ProgressAudit`, `ReviewTimeline`, `FormSection`

## Signature komponen kunci (dipakai mockup ticketing)

```ts
// Button
type ButtonProps = VariantProps<typeof buttonVariants> & React.ComponentProps<'button'> & {
  asChild?: boolean; loading?: boolean; iconLeft?: React.ReactNode; iconRight?: React.ReactNode;
};
// variant: default | secondary | tertiary | outline | ghost | link | success | destructive | danger-outline
// size:    default | xs | sm | lg | icon | icon-sm

// Badge — <span>, variant: default | secondary | destructive | outline | ghost | link
// StatusBadge — <div>, variant: default | secondary | destructive | outline | draft | pending | revised | approved
// Alert — variant: default | info | success | warning | danger; prop showIcon?: boolean
// Input / Textarea / Label — passthrough props elemen native
// KpiCard — { title, value, helper?, icon? }
```

## Batas domain aplikasi

DS 4.5.1 menyediakan `StatusBadge tone` untuk warna HSL tanpa mengambil alih mapping domain.
Suaraku tetap memetakan enum status, prioritas, dan role ke label/tone lokal. Komponen khusus
tiket yang tetap lokal adalah `TCat`, `Stars`, avatar/assignee tiket, baris dan chip pemilih
prioritas, chart, serta detail hero. Impor package root dipakai untuk komposisi umum; subpath
canonical tetap tersedia untuk kebutuhan bundle yang spesifik.

---

# Konteks produk & prinsip desain

> Eksklampiran `PRODUCT.md` (2026-09-15).


Suaraku adalah ruang kendali layanan internal BPS Provinsi Kalimantan Utara
untuk tiket, kritik dan saran anonim, forum aspirasi, basis pengetahuan, dan
notifikasi. Pengguna utamanya adalah pegawai, admin bidang, pimpinan, dan super
admin yang perlu memindai status serta mengambil tindakan dengan cepat.

## Karakter Produk

- Resmi: jelas, dapat dipertanggungjawabkan, dan konsisten dengan identitas BPS.
- Tenang: hierarchy kuat tanpa dekorasi yang bersaing dengan pekerjaan.
- Efisien: informasi padat, tindakan terdekat mudah ditemukan, navigasi stabil.
- Manusiawi: bahasa Indonesia langsung dan status sistem mudah dipahami.

## Prinsip Pengalaman

1. Jadikan status, pemilik, tenggat, dan tindakan berikutnya mudah dipindai.
2. Pertahankan shell yang konsisten lintas modul dan peran.
3. Gunakan komponen serta token `@bpsprovkaltara/design-system` 4.6.x.
4. Prioritaskan konten aktif saat ruang sempit; context ancestor boleh terpotong.
5. Penuhi WCAG 2.2 AA, termasuk kontras, focus visible, target sentuh, dan
   dukungan reduced motion.

## Anti-Referensi

- Bukan landing page pemasaran dengan hero besar atau dekorasi atmosferik.
- Bukan dashboard yang setiap informasi dibungkus card.
- Bukan antarmuka monokrom navy; amber, hijau, merah, dan neutral dipakai secara
  semantik.
- Bukan UI yang mengorbankan label, kode tiket, atau tindakan demi whitespace.
- Bukan tiruan Menara atau Kinara; keselarasan ada pada DS dan pola shell,
  sedangkan hierarchy serta kebutuhan domain tetap milik Suaraku.

