# Kontrak Arsitektur

Dokumen ini adalah kontrak, bukan penjelasan. Isinya sama di seluruh repo
Next.js workspace ini; yang berbeda hanya daftar pengecualiannya.

Pasangannya: **dokumen ini untuk manusia, `eslint.config.mjs` untuk mesin.**
Kalau keduanya berbeda, konfigurasi ESLint yang benar — dokumen yang harus
diperbaiki. Aturan yang hanya tertulis di sini dan tidak ditegakkan lint akan
dilanggar, dan itulah sebabnya kontrak ini lahir.

## Bentuk folder

```
src/
  core/                  aturan domain murni. Tak boleh tahu Next, Prisma, React.
    entities/            tipe domain
    use-cases/<fitur>/   orkestrasi domain yang butuh repository
    services/<fitur>/    fungsi murni tanpa I/O: policy, validasi, kalkulasi
    repositories/<fitur>/  antarmuka saja, tanpa implementasi
    ports/               antarmuka ke dunia luar (notifier, hasher, direktori)
    errors/
  application/           orkestrasi
    composition/<fitur>.ts  satu-satunya tempat infrastruktur dirakit
    policies/ services/
  infrastructure/        pelaksana: database, auth, storage, notifikasi, API luar
  interface-adapters/
    http/                api-response, unwrap, map-error-to-http, with-error-mapping
  presentation/
    components/          komponen dipakai >=2 route
    components/ui/       komponen design system (dikecualikan max-lines)
    hooks/ providers/ styles/ lib/
  shared/                config, constants, lib, utils, validations (skema Zod)
  shared-kernel/         result.ts, error-code.ts — nol dependensi pustaka
  app/                   page, layout, route, loading, error + komponen 1-pemakai
```

**Kelompokkan per fitur begitu daftar file di satu folder tak lagi bisa dipindai
sekali lihat.** Sampai saat itu, datar dengan nama yang jelas lebih mudah dibaca
daripada subfolder berisi satu file. Aturan ini lahir dari lapisan yang
benar-benar besar — `core/use-cases/` di repo lain menampung 181 file tanpa
petunjuk fitur — bukan dari kerapian.

`core/services/` vs `core/use-cases/`: kalau fungsinya murni — tanpa repository,
tanpa I/O — ia **service**, dan UI boleh mengimpornya supaya klien menegakkan
aturan yang sama dengan server. Begitu ia butuh repository, ia **use case**, dan
hanya boleh dirakit di `application/composition/`.

## Arah dependensi

```
app/ ─────────► application/composition ─────────► core/
presentation/ ─┘                    │
                                    └──► infrastructure/ ──► core/
```

- `core/` tidak mengimpor apa pun kecuali `shared-kernel/` dan `shared/utils`.
- `app/` dan `presentation/` mencapai domain **hanya** lewat
  `application/composition/`. Impor tipe (DTO, view) boleh menyeberang.
- `infrastructure/` mengimplementasikan antarmuka milik `core/`, tak pernah
  sebaliknya. Baris Prisma tidak keluar dari lapisan ini.

## Entry point — tiga peran

Mengikuti dokumen Next.js (`backend-for-frontend`, `fetching-data`):

| Kebutuhan | Bentuk |
|---|---|
| Baca untuk halaman | Server Component memanggil use case langsung lewat composition. **Bukan** `fetch` ke route handler sendiri: saat build tak ada server yang mendengarkan, dan saat runtime itu satu perjalanan HTTP sia-sia. |
| Mutasi dari klien | Server Action tipis lewat composition, lalu `revalidatePath`. Haram menyentuh Prisma. |
| Konsumen di luar aplikasi | Route handler — klien antar-repo, webhook, cron. |
| Streaming ke komponen klien | Server Component melempar Promise + `<Suspense>`, klien membukanya dengan `use()`. |
| Kebutuhan klien sejati | React Query — polling, optimistic update, infinite scroll, autocomplete yang bergantung input. **Bukan** data awal halaman. |

## Pagar yang ditegakkan

`eslint.config.mjs`, semuanya level `error`:

| Lingkup | Dilarang |
|---|---|
| `src/core/**` | `generated`, `infrastructure`, `application`, `presentation`, `interface-adapters`; `next`, `next-auth`, `@prisma/client`, `react`, `react-dom` |
| `src/app/**` | `infrastructure/database`, `generated`; `@/core/use-cases/**` sebagai nilai (tipe boleh) |
| `src/presentation/**` | `infrastructure`, `generated`; `@/core/use-cases/**` sebagai nilai (tipe boleh) |
| `**/actions.ts` | `infrastructure/database`, `generated` |
| `page.tsx`, `layout.tsx` | `@tanstack/react-query`, `swr` |
| `src/**` | file >600 baris (kecuali `presentation/components/ui/**` dan `generated/**`) |

Setiap aturan di atas harus bisa dijelaskan dalam satu kalimat kepada orang yang
baru masuk repo ini — alasannya ada di pesan error masing-masing aturan, bukan
hanya di dokumen ini. **Aturan yang tak bisa dijelaskan harus dicabut, bukan
diwariskan.** `zod` sempat dilarang di `core/` dan dicabut karena alasannya
tidak pernah lebih dari selera; skema Zod memang tinggal di
`shared/validations/`, tapi itu konvensi, bukan batas arsitektur.

## Daftar pengecualian

`eslint.legacy-allowlist.mjs` memuat pelanggaran yang sudah ada sebelum pagar
dinyalakan, masing-masing dengan batas atas `MAX`. Memuat konfigurasi akan gagal
— sebelum satu file pun dilint — kalau jumlah entri melewati `MAX`.

Artinya menambah pengecualian bukan hal yang bisa dilakukan diam-diam: ia
menuntut menaikkan `MAX` di diff yang sama, dan itu terlihat saat review.
**Setiap PR pembersihan wajib menurunkan `MAX`.**

Path route App Router mengandung `(group)` dan `[param]` yang bagi minimatch
adalah sintaks glob — karena itu setiap entri dilewatkan `escapeGlob()`. Tanpa
itu, pengecualiannya diam tak berlaku.

Keadaan saat pagar dinyalakan: nol pelanggaran lapisan, 5 file melewati 600
baris.

## Verifikasi

```bash
bun run lint          # pagar lapisan, max-lines, batas allowlist
bun run type-check    # verifikasi utama untuk perubahan yang memindahkan file
bun run test
bun run build
```
