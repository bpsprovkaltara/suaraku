# Rencana Penyeragaman Arsitektur — Suaraku

> Dokumen mandiri. Bagian dari upaya menyeragamkan arsitektur tiga proyek
> (kinara, suaraku, menara). Untuk suaraku, satu perubahan tersisa: memigrasi
> modul tickets dari Next.js server actions ke pola REST + react-query yang sudah
> dipakai modul lain.

## Context

Suaraku **sudah menjadi acuan kanonik** untuk dua hal yang sedang diseragamkan di
proyek lain:
- Gaya gagal use case: pure `Result<T, DomainError>` (`src/shared-kernel/result.ts`)
  + `unwrap()` di boundary HTTP (`src/interface-adapters/http/unwrap.ts`).
- Layering, error hierarchy, composition root, withErrorMapping/envelope, repo
  constructor-injected, vitest — semua sudah standar.

**Phase 0 (selaraskan shared-kernel) tidak berlaku** di suaraku — file ini yang
disalin proyek lain.

Satu hal menyimpang: **modul tickets memakai Next Server Actions**
(`src/application/tickets/actions.ts`) + server queries
(`src/application/tickets/queries.ts`), sedangkan modul lain (bidang, kategori,
users, dst.) memakai REST `api/v1` + react-query hooks. REST + hooks untuk
tickets **sudah ada** dan memanggil use case yang sama — tidak ada duplikasi
logika. Tinggal mengalihkan UI dan menghapus actions/queries.

Keputusan (dikonfirmasi): **full client conversion** — page jadi shell auth,
data via hooks. SSR first-paint hilang (wajar untuk app internal ber-login).

### Aset yang sudah ada

REST routes `src/app/api/v1/tickets/**`: list (scope mine/inbox), create, stats,
detail `[kode]`, PATCH status, assign, replies, close.

Hooks `src/presentation/hooks/use-tickets.ts`: `useMyTickets`, `useInbox`,
`useInboxStats`, `useTicket`, `useCreateTicket`, `useChangeTicketStatus`,
`useAssignTicket`, `useReplyTicket`, `useCloseTicket`.

**Penting:** `TicketDetailDTO` (`src/core/repositories/ITicketRepository.ts:20`)
sudah memuat `events[]` (timeline balasan/komentar). Jadi `useTicket(kode)` cukup
untuk seluruh detail page — tidak perlu hook tambahan untuk balasan.

### Gap yang harus ditutup

- Tidak ada REST/hook untuk `serviceAnalytics` (use case `GetServiceAnalytics`
  ada; dipakai `analitik/page.tsx`).
- Opsi kategori wizard masih dari server query `listAllKategori()` — bisa pakai
  ulang hook kategori yang sudah ada.
- `countMyActive`/`countInboxOpen` **bukan dead code** — memberi badge sidebar di
  `src/app/(app)/layout.tsx`. Butuh hook badge.

---

## Phase 4 — Tickets: full client conversion (~1–1.5 hari)

### 4a. Tutup gap API/hook

- Route baru `src/app/api/v1/tickets/analytics/route.ts`:
  `GET` → `withErrorMapping` → `requireSession` + cek role →
  `unwrap(await resolveGetServiceAnalyticsUseCase().execute(scope))` → `ok(data)`.
  Tambah hook `useServiceAnalytics()` di `use-tickets.ts`.
- Badge sidebar: perluas `GET /api/v1/tickets/stats` (atau tambah field `badges`)
  agar memuat `countMyActive`/`countInboxOpen`; tambah hook `useTicketBadges()`.
  Use case `CountMyActiveTickets`/`CountOpenInbox` + repo method tetap dipakai.
- Opsi kategori wizard: pakai ulang hook kategori yang ada
  (`src/presentation/hooks/use-kategori.ts`, mis. `useKategoriList({ aktif: true })`)
  — DTO-nya superset kebutuhan wizard (`slug`/`label`/`icon`). Tanpa endpoint baru.

Commit: `feat(tickets): analytics endpoint + badge stats + service-analytics hook`.

### 4b + 4c-detail. Konversi mutasi + detail page (SATU commit)

Gabung untuk menghindari window stale: `revalidatePath` (server action) digantikan
`invalidateQueries(["tickets", ...])` yang hanya bekerja jika detail page sudah
baca via `useTicket`.

- `src/app/(app)/buat/wizard.tsx`: ganti `useActionState`/`createTicketAction`
  dengan `useCreateTicket()`; on success `router.push("/tiket/{kode}?created=1")`.
- `src/app/(app)/tiket/[kode]/ticket-actions.tsx`: ganti 4 action
  (`changeStatus`/`assignToMe`/`addReply`/`closeWithRating`) dengan
  `useChangeTicketStatus`/`useAssignTicket`/`useReplyTicket`/`useCloseTicket`.
- `src/app/(app)/tiket/[kode]/page.tsx`: jadi shell server (auth + cek
  `isOwner`/`isHandler`) yang merender client `ticket-detail.tsx` baru memakai
  `useTicket(kode)` (payload sudah memuat `events`).

Commit: `refactor(tickets): mutations + detail page via react-query hooks`.

### 4c-list. Konversi page list (shell server auth + client fetch + skeleton)

- `tiket-saya/page.tsx` → `my-tickets-list.tsx` pakai `useMyTickets()`
- `kotak-masuk/page.tsx` → `inbox-table.tsx` pakai `useInbox()` + `useInboxStats()`
- `analitik/page.tsx` → `analytics-view.tsx` pakai `useServiceAnalytics()`
- `buat/page.tsx` → wizard fetch kategori via hook kategori
- `layout.tsx` → client kecil `<SidebarBadges/>` pakai `useTicketBadges()`

Tambah loading skeleton di tiap client component (komponen `my-tickets-list`,
`inbox-table`, `analytics-view` sudah ada — ubah dari terima props jadi fetch).

Commit: `refactor(tickets): list & analytics pages via hooks`.

### 4d. Hapus server actions + queries

- Hapus `src/application/tickets/actions.ts` dan `src/application/tickets/queries.ts`.
- `src/application/tickets/status.ts` **tetap** bila dipakai bersama (cek import).
- Grep gate: `grep -rn "application/tickets/\(actions\|queries\)" src` → kosong.

Commit: `refactor(tickets): remove server actions and queries`.

---

## Phase 5 — Docs (~0.5 jam)

Update `CLAUDE.md`, `docs/architecture.md` (bila ada):
- Hapus deskripsi "tickets module predates the REST refactor / pakai server actions".
- "Semua akses data client lewat react-query hooks; server component = shell auth
  + chrome statis."
- Pastikan bagian "Two delivery mechanisms" diperbarui jadi REST-only (server
  actions tidak lagi dipakai untuk tickets).

Commit: `docs: tickets now REST + react-query like other modules`.

---

## Urutan & estimasi

| # | Sub-phase | Estimasi |
|---|---|---|
| 1 | 4a gap API/hook | 0.5 hari |
| 2 | 4b + 4c-detail (mutasi + detail) | 0.5 hari |
| 3 | 4c-list (list & analytics) | 0.5 hari |
| 4 | 4d hapus actions/queries + 5 docs | 0.25 hari |

Gate tiap commit: `pnpm type-check && pnpm lint && pnpm test` (7+ tests pass).

## Verifikasi end-to-end (manual, `pnpm dev`)

1. Buat tiket via wizard → redirect ke detail; tiket muncul di "tiket-saya"
   tanpa reload manual.
2. Detail: balas → ubah status → assign → tutup dengan rating; timeline & status
   update tanpa reload (invalidateQueries).
3. Badge sidebar (jumlah tiket aktif / inbox open) terupdate setelah mutasi.
4. Kotak-masuk: filter status/kategori jalan via `useInbox`.
5. Analitik: render via `useServiceAnalytics`.

## Risiko

1. **Window stale** antara konversi mutasi dan detail page — wajib satu commit
   (4b + 4c-detail).
2. **Payload detail** — sudah dikonfirmasi `TicketDetailDTO.events` memuat
   timeline; verifikasi ulang `GET /api/v1/tickets/[kode]` mengembalikannya
   sebelum menghapus `getTicketByKode`.
3. **Regresi UX loading** — tambah skeleton; tanpa SSR, first paint kini punya
   loading state.
4. **Badge stats** — pastikan endpoint stats yang diperluas tidak memecah
   konsumen lama sebelum `<SidebarBadges/>` siap.
