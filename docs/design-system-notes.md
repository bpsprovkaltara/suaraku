# Design System Notes — `@bpsprovkaltara/design-system@4.2.0+`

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
| App shell / `t-*` chrome / ticket atoms | Tetap lokal sampai DS AppShell + status presets diadopsi |

## Cara import

Package adalah ESM (`"type": "module"`) dengan barrel export di root + subpath per komponen.

```tsx
// 1. Barrel import (paling umum) — semua komponen UI diekspor dari root:
import { Button, Input, Badge, Alert, KpiCard, cn } from "@bpsprovkaltara/design-system";

// 2. Subpath import per komponen (file kebab-case, sesuai nama di components/ui):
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
- `AppTopbar`, `PageHeader`

### Data display
- `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableHead`, `TableRow`, `TableCell`, `TableCaption`
- `DataTable`, `FilterBar`, `BulkActionBar`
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

## Catatan porting untuk mockup ticketing

Mockup (`data.jsx` / `shell.jsx`) memakai status & priority kustom (baru/diproses/tertunda/selesai/ditutup;
rendah/sedang/tinggi/kritis) dengan warna HSL spesifik. `StatusBadge` DS punya variant terbatas
(approved/pending/draft/dst.) yang TIDAK 1:1 dengan lifecycle tiket — jadi atom `TStatus`/`TPriority`
sebaiknya di-port sendiri di `src/presentation/components` memakai `Badge`/`cn` + token warna kustom
(lihat `ticketing.css`), bukan langsung `StatusBadge`. Komponen `Button`, `Input`, `Alert`, `KpiCard`,
`Card`, `Table`, `Tabs`, `Dialog`, `Select`, `Avatar` bisa dipakai langsung.
