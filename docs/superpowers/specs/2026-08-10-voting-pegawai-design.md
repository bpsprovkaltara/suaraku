# Desain: Fitur Voting Pegawai

Tanggal: 2026-08-10 · Status: usulan, menunggu review

## Context

Suaraku belum punya kanal apresiasi antar-pegawai. Kebutuhannya: SUPERADMIN bisa
membuka **event voting on-demand** (bukan jadwal bulanan otomatis) berisi
kategori yang ditentukan sendiri — "Pegawai Terbaik", "Pegawai Terdisiplin", dan
seterusnya — lalu seluruh pegawai memilih dalam rentang waktu tertentu, dan
pemenang per kategori terbuka setelah waktunya habis.

Keputusan yang sudah disepakati:

| Aspek | Keputusan |
|---|---|
| Siklus | Event dibuat manual, ada `mulaiPada`/`berakhirPada`. Tidak ada kalender otomatis. |
| Kategori | Didefinisikan **di dalam** event, bukan master terpisah. Tanpa CRUD kategori global. |
| Kandidat | Per kategori: admin pilih pegawai tertentu **atau** "seluruh pegawai aktif". Minimal **2** kandidat per kategori. |
| Jumlah pilihan | Per kategori punya `minPilih`/`maxPilih` (default 1/1) — bisa multi-pilih. |
| Pemilih | Semua user aktif, semua role. **Boleh** memilih diri sendiri. |
| Suara | Tercatat (`pemilihId`), **tidak pernah** ditampilkan. Boleh **diganti** selama berlangsung, **tidak boleh ditarik jadi kosong**. |
| Hasil | Tersembunyi sampai `berakhirPada` lewat. Seri = pemenang bersama. |
| Penutupan | Otomatis, turunan dari waktu. Tanpa cron, tanpa tombol tutup. Pemenang dihitung saat dibaca. |
| Ubah waktu | Kunci bertahap: `TERJADWAL` bebas · `BERLANGSUNG` mulai beku, akhir hanya boleh diperpanjang · `SELESAI` waktu beku total. |
| Hapus | Hanya selagi `TERJADWAL`. Begitu voting jalan, event jadi arsip permanen. |
| Partisipasi | SUPERADMIN memantau "sudah X dari Y kategori" per pegawai, lengkap dengan nomor WA. Pengingat dikirim **manual**. |
| Penamaan | Menu "Voting Pegawai", rute `/voting`, API `/api/v1/voting`. |

Nilai desain terpentingnya: **status dan pemenang adalah turunan (derived), bukan
state tersimpan.** Tidak ada job terjadwal yang bisa macet dan tidak ada baris
status yang bisa basi.

Catatan cakupan: fitur ini **tidak** mewarisi invariant zero-knowledge milik
`AnonFeedback`. Suara di sini sengaja tercatat agar bisa diganti dan diaudit
saat ada sengketa; yang dijamin adalah suara tidak pernah ditampilkan di UI
mana pun. Perbedaan ini disengaja dan tidak boleh disamakan dengan kanal
kritik & saran.

## Pola yang dipakai ulang (jangan bikin baru)

| Kebutuhan | Contoh yang sudah ada |
|---|---|
| Entity private-ctor + `create()`/`update()`/`toJSON()` | `src/core/entities/FeedbackKategori.ts` |
| DTO di dalam file interface repo | `src/core/repositories/IFeedbackKategoriRepository.ts` |
| Vote unik per (user, target), dikelola di repo tanpa entity | `src/core/repositories/IForumRepository.ts`, `PrismaForumRepository` |
| Composition root `resolve*UseCase()` | `src/application/composition/feedback-kategori.ts` |
| Route collection + item | `src/app/api/v1/kritik-saran/kategori/route.ts` dan `[id]/route.ts` |
| Hooks React Query + `KEY` factory | `src/presentation/hooks/use-feedback-kategori.ts` |
| Panel SUPERADMIN (page tipis → client manager + drawer) | `src/app/(app)/pengguna/page.tsx`, `users-manager.tsx`, `user-form-drawer.tsx` |
| Multi-select kartu `aria-pressed` | `src/app/(app)/pengguna/user-form-drawer.tsx` (~baris 268) |
| Agregasi di repo, use case hanya menata | `PrismaAnonFeedbackRepository.recap()` + `GetFeedbackReport.ts` |
| `now` di-inject demi test deterministik | `src/core/use-cases/anon-feedback/GetFeedbackReport.ts` |
| Test in-memory repo + `isOk`/`isErr` | `tests/kategori-use-cases.test.ts`, `tests/forum-use-cases.test.ts` |
| Test route dengan `vi.hoisted()` + mock composition | `tests/kategori-api.test.ts` |

Yang **tidak** dibuat: master kategori, cron, kolom status, snapshot hasil,
notifikasi WhatsApp, halaman cetak. Semuanya di luar permintaan.

## 1. Skema Prisma

Tambah di `prisma/schema.prisma` (bagian baru dengan banner `// ─── Voting ───`),
ikut konvensi repo: `cuid()`, field domain Bahasa Indonesia, `@@index` eksplisit
tiap FK, `onDelete: Cascade` untuk anak yang dimiliki.

```prisma
// Event voting pegawai. Dibuat on-demand oleh SUPERADMIN; status (TERJADWAL /
// BERLANGSUNG / SELESAI) adalah turunan waktu, bukan kolom.
model Voting {
  id           String   @id @default(cuid())
  judul        String
  deskripsi    String?
  mulaiPada    DateTime
  berakhirPada DateTime
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  kategori VotingKategori[]

  @@index([mulaiPada])
}

// Kategori penghargaan, milik satu event. minPilih..maxPilih membatasi ukuran
// surat suara pemilih di kategori ini.
model VotingKategori {
  id        String  @id @default(cuid())
  label     String
  deskripsi String?
  minPilih  Int     @default(1)
  maxPilih  Int     @default(1)
  urutan    Int     @default(0)

  votingId String
  voting   Voting @relation(fields: [votingId], references: [id], onDelete: Cascade)

  kandidat VotingKandidat[]

  @@index([votingId])
}

// Kandidat dimaterialisasi saat event disiapkan — "seluruh pegawai" pun
// disimpan sebagai baris, sehingga daftar kandidat beku dan adil meski ada
// pegawai baru atau nonaktif di tengah periode.
model VotingKandidat {
  id String @id @default(cuid())

  kategoriId String
  kategori   VotingKategori @relation(fields: [kategoriId], references: [id], onDelete: Cascade)

  pegawaiId String
  pegawai   User   @relation("VotingKandidat", fields: [pegawaiId], references: [id])

  suara VotingSuara[]

  @@unique([kategoriId, pegawaiId])
  @@index([kategoriId])
  @@index([pegawaiId])
}

// Satu baris = satu pilihan. Kategori tidak disimpan ulang di sini; kandidat
// sudah unik per (kategori, pegawai) sehingga kategorinya tersirat.
model VotingSuara {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())

  pemilihId String
  pemilih   User   @relation("VotingPemilih", fields: [pemilihId], references: [id], onDelete: Cascade)

  kandidatId String
  kandidat   VotingKandidat @relation(fields: [kandidatId], references: [id], onDelete: Cascade)

  @@unique([pemilihId, kandidatId])
  @@index([kandidatId])
}
```

Tambah relasi balik di `model User`:

```prisma
votingKandidat VotingKandidat[] @relation("VotingKandidat")
votingSuara    VotingSuara[]    @relation("VotingPemilih")
```

`VotingKandidat.pegawai` sengaja tanpa `onDelete: Cascade`: aplikasi tidak
pernah menghapus user (penonaktifan memakai `aktif: false`), jadi baris kandidat
dari pegawai nonaktif tetap utuh dan hasil lama tetap terbaca.

Migration ditulis tangan sesuai konvensi repo:
`prisma/migrations/20260810000000_voting/migration.sql`.

## 2. Core

### Entity

**`src/core/entities/Voting.ts`** — pola `FeedbackKategori` (private constructor,
`static create()` yang memanggil `validate()`, getter, `update()` mengembalikan
instance baru, `toJSON()`).
Invariant: `judul` tidak boleh kosong; `berakhirPada > mulaiPada`.

**`src/core/entities/VotingKategori.ts`** — invariant: `label` tidak boleh
kosong; `minPilih >= 1`; `maxPilih >= minPilih`.

`VotingKandidat` dan `VotingSuara` **tidak** punya entity — keduanya data
relasional murni tanpa invariant sendiri, ditangani di repository seperti
`ForumVote`.

### Status

**`src/core/use-cases/voting/voting-status.ts`** — satu fungsi murni:

```ts
export type VotingStatus = "TERJADWAL" | "BERLANGSUNG" | "SELESAI";

export function votingStatus(mulai: Date, berakhir: Date, now: Date): VotingStatus;
```

Aturan batas ditetapkan eksplisit: `now < mulai` → `TERJADWAL`;
`mulai <= now < berakhir` → `BERLANGSUNG`; `now >= berakhir` → `SELESAI`.
Artinya voting dibuka tepat pada detik `mulaiPada` dan tertutup tepat pada detik
`berakhirPada`.

Ini satu-satunya sumber kebenaran status. Route dan UI tidak menghitung ulang —
keduanya menerima `status` dari API.

### Repository interface

**`src/core/repositories/IVotingRepository.ts`** — DTO ditaruh di file yang sama,
seperti `IFeedbackKategoriRepository.ts`.

```ts
export type CreateVotingKategoriDTO = {
  label: string;
  deskripsi: string | null;
  minPilih: number;
  maxPilih: number;
  urutan: number;
  kandidatIds: string[]; // userId pegawai; minimal 2 — lihat keputusan 6
};

export type CreateVotingDTO = {
  judul: string;
  deskripsi: string | null;
  mulaiPada: Date;
  berakhirPada: Date;
  kategori: CreateVotingKategoriDTO[];
};

export type UpdateVotingDTO = {
  judul?: string;
  deskripsi?: string | null;
  mulaiPada?: Date;
  berakhirPada?: Date;
  kategori?: CreateVotingKategoriDTO[]; // bila ada, mengganti seluruh kategori
};

// Proyeksi ringkas untuk CastBallot — cukup untuk semua pemeriksaannya.
export type VotingKategoriContext = {
  id: string;
  votingId: string;
  minPilih: number;
  maxPilih: number;
  mulaiPada: Date;
  berakhirPada: Date;
  kandidatIds: string[]; // id VotingKandidat, bukan userId
};

export type VotingRingkasDTO = {
  id: string;
  judul: string;
  deskripsi: string | null;
  mulaiPada: string;
  berakhirPada: string;
  status: VotingStatus;
  jumlahKategori: number;
};

export type KandidatDTO = {
  id: string;
  pegawaiId: string;
  nama: string;
  foto: string | null;
  unitKerja: string | null;
  /** Akun pegawai masih aktif. Murni penanda UI (keputusan 4) — kandidat
   *  nonaktif tetap bisa dipilih dan tetap bisa menang. */
  aktif: boolean;
};

export type HasilKandidat = KandidatDTO & { suara: number; pemenang: boolean };

export type VotingKategoriDetailDTO = {
  id: string;
  label: string;
  deskripsi: string | null;
  minPilih: number;
  maxPilih: number;
  urutan: number;
  kandidat: KandidatDTO[];
  pilihanSaya: string[];        // id VotingKandidat yang dipilih viewer
  hasil?: HasilKandidat[];      // hanya terisi saat status SELESAI
};

export type VotingDetailDTO = {
  id: string;
  judul: string;
  deskripsi: string | null;
  mulaiPada: string;
  berakhirPada: string;
  status: VotingStatus;
  kategori: VotingKategoriDetailDTO[];
};

// Pantauan partisipasi untuk SUPERADMIN. Hanya membawa sudah/belum per
// kategori — tidak pernah membawa siapa memilih siapa.
export type PartisipasiBaris = {
  pegawaiId: string;
  nama: string;
  nomorWa: string | null;
  sudah: number;            // jumlah kategori yang sudah diisi
  kategoriBelum: string[];  // label kategori yang belum diisi
};

export type PartisipasiView = {
  totalKategori: number;
  baris: PartisipasiBaris[];
};

export interface IVotingRepository {
  create(data: CreateVotingDTO): Promise<Voting>;
  findById(id: string): Promise<Voting | null>;
  findDetail(id: string, pemilihId: string): Promise<VotingDetailDTO | null>;
  list(): Promise<VotingRingkasDTO[]>;
  update(id: string, data: Omit<UpdateVotingDTO, "kategori">): Promise<Voting>;
  replaceKategori(id: string, kategori: CreateVotingKategoriDTO[]): Promise<void>;
  delete(id: string): Promise<void>;
  findKategoriContext(kategoriId: string): Promise<VotingKategoriContext | null>;
  replaceSuara(pemilihId: string, kategoriId: string, kandidatIds: string[]): Promise<void>;
  partisipasi(votingId: string): Promise<PartisipasiView>;
}
```

`findDetail` mengembalikan `hasil` apa adanya dari perhitungan; penyaringan
berdasarkan status dilakukan di use case `GetVoting`, bukan di repo, supaya
aturan "hasil tersembunyi" berada di satu tempat yang teruji.

### Use case

Semua di `src/core/use-cases/voting/`.

| File | Isi |
|---|---|
| `CreateVoting.ts` | Validasi silang yang tak bisa dinyatakan Zod: tiap kategori `kandidatIds.length >= 2` (keputusan 6) dan `maxPilih <= kandidatIds.length` → `ValidationError`. Tolak juga `berakhirPada` yang sudah lewat saat event dibuat. |
| `UpdateVoting.ts` | **Keputusan 1 — kunci bertahap.** `TERJADWAL`: semua boleh, termasuk mengganti kategori. `BERLANGSUNG`: tolak perubahan `mulaiPada`; `berakhirPada` hanya boleh digeser **maju**; tolak perubahan `kategori`. `SELESAI`: tolak semuanya kecuali `judul`/`deskripsi`. |
| `DeleteVoting.ts` | **Keputusan 5.** Tolak kecuali status `TERJADWAL` → `ValidationError`. Begitu voting jalan, event jadi arsip permanen. |
| `ListVoting.ts` | `repo.list()`, terbaru dulu. |
| `GetVoting.ts` | `repo.findDetail(id, actor.id)`; **buang `hasil` dari setiap kategori bila `status !== "SELESAI"`**. |
| `CastBallot.ts` | Inti fitur, rinci di bawah. |
| `GetVotingParticipation.ts` | **Keputusan 3.** `repo.partisipasi(votingId)`. Otorisasi SUPERADMIN ditegakkan di route. |

`GetVoting`, `CastBallot`, dan `GetVotingParticipation` menerima `Actor` sebagai
argumen pertama, mengikuti use case forum.
`CreateVoting`/`UpdateVoting`/`DeleteVoting` tidak menerima `Actor` —
otorisasinya murni `requireRoles(user, "SUPERADMIN")` di route, sama seperti
modul `feedback-kategori`.

`CastBallot.execute(actor, kategoriId, kandidatIds)` — urutan pemeriksaan:

1. `findKategoriContext(kategoriId)` → null berarti `NotFoundError`.
2. `votingStatus(mulaiPada, berakhirPada, now()) === "BERLANGSUNG"`; kalau
   `TERJADWAL` → `ValidationError("Voting belum dibuka.")`, kalau `SELESAI` →
   `ValidationError("Voting sudah ditutup.")`.
3. `kandidatIds` tidak memuat duplikat dan **seluruhnya** ada di
   `context.kandidatIds` → jika tidak, `ValidationError`.
4. `minPilih <= kandidatIds.length <= maxPilih` → jika tidak, `ValidationError`
   yang menyebut angkanya, mis. `"Pilih 2 sampai 3 pegawai."`.
5. `repo.replaceSuara(actor.id, kategoriId, kandidatIds)`.

**Keputusan 2 — tidak ada penarikan suara.** Array kosong tidak diperlakukan
khusus: ia gagal di langkah 4 seperti surat suara kurang lainnya. Pemilih boleh
mengganti nama pilihannya berkali-kali sampai voting tutup, tapi tidak bisa
kembali ke keadaan belum memilih. Konsekuensi yang disengaja: **nol baris
`VotingSuara` berarti benar-benar belum memilih**, tanpa kecuali — itulah yang
membuat panel partisipasi (keputusan 3) selalu akurat, karena abstain yang
disengaja tidak mungkin menyamar sebagai lupa.

Tidak ada larangan memilih diri sendiri — sesuai keputusan.

Pembagian tugas soal status, supaya tidak dihitung di dua tempat dengan cara
berbeda:

- **`CastBallot`, `UpdateVoting`, dan `DeleteVoting`** memanggil `votingStatus()`
  sendiri atas tanggal yang mereka terima, karena ketiganya menegakkan aturan
  berbasis status. Ketiganya menerima `now` lewat constructor
  (`private readonly now: () => Date = () => new Date()`) seperti
  `GetFeedbackReport`, supaya bisa diuji tanpa menyentuh jam sistem.
- **`ListVoting`, `GetVoting`, dan `GetVotingParticipation`** tidak menghitung
  status; repository sudah mengisi field `status` pada DTO memakai fungsi yang
  sama. `GetVoting` hanya membacanya untuk menyaring `hasil`.

Perhatikan bahwa keputusan 1 dan keputusan 5 sama-sama bergantung pada status,
dan status bergantung pada waktu. Urutannya penting: `UpdateVoting` harus
menghitung status dari tanggal **yang tersimpan**, bukan dari tanggal baru yang
sedang diajukan — kalau tidak, admin bisa lolos dari kunci hanya dengan
mengirim tanggal yang membuat statusnya tampak `TERJADWAL`.

## 3. Infrastructure

**`src/infrastructure/database/repositories/PrismaVotingRepository.ts`**

- Mapper privat `toDomain()` untuk `Voting`, seperti
  `PrismaFeedbackKategoriRepository`. Baris Prisma tidak bocor keluar layer ini.
- `create` memakai nested write dalam satu operasi:
  `kategori: { create: [{ …, kandidat: { create: kandidatIds.map(...) } }] }`.
- `replaceKategori` = `$transaction([deleteMany kategori by votingId, create kategori baru])`.
  Cascade menghapus kandidat dan suara lamanya; ini aman karena use case sudah
  memastikan status masih `TERJADWAL`.
- `replaceSuara` = satu `$transaction`:
  `deleteMany({ where: { pemilihId, kandidat: { kategoriId } } })` lalu
  `createMany({ data: kandidatIds.map((kandidatId) => ({ pemilihId, kandidatId })) })`.
  Filter relasi inilah alasan `VotingSuara` tidak perlu menyimpan `kategoriId`.
- Perolehan suara di `findDetail` dihitung lewat
  `groupBy({ by: ["kandidatId"], where: { kandidat: { kategori: { votingId } } }, _count: { _all: true } })`,
  digabung dengan data pegawai. Agregasi di repo, bukan di use case — pola
  `PrismaAnonFeedbackRepository.recap()`.
- `pemenang: true` diberikan kepada **semua** kandidat dengan jumlah suara
  tertinggi di kategorinya (seri = pemenang bersama). Kategori tanpa satu pun
  suara: tidak ada pemenang.
- `pilihanSaya` diambil dari
  `findMany({ where: { pemilihId, kandidat: { kategori: { votingId } } } })`.
- `partisipasi` **tidak bisa** memakai `groupBy`: `groupBy.by` hanya menerima
  field skalar model itu sendiri, dan `kategoriId` bukan skalar milik
  `VotingSuara` (lihat *Fakta terverifikasi* di bawah). Jadi ambil
  `findMany({ where: { kandidat: { kategori: { votingId } } }, select: { pemilihId: true, kandidat: { select: { kategoriId: true } } } })`
  lalu agregasi di JS terhadap `userRepo.list({ aktif: true })` sebagai penyebut.
  Beri komentar `ponytail:` yang menyebut plafonnya — agregasi JS aman di skala
  puluhan sampai ribuan pegawai; kalau kelak jadi hambatan, denormalisasi
  `kategoriId` ke `VotingSuara` barulah membuka jalan `groupBy`.
- "Seluruh pegawai aktif" **bukan** mode penyimpanan: repo selalu menerima
  `kandidatIds` yang sudah lengkap; UI yang mengisinya lewat tombol "Pilih
  semua". Beri komentar `ponytail:` pada materialisasi ini — kalau jumlah
  pegawai kelak ribuan, barulah pertimbangkan flag `semuaPegawai`.

## 4. Validasi

**`src/shared/validations/voting.validation.ts`**

Karena `createVotingSchema` memerlukan `.refine()` (dan `.partial()` tidak
tersedia pada hasil `.refine()`), skema disusun dari objek dasar:

```ts
const kategoriSchema = z.object({ … }).refine((k) => k.maxPilih >= k.minPilih, …);

const votingBase = z.object({
  judul: z.string().trim().min(3).max(120),
  deskripsi: z.string().trim().max(1000).nullish(),
  mulaiPada: z.coerce.date(),
  berakhirPada: z.coerce.date(),
  kategori: z.array(kategoriSchema).min(1),
});

export const createVotingSchema = votingBase.refine(
  (v) => v.berakhirPada > v.mulaiPada,
  { message: "Waktu berakhir harus setelah waktu mulai.", path: ["berakhirPada"] },
);

export const updateVotingSchema = votingBase.partial().refine(
  (v) => !v.mulaiPada || !v.berakhirPada || v.berakhirPada > v.mulaiPada,
  { message: "Waktu berakhir harus setelah waktu mulai.", path: ["berakhirPada"] },
);
```

Isi `kategoriSchema`: `label` 1..80, `deskripsi` max 400 nullish, `minPilih`
integer >= 1, `maxPilih` integer >= 1, `urutan` integer >= 0, `kandidatIds`
array string **min 2** (keputusan 6) dengan `.refine()` menolak duplikat.

`castBallotSchema` = `{ kandidatIds: z.array(z.string()).min(1).max(50) }`.
`min(1)` mencerminkan keputusan 2 — tidak ada surat suara kosong, karena tidak
ada penarikan suara. Batas min/max yang sebenarnya milik kategori tetap
ditegakkan di `CastBallot`; Zod di sini hanya menjaga bentuk dan mencegah
payload raksasa.

Tipe hasil inferensi (`CreateVotingInput`, `UpdateVotingInput`,
`CastBallotInput`) diekspor dan dipakai ulang oleh hooks React Query.

## 5. Composition + Routes

**`src/application/composition/voting.ts`** — `const repo = () => new PrismaVotingRepository()`
lalu tujuh factory: `resolveCreateVotingUseCase`, `resolveUpdateVotingUseCase`,
`resolveDeleteVotingUseCase`, `resolveListVotingUseCase`,
`resolveGetVotingUseCase`, `resolveCastBallotUseCase`,
`resolveGetVotingParticipationUseCase`.

Empat file route, semuanya dibungkus `withErrorMapping`, memakai `parseBody`,
`unwrap`, dan amplop `{ data }` — persis `kritik-saran/kategori/route.ts`.

| Route | Method | Guard |
|---|---|---|
| `src/app/api/v1/voting/route.ts` | `GET` daftar | `requireSession()` |
| | `POST` buat | `requireSession()` + `requireRoles(user, "SUPERADMIN")` |
| `src/app/api/v1/voting/[id]/route.ts` | `GET` detail | `requireSession()` |
| | `PATCH`, `DELETE` | `requireSession()` + `requireRoles(user, "SUPERADMIN")` |
| `src/app/api/v1/voting/[id]/kategori/[kategoriId]/suara/route.ts` | `PUT` kirim surat suara | `requireSession()` saja |
| `src/app/api/v1/voting/[id]/partisipasi/route.ts` | `GET` pantauan partisipasi | `requireSession()` + `requireRoles(user, "SUPERADMIN")` |

Hasil tidak punya endpoint sendiri: `GET /voting/[id]` sudah membawa `hasil` di
tiap kategori saat status `SELESAI`. Satu endpoint lebih sedikit untuk dijaga.

## 6. Presentation

**`src/presentation/hooks/use-voting.ts`** — `KEY = ["voting"]`, berisi
`useVotingList()`, `useVoting(id)`, `useCreateVoting()`, `useUpdateVoting(id)`,
`useDeleteVoting()`, `useCastBallot(votingId)` (invalidasi `[...KEY, id]`
setelah sukses supaya `pilihanSaya` ikut segar), dan
`useVotingPartisipasi(id)`. Tipe DTO diekspor dari file ini seperti
`use-users.ts`.

**Halaman:**

- `src/app/(app)/voting/page.tsx` — `requireUser()`, render
  `<VotingList isSuperadmin={user.role === "SUPERADMIN"} />` (pola prop boolean
  dari `laporan/page.tsx`).
- `src/app/(app)/voting/voting-list.tsx` (`"use client"`) — kartu per event
  dengan `StatusBadge` (Terjadwal / Berlangsung / Selesai) dan rentang tanggal.
  Tombol "Buat Voting" hanya muncul bila `isSuperadmin`.
- `src/app/(app)/voting/[id]/page.tsx` + `voting-detail.tsx` — satu kartu per
  kategori:
  - `BERLANGSUNG`: grid kandidat memakai `Avatar` dari
    `@/presentation/components/ticket-atoms`, tiap kandidat tombol
    `aria-pressed` (meniru pemilih role di `user-form-drawer.tsx`); badge
    "nonaktif" pada kandidat yang akunnya sudah dinonaktifkan (keputusan 4 —
    murni penanda, ia tetap bisa dipilih dan tetap bisa menang); keterangan
    "Pilih 2–3 orang"; tombol Simpan nonaktif sampai jumlah pilihan sah. Tidak
    ada tombol "Batalkan pilihan" — keputusan 2.
  - `SELESAI`: peringkat dengan bar perolehan suara, pemenang ditandai; seri
    ditampilkan sebagai pemenang bersama.
  - `TERJADWAL`: kandidat tampil tanpa tombol pilih.
- `src/app/(app)/voting/voting-form-drawer.tsx` — SUPERADMIN. `useReducer`
  seperti `user-form-drawer.tsx`: judul, deskripsi, mulai/berakhir, lalu kategori
  repeatable (tambah/hapus baris) dengan `minPilih`/`maxPilih` dan pemilih
  kandidat memakai `useUserList({ aktif: true })` plus tombol "Pilih semua
  pegawai". Field waktu dinonaktifkan mengikuti keputusan 1: saat
  `BERLANGSUNG` hanya `berakhirPada` yang hidup dan `min`-nya adalah nilai
  tersimpan; saat `SELESAI` kedua field mati. Tombol Hapus hanya muncul saat
  `TERJADWAL` (keputusan 5).
- `src/app/(app)/voting/[id]/partisipasi-panel.tsx` — SUPERADMIN saja
  (keputusan 3). Tabel `t-mtable`: nama, "sudah X dari Y", daftar kategori yang
  belum, dan nomor WA. Filter "tampilkan yang belum lengkap saja". **Tanpa**
  tombol blast — pengingat dikirim manual di iterasi ini.

Gaya visual memakai kelas `t-*` yang sudah ada (`t-pagehead`, `t-filterbar`,
`t-mtable`, `t-empty`, `t-field`) dan token `hsl(var(--…))`. Komponen dari
`@bpsprovkaltara/design-system`; ikon lewat `presentation/components/icon.tsx`.

**Navigasi** — `src/application/rbac/nav.ts`, entri baru
`{ id: "voting", label: "Voting Pegawai", icon: "award", href: "/voting" }`
untuk keempat role: section "Layanan" pada PEGAWAI, "Operasional" pada ADMIN dan
PIMPINAN, "Manajemen" pada SUPERADMIN. Perlu menambah `"award"` ke union
`NavIconName` di `src/application/rbac/nav-icons.ts` dan memetakannya di
`src/presentation/components/icon.tsx`.

## 7. Test

| File | Cakupan |
|---|---|
| `tests/voting-status.test.ts` | `votingStatus()` di ketiga rentang, termasuk tepat pada detik `mulaiPada` (BERLANGSUNG) dan detik `berakhirPada` (SELESAI). |
| `tests/voting-entity.test.ts` | Invariant `Voting` (judul kosong, `berakhirPada <= mulaiPada`, `update()` tidak memutasi) dan `VotingKategori` (label kosong, `minPilih < 1`, `maxPilih < minPilih`). |
| `tests/voting-use-cases.test.ts` | `CastBallot`: belum dibuka, sudah ditutup, kandidat bukan milik kategori, di bawah `minPilih`, di atas `maxPilih`, **array kosong ditolak** (keputusan 2), duplikat, jalur sukses, dan ganti pilihan memanggil `replaceSuara` dengan daftar baru. `UpdateVoting` (keputusan 1): tolak ubah `mulaiPada` saat `BERLANGSUNG`, tolak mundurkan `berakhirPada`, izinkan memperpanjangnya, tolak ubah kategori saat `BERLANGSUNG`, tolak semua kecuali judul/deskripsi saat `SELESAI`, dan **tolak upaya melewati kunci dengan mengirim tanggal yang membuat status tampak `TERJADWAL`**. `DeleteVoting` (keputusan 5): tolak saat `BERLANGSUNG` dan saat `SELESAI`. `CreateVoting`: tolak kategori berkandidat < 2 (keputusan 6), tolak `maxPilih` melebihi jumlah kandidat. `GetVoting`: `hasil` `undefined` saat `BERLANGSUNG`, terisi saat `SELESAI`. |
| `tests/voting-validation.test.ts` | Skema Zod, termasuk negative path `berakhirPada <= mulaiPada`, `maxPilih < minPilih`, `kandidatIds` duplikat, `kandidatIds` kurang dari 2, `kategori` kosong, dan `castBallotSchema` menolak array kosong. |
| `tests/voting-api.test.ts` | `POST /voting` sebagai PEGAWAI → 403; `GET …/partisipasi` sebagai PEGAWAI → 403; `PUT …/suara` tanpa sesi → 401; amplop `{ data }` pada jalur sukses. |

Repo in-memory ditulis tangan di file test
(`{ … } as unknown as IVotingRepository`), sesuai idiom
`tests/forum-use-cases.test.ts`. Target coverage >=80% untuk kode baru.

## Verifikasi

1. `pnpm db:generate` lalu `pnpm db:migrate` (database dev lokal saja).
2. `pnpm type-check` → `pnpm lint` → `pnpm test`.
3. `pnpm dev` (port 3003), lalu telusuri manual:
   - SUPERADMIN membuat voting dengan 2 kategori, satu `1..1` dan satu `2..3`,
     kandidat lewat "Pilih semua pegawai". `mulaiPada` diset ke masa lalu supaya
     langsung `BERLANGSUNG`.
   - Coba buat kategori dengan satu kandidat → ditolak dengan pesan jelas
     (keputusan 6).
   - Login sebagai PEGAWAI: kirim surat suara sah; pastikan pelanggaran min/max
     ditolak dengan pesan jelas; pastikan **tidak ada jalan mengosongkan
     pilihan**; ganti pilihan; muat ulang → pilihan baru bertahan dan tidak ada
     angka perolehan suara yang bocor.
   - `GET /api/v1/voting/<id>` sebagai pemilih: respons tidak memuat `hasil`.
   - SUPERADMIN buka panel partisipasi → pemilih tadi tampil "sudah 1 dari 2"
     lengkap dengan kategori yang belum dan nomor WA-nya.
   - Coba mundurkan `berakhirPada` → ditolak. Coba hapus voting yang sedang
     berlangsung → ditolak. Perpanjang `berakhirPada` → diterima.
   - Majukan `berakhirPada` ke masa lalu lewat database langsung untuk
     mensimulasikan penutupan → hasil dan pemenang muncul, tombol pilih hilang,
     `PUT …/suara` membalas error, dan tombol Hapus tetap tidak muncul.
   - PEGAWAI memanggil `POST /api/v1/voting` dan `GET …/partisipasi` → 403.

## Fakta terverifikasi

Diperiksa langsung di repo saat spec ini disusun — jangan diragukan lagi saat
implementasi, dan jangan pula dianggap benar tanpa memeriksa ulang kalau versi
dependensinya berubah.

- Prisma `7.8.0`: `deleteMany.where` **dan** `groupBy.where` menerima filter
  relasi (`src/generated/prisma/models/ForumVote.ts:139,1574`). Inilah yang
  membuat `VotingSuara` tidak perlu menyimpan `kategoriId`.
- Sebaliknya `groupBy.by` hanya menerima field **skalar** model itu sendiri
  (`src/generated/prisma/internal/prismaNamespace.ts:1940`). Perolehan suara
  boleh `groupBy(["kandidatId"])`, tapi partisipasi per kategori tidak bisa —
  karena itu diagregasi di JS.
- Menara sync menonaktifkan akun secara otomatis
  (`src/core/use-cases/menara/menara-merge.ts:96`), dan SUPERADMIN bisa
  menjalankannya kapan saja dari `/pengguna`. Perubahan daftar pegawai di tengah
  periode adalah kejadian normal, bukan kasus tepi — itulah dasar keputusan 4.
- Seed berisi 58 pegawai (`prisma/data/pegawai.ts`), jadi agregasi JS di atas
  ratusan baris bukan hambatan.
- `BulkResetPasswords`
  (`src/core/use-cases/users/BulkResetPasswords.ts`) sudah membuktikan pola
  blast WhatsApp lewat `INotifier` + audit `WaNotification` — tersedia kalau
  pengingat otomatis diminta kelak.

## Di luar cakupan

Belum termasuk, tambahkan hanya bila diminta:

- **Tombol "Ingatkan lewat WhatsApp"** di atas panel partisipasi. Pipanya sudah
  berjalan (lihat `BulkResetPasswords`), jadi ini kira-kira satu use case, satu
  route, dan satu tombol — tanpa mengubah apa pun yang dirancang di sini.
- Notifikasi WhatsApp saat voting dibuka/ditutup.
- Halaman cetak sertifikat pemenang dan ekspor hasil.
- Pembekuan arsip hasil (snapshot), kalau kelak perhitungan saat dibaca dinilai
  terlalu rapuh.
