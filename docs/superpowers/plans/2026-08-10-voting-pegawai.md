# Voting Pegawai Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** SUPERADMIN membuka event voting pegawai on-demand berisi kategori yang ditentukan sendiri; seluruh pegawai memilih dalam rentang waktu tertentu; pemenang per kategori terbuka otomatis setelah waktunya habis.

**Architecture:** Modul vertikal baru `voting` mengikuti Clean Architecture repo ini (`core → infrastructure → application → interface-adapters → app/presentation`). Status event (`TERJADWAL`/`BERLANGSUNG`/`SELESAI`) dan pemenang adalah **turunan waktu yang dihitung saat dibaca** — tidak ada kolom status, tidak ada cron, tidak ada snapshot hasil. Empat tabel Prisma: `Voting` → `VotingKategori` → `VotingKandidat` → `VotingSuara`.

**Tech Stack:** Next.js 16.2.5 App Router · React 19.2.4 · TypeScript 5 strict · Prisma 7.8.0 (client digenerate ke `src/generated/prisma`) · PostgreSQL · Zod 4 · TanStack React Query 5 · Vitest (env `node`) · `@bpsprovkaltara/design-system`.

**Spec:** `docs/superpowers/specs/2026-08-10-voting-pegawai-design.md` — baca dulu sebelum mulai. Rencana ini mengeksekusi spec itu apa adanya.

## Global Constraints

- Arah dependency mengarah ke dalam. `src/core` **tidak boleh** mengimpor layer luar. Alias `@/*` → `src/*`.
- Entity memakai private constructor + static `create()` yang memanggil `validate()`, getter, `update()` mengembalikan instance baru, dan `toJSON()`.
- Expected business failure dikembalikan sebagai `err(new XError(...))`, bukan dilempar. Invariant yang rusak melempar `DomainError`. Jangan swallow error, jangan fallback diam-diam.
- Baris Prisma **tidak boleh** bocor keluar `src/infrastructure`.
- Route tidak menginstansiasi repository; selalu lewat `resolve*UseCase()` di `src/application/composition/`.
- Amplop sukses REST: `{ data }`. Error dipetakan dari `DomainError.code` oleh `withErrorMapping`.
- Istilah domain dan seluruh copy UI memakai **Bahasa Indonesia** (`bidang`, `kategori`, `pegawai`, `pemilih`, `kandidat`, `suara`).
- Dev server di port **3003**, bukan 3000.
- Gate verifikasi: `pnpm type-check` → `pnpm lint` → `pnpm test`. Target coverage **>=80%** untuk kode baru.
- Test hidup di `tests/*.test.ts` (datar, bukan bersarang), env `node`, alias `@` → `src`.
- Jangan commit, push, atau merge di luar langkah commit yang tertulis di rencana ini. Jangan menjalankan `prisma db push` ke database bersama.

### Enam keputusan mengikat (hasil grilling — jangan ditawar ulang saat implementasi)

1. **Kunci waktu bertahap.** `TERJADWAL`: semua boleh diubah. `BERLANGSUNG`: `mulaiPada` beku, `berakhirPada` hanya boleh digeser **maju**, kategori tidak boleh diganti. `SELESAI`: hanya `judul`/`deskripsi`. Status dihitung dari tanggal **tersimpan**, bukan tanggal yang diajukan.
2. **Tidak ada penarikan suara.** Boleh ganti nama pilihan sampai tutup, tidak boleh mengosongkan. Nol baris `VotingSuara` berarti benar-benar belum memilih.
3. **Panel partisipasi per kategori** untuk SUPERADMIN ("sudah 2 dari 3" + nomor WA). Pengingat dikirim manual; tidak ada blast WhatsApp di iterasi ini.
4. **Daftar kandidat beku total.** Kandidat yang akunnya dinonaktifkan tetap bisa dipilih dan tetap bisa menang; UI hanya memberi badge "nonaktif".
5. **Hapus voting hanya selagi `TERJADWAL`.** Setelah itu event jadi arsip permanen.
6. **Kategori wajib ≥2 kandidat.** Kategori berkandidat tunggal membocorkan isi suara lewat panel partisipasi.

### Fakta terverifikasi (jangan diragukan, jangan diperiksa ulang)

- `deleteMany.where` dan `groupBy.where` menerima filter relasi (`src/generated/prisma/models/ForumVote.ts:139,1574`). Karena itu `VotingSuara` tidak menyimpan `kategoriId`.
- `groupBy.by` **hanya** menerima field skalar model itu sendiri (`src/generated/prisma/internal/prismaNamespace.ts:1940`). Perolehan suara boleh `groupBy(["kandidatId"])`; partisipasi per kategori **harus** diagregasi di JS.
- Kernel yang dipakai: `ok`/`err`/`isOk`/`isErr`/`Result` dari `@/shared-kernel/result`; `ValidationError`/`NotFoundError`/`AuthorizationError`/`DomainError` dari `@/core/errors`; `Actor` (`{ id, role, bidangId, roles?, name? }`) dari `@/core/auth/Actor`.

## File Structure

**Core** (framework-free)
- `src/core/entities/Voting.ts` — entity event, invariant judul + urutan waktu
- `src/core/entities/VotingKategori.ts` — entity kategori, invariant label + min/max
- `src/core/use-cases/voting/voting-status.ts` — fungsi murni `votingStatus()`, satu-satunya sumber kebenaran status
- `src/core/repositories/IVotingRepository.ts` — interface + seluruh DTO/read-model
- `src/core/use-cases/voting/{CreateVoting,UpdateVoting,DeleteVoting,ListVoting,GetVoting,CastBallot,GetVotingParticipation}.ts`

**Infrastructure**
- `src/infrastructure/database/repositories/PrismaVotingRepository.ts`

**Application / adapters**
- `src/shared/validations/voting.validation.ts`
- `src/application/composition/voting.ts`
- `src/app/api/v1/voting/route.ts`, `[id]/route.ts`, `[id]/kategori/[kategoriId]/suara/route.ts`, `[id]/partisipasi/route.ts`

**Presentation**
- `src/presentation/hooks/use-voting.ts`
- `src/app/(app)/voting/{page.tsx,voting-list.tsx,voting-form-drawer.tsx}`
- `src/app/(app)/voting/[id]/{page.tsx,voting-detail.tsx,partisipasi-panel.tsx}`
- Modifikasi: `src/application/rbac/nav.ts`, `src/application/rbac/nav-icons.ts`, `src/presentation/components/icon.tsx`

**Schema**
- `prisma/schema.prisma` (tambah blok Voting + 2 relasi balik di `User`)
- `prisma/migrations/20260810000000_voting/migration.sql`

**Tests**
- `tests/voting-status.test.ts`, `tests/voting-use-cases.test.ts`, `tests/voting-validation.test.ts`, `tests/voting-api.test.ts`

---

## Tahap 1 — Schema & migration

### Task 1: Empat model Prisma + migration

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20260810000000_voting/migration.sql`

**Interfaces:**
- Consumes: nothing
- Produces: model Prisma `Voting`, `VotingKategori`, `VotingKandidat`, `VotingSuara`; delegate `prisma.voting`, `prisma.votingKategori`, `prisma.votingKandidat`, `prisma.votingSuara`; tipe baris `Voting`/`VotingKategori` dari `@/generated/prisma/client`.

- [ ] **Step 1: Tambah blok model di `prisma/schema.prisma`**

Tempel di akhir file, setelah `model MenaraSyncState`:

```prisma
// ─── Voting ───────────────────────────────────────────────────────────────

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
// surat suara pemilih di kategori ini. Minimal 2 kandidat — kategori
// berkandidat tunggal membocorkan isi suara lewat panel partisipasi.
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

- [ ] **Step 2: Tambah dua relasi balik di `model User`**

Di `prisma/schema.prisma`, di dalam `model User`, sisipkan tepat setelah baris `waNotifications  WaNotification[]`:

```prisma
  votingKandidat   VotingKandidat[] @relation("VotingKandidat")
  votingSuara      VotingSuara[]    @relation("VotingPemilih")
```

- [ ] **Step 3: Tulis migration**

Buat `prisma/migrations/20260810000000_voting/migration.sql`:

```sql
-- Migration: voting
-- Fitur voting pegawai: event on-demand, kategori per event, kandidat beku,
-- satu baris suara per (pemilih, kandidat).

-- CreateTable Voting
CREATE TABLE "Voting" (
    "id" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "deskripsi" TEXT,
    "mulaiPada" TIMESTAMP(3) NOT NULL,
    "berakhirPada" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Voting_pkey" PRIMARY KEY ("id")
);

-- CreateTable VotingKategori
CREATE TABLE "VotingKategori" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "deskripsi" TEXT,
    "minPilih" INTEGER NOT NULL DEFAULT 1,
    "maxPilih" INTEGER NOT NULL DEFAULT 1,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "votingId" TEXT NOT NULL,

    CONSTRAINT "VotingKategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable VotingKandidat
CREATE TABLE "VotingKandidat" (
    "id" TEXT NOT NULL,
    "kategoriId" TEXT NOT NULL,
    "pegawaiId" TEXT NOT NULL,

    CONSTRAINT "VotingKandidat_pkey" PRIMARY KEY ("id")
);

-- CreateTable VotingSuara
CREATE TABLE "VotingSuara" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pemilihId" TEXT NOT NULL,
    "kandidatId" TEXT NOT NULL,

    CONSTRAINT "VotingSuara_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Voting_mulaiPada_idx" ON "Voting"("mulaiPada");
CREATE INDEX "VotingKategori_votingId_idx" ON "VotingKategori"("votingId");
CREATE UNIQUE INDEX "VotingKandidat_kategoriId_pegawaiId_key" ON "VotingKandidat"("kategoriId", "pegawaiId");
CREATE INDEX "VotingKandidat_kategoriId_idx" ON "VotingKandidat"("kategoriId");
CREATE INDEX "VotingKandidat_pegawaiId_idx" ON "VotingKandidat"("pegawaiId");
CREATE UNIQUE INDEX "VotingSuara_pemilihId_kandidatId_key" ON "VotingSuara"("pemilihId", "kandidatId");
CREATE INDEX "VotingSuara_kandidatId_idx" ON "VotingSuara"("kandidatId");

-- AddForeignKey
ALTER TABLE "VotingKategori" ADD CONSTRAINT "VotingKategori_votingId_fkey" FOREIGN KEY ("votingId") REFERENCES "Voting"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VotingKandidat" ADD CONSTRAINT "VotingKandidat_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "VotingKategori"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VotingKandidat" ADD CONSTRAINT "VotingKandidat_pegawaiId_fkey" FOREIGN KEY ("pegawaiId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "VotingSuara" ADD CONSTRAINT "VotingSuara_pemilihId_fkey" FOREIGN KEY ("pemilihId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VotingSuara" ADD CONSTRAINT "VotingSuara_kandidatId_fkey" FOREIGN KEY ("kandidatId") REFERENCES "VotingKandidat"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

- [ ] **Step 4: Generate client dan terapkan migration**

Run: `pnpm db:generate`
Expected: selesai tanpa error, `src/generated/prisma/models/Voting.ts` muncul.

Run: `pnpm db:migrate`
Expected: Prisma melaporkan migration `20260810000000_voting` diterapkan. Kalau Prisma menawarkan membuat migration baru karena drift, **batalkan** dan periksa selisih schema — jangan biarkan Prisma menimpa file migration yang ditulis tangan.

- [ ] **Step 5: Pastikan tidak ada yang rusak**

Run: `pnpm type-check`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add prisma/schema.prisma prisma/migrations/20260810000000_voting/migration.sql
git commit -m "feat(voting): tambah skema Voting, kategori, kandidat, dan suara"
```

---

## Tahap 2 — Core

### Task 2: `votingStatus()`

**Files:**
- Create: `src/core/use-cases/voting/voting-status.ts`
- Test: `tests/voting-status.test.ts`

**Interfaces:**
- Consumes: nothing
- Produces: `export type VotingStatus = "TERJADWAL" | "BERLANGSUNG" | "SELESAI"` dan `export function votingStatus(mulai: Date, berakhir: Date, now: Date): VotingStatus`

- [ ] **Step 1: Tulis test yang gagal**

Buat `tests/voting-status.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { votingStatus } from "@/core/use-cases/voting/voting-status";

const mulai = new Date("2026-08-01T00:00:00.000Z");
const berakhir = new Date("2026-08-31T00:00:00.000Z");

describe("votingStatus", () => {
  it("sebelum mulai → TERJADWAL", () => {
    expect(votingStatus(mulai, berakhir, new Date("2026-07-31T23:59:59.999Z"))).toBe("TERJADWAL");
  });

  it("tepat pada detik mulai → BERLANGSUNG", () => {
    expect(votingStatus(mulai, berakhir, mulai)).toBe("BERLANGSUNG");
  });

  it("di tengah rentang → BERLANGSUNG", () => {
    expect(votingStatus(mulai, berakhir, new Date("2026-08-15T12:00:00.000Z"))).toBe("BERLANGSUNG");
  });

  it("tepat pada detik berakhir → SELESAI", () => {
    expect(votingStatus(mulai, berakhir, berakhir)).toBe("SELESAI");
  });

  it("setelah berakhir → SELESAI", () => {
    expect(votingStatus(mulai, berakhir, new Date("2026-09-01T00:00:00.000Z"))).toBe("SELESAI");
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-status.test.ts`
Expected: FAIL — `Failed to resolve import "@/core/use-cases/voting/voting-status"`.

- [ ] **Step 3: Implementasi minimal**

Buat `src/core/use-cases/voting/voting-status.ts`:

```ts
// Status event voting. Sengaja turunan waktu, bukan kolom tersimpan: tidak ada
// job terjadwal yang bisa macet dan tidak ada baris status yang bisa basi.
// Ini satu-satunya sumber kebenaran status — route dan UI menerimanya dari API.
export type VotingStatus = "TERJADWAL" | "BERLANGSUNG" | "SELESAI";

/**
 * Batas ditetapkan eksplisit: voting dibuka tepat pada detik `mulai` dan
 * tertutup tepat pada detik `berakhir`.
 */
export function votingStatus(mulai: Date, berakhir: Date, now: Date): VotingStatus {
  if (now.getTime() < mulai.getTime()) return "TERJADWAL";
  if (now.getTime() < berakhir.getTime()) return "BERLANGSUNG";
  return "SELESAI";
}
```

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `pnpm test tests/voting-status.test.ts`
Expected: PASS, 5 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/use-cases/voting/voting-status.ts tests/voting-status.test.ts
git commit -m "feat(voting): fungsi murni votingStatus turunan waktu"
```

---

### Task 3: Entity `Voting` dan `VotingKategori`

**Files:**
- Create: `src/core/entities/Voting.ts`, `src/core/entities/VotingKategori.ts`
- Test: `tests/voting-entity.test.ts`

**Interfaces:**
- Consumes: `ValidationError` dari `@/core/errors`
- Produces: `Voting` (props `{ id, judul, deskripsi, mulaiPada, berakhirPada, createdAt, updatedAt }`, `Voting.create()`, `.update(patch)`, `.toJSON()`, getter `id`/`judul`/`mulaiPada`/`berakhirPada`) dan `VotingKategori` (props `{ id, label, deskripsi, minPilih, maxPilih, urutan, votingId }`, `VotingKategori.create()`, `.toJSON()`)

- [ ] **Step 1: Tulis test yang gagal**

Buat `tests/voting-entity.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { Voting } from "@/core/entities/Voting";
import { VotingKategori } from "@/core/entities/VotingKategori";

const props = {
  id: "v-1",
  judul: "Penghargaan Triwulan III",
  deskripsi: null,
  mulaiPada: new Date("2026-08-01T00:00:00.000Z"),
  berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
  createdAt: new Date("2026-07-01T00:00:00.000Z"),
  updatedAt: new Date("2026-07-01T00:00:00.000Z"),
};

describe("Voting", () => {
  it("membuat entity yang sah", () => {
    expect(Voting.create(props).judul).toBe("Penghargaan Triwulan III");
  });

  it("judul kosong ditolak", () => {
    expect(() => Voting.create({ ...props, judul: "   " })).toThrow(/judul/i);
  });

  it("berakhirPada sebelum mulaiPada ditolak", () => {
    expect(() =>
      Voting.create({ ...props, berakhirPada: new Date("2026-07-01T00:00:00.000Z") }),
    ).toThrow(/setelah/i);
  });

  it("update mengembalikan instance baru dan tidak memutasi yang lama", () => {
    const asli = Voting.create(props);
    const baru = asli.update({ judul: "Judul Baru" });
    expect(baru).not.toBe(asli);
    expect(asli.judul).toBe("Penghargaan Triwulan III");
    expect(baru.judul).toBe("Judul Baru");
  });
});

const kategoriProps = {
  id: "k-1",
  label: "Pegawai Terbaik",
  deskripsi: null,
  minPilih: 1,
  maxPilih: 1,
  urutan: 0,
  votingId: "v-1",
};

describe("VotingKategori", () => {
  it("membuat entity yang sah", () => {
    expect(VotingKategori.create(kategoriProps).label).toBe("Pegawai Terbaik");
  });

  it("label kosong ditolak", () => {
    expect(() => VotingKategori.create({ ...kategoriProps, label: " " })).toThrow(/label/i);
  });

  it("minPilih di bawah 1 ditolak", () => {
    expect(() => VotingKategori.create({ ...kategoriProps, minPilih: 0 })).toThrow(/minimal/i);
  });

  it("maxPilih lebih kecil dari minPilih ditolak", () => {
    expect(() =>
      VotingKategori.create({ ...kategoriProps, minPilih: 3, maxPilih: 2 }),
    ).toThrow(/maksimal/i);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-entity.test.ts`
Expected: FAIL — modul `@/core/entities/Voting` tidak ditemukan.

- [ ] **Step 3: Implementasi `Voting`**

Buat `src/core/entities/Voting.ts`:

```ts
import { ValidationError } from "@/core/errors";

// Voting — event penghargaan pegawai yang dibuka on-demand. Status tidak
// disimpan di sini: ia turunan mulaiPada/berakhirPada, lihat voting-status.ts.

export type VotingProps = {
  id: string;
  judul: string;
  deskripsi: string | null;
  mulaiPada: Date;
  berakhirPada: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type VotingMutableProps = Omit<VotingProps, "id" | "createdAt" | "updatedAt">;

export class Voting {
  private constructor(private readonly props: VotingProps) {}

  static create(props: VotingProps): Voting {
    const entity = new Voting(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.judul.trim()) throw new ValidationError("Judul voting wajib diisi.");
    if (this.props.berakhirPada.getTime() <= this.props.mulaiPada.getTime()) {
      throw new ValidationError("Waktu berakhir harus setelah waktu mulai.");
    }
  }

  get id(): string {
    return this.props.id;
  }
  get judul(): string {
    return this.props.judul;
  }
  get deskripsi(): string | null {
    return this.props.deskripsi;
  }
  get mulaiPada(): Date {
    return this.props.mulaiPada;
  }
  get berakhirPada(): Date {
    return this.props.berakhirPada;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  update(patch: Partial<VotingMutableProps>): Voting {
    return Voting.create({ ...this.props, ...patch, updatedAt: new Date() });
  }

  toJSON(): VotingProps {
    return { ...this.props };
  }
}
```

- [ ] **Step 4: Implementasi `VotingKategori`**

Buat `src/core/entities/VotingKategori.ts`:

```ts
import { ValidationError } from "@/core/errors";

// VotingKategori — kategori penghargaan milik satu event. minPilih..maxPilih
// membatasi ukuran surat suara pemilih di kategori ini.

export type VotingKategoriProps = {
  id: string;
  label: string;
  deskripsi: string | null;
  minPilih: number;
  maxPilih: number;
  urutan: number;
  votingId: string;
};

export class VotingKategori {
  private constructor(private readonly props: VotingKategoriProps) {}

  static create(props: VotingKategoriProps): VotingKategori {
    const entity = new VotingKategori(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.label.trim()) throw new ValidationError("Label kategori wajib diisi.");
    if (this.props.minPilih < 1) {
      throw new ValidationError("Jumlah pilihan minimal harus 1 atau lebih.");
    }
    if (this.props.maxPilih < this.props.minPilih) {
      throw new ValidationError(
        "Jumlah pilihan maksimal tidak boleh kurang dari jumlah minimal.",
      );
    }
  }

  get id(): string {
    return this.props.id;
  }
  get label(): string {
    return this.props.label;
  }
  get minPilih(): number {
    return this.props.minPilih;
  }
  get maxPilih(): number {
    return this.props.maxPilih;
  }
  get votingId(): string {
    return this.props.votingId;
  }

  toJSON(): VotingKategoriProps {
    return { ...this.props };
  }
}
```

- [ ] **Step 5: Jalankan test, pastikan lulus**

Run: `pnpm test tests/voting-entity.test.ts`
Expected: PASS, 8 test.

- [ ] **Step 6: Commit**

```bash
git add src/core/entities/Voting.ts src/core/entities/VotingKategori.ts tests/voting-entity.test.ts
git commit -m "feat(voting): entity Voting dan VotingKategori dengan invariant"
```

---

### Task 4: Repository interface + DTO

**Files:**
- Create: `src/core/repositories/IVotingRepository.ts`

**Interfaces:**
- Consumes: `Voting` (Task 3), `VotingStatus` (Task 2)
- Produces: seluruh tipe di bawah plus `IVotingRepository`. Semua task berikutnya mengimpor dari file ini.

Task ini tidak punya test sendiri — ia murni deklarasi tipe, diverifikasi oleh `pnpm type-check` dan oleh task-task yang memakainya.

- [ ] **Step 1: Tulis file interface**

Buat `src/core/repositories/IVotingRepository.ts`:

```ts
import type { Voting } from "@/core/entities/Voting";
import type { VotingStatus } from "@/core/use-cases/voting/voting-status";

export type CreateVotingKategoriDTO = {
  label: string;
  deskripsi: string | null;
  minPilih: number;
  maxPilih: number;
  urutan: number;
  /** userId pegawai. Minimal 2 — kategori berkandidat tunggal membocorkan suara. */
  kandidatIds: string[];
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
  /** Bila ada, mengganti seluruh kategori. Hanya sah selagi TERJADWAL. */
  kategori?: CreateVotingKategoriDTO[];
};

/** Proyeksi ringkas untuk CastBallot — cukup untuk semua pemeriksaannya. */
export type VotingKategoriContext = {
  id: string;
  votingId: string;
  minPilih: number;
  maxPilih: number;
  mulaiPada: Date;
  berakhirPada: Date;
  /** id VotingKandidat, bukan userId. */
  kandidatIds: string[];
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
  /** Akun pegawai sudah dinonaktifkan. Murni penanda UI — ia tetap bisa dipilih. */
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
  /** id VotingKandidat yang dipilih viewer. */
  pilihanSaya: string[];
  /** Hanya terisi saat status SELESAI — disaring oleh GetVoting. */
  hasil?: HasilKandidat[];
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
  sudah: number;
  kategoriBelum: string[];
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

- [ ] **Step 2: Verifikasi tipe**

Run: `pnpm type-check`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/core/repositories/IVotingRepository.ts
git commit -m "feat(voting): interface repository dan DTO"
```

---

### Task 5: `CreateVoting`

**Files:**
- Create: `src/core/use-cases/voting/CreateVoting.ts`
- Test: `tests/voting-use-cases.test.ts`

**Interfaces:**
- Consumes: `IVotingRepository`, `CreateVotingDTO` (Task 4); `ValidationError` (`@/core/errors`); `ok`/`err`/`Result` (`@/shared-kernel/result`)
- Produces: `class CreateVoting { constructor(repo: IVotingRepository, now?: () => Date); execute(data: CreateVotingDTO): Promise<Result<Voting, DomainError>> }`

- [ ] **Step 1: Tulis test yang gagal**

Buat `tests/voting-use-cases.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";

import { Voting } from "@/core/entities/Voting";
import type { CreateVotingDTO, IVotingRepository } from "@/core/repositories/IVotingRepository";
import { CreateVoting } from "@/core/use-cases/voting/CreateVoting";
import { isErr, isOk } from "@/shared-kernel/result";

const NOW = new Date("2026-08-10T00:00:00.000Z");
const now = () => NOW;

function makeVoting(over: Partial<Parameters<typeof Voting.create>[0]> = {}): Voting {
  return Voting.create({
    id: "v-1",
    judul: "Penghargaan Triwulan III",
    deskripsi: null,
    mulaiPada: new Date("2026-08-01T00:00:00.000Z"),
    berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
    createdAt: NOW,
    updatedAt: NOW,
    ...over,
  });
}

function createDTO(over: Partial<CreateVotingDTO> = {}): CreateVotingDTO {
  return {
    judul: "Penghargaan Triwulan III",
    deskripsi: null,
    mulaiPada: new Date("2026-08-20T00:00:00.000Z"),
    berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
    kategori: [
      {
        label: "Pegawai Terbaik",
        deskripsi: null,
        minPilih: 1,
        maxPilih: 1,
        urutan: 0,
        kandidatIds: ["u-1", "u-2"],
      },
    ],
    ...over,
  };
}

describe("CreateVoting", () => {
  it("kategori berkandidat kurang dari 2 ditolak", async () => {
    const res = await new CreateVoting({} as IVotingRepository, now).execute(
      createDTO({
        kategori: [
          {
            label: "Pegawai Terbaik",
            deskripsi: null,
            minPilih: 1,
            maxPilih: 1,
            urutan: 0,
            kandidatIds: ["u-1"],
          },
        ],
      }),
    );
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("maxPilih melebihi jumlah kandidat ditolak", async () => {
    const res = await new CreateVoting({} as IVotingRepository, now).execute(
      createDTO({
        kategori: [
          {
            label: "Pegawai Terbaik",
            deskripsi: null,
            minPilih: 1,
            maxPilih: 5,
            urutan: 0,
            kandidatIds: ["u-1", "u-2"],
          },
        ],
      }),
    );
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("berakhirPada yang sudah lewat ditolak", async () => {
    const res = await new CreateVoting({} as IVotingRepository, now).execute(
      createDTO({
        mulaiPada: new Date("2026-07-01T00:00:00.000Z"),
        berakhirPada: new Date("2026-08-01T00:00:00.000Z"),
      }),
    );
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("jalur sukses meneruskan DTO ke repository", async () => {
    const create = vi.fn(async () => makeVoting());
    const res = await new CreateVoting({ create } as unknown as IVotingRepository, now).execute(
      createDTO(),
    );
    expect(isOk(res)).toBe(true);
    expect(create).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: FAIL — modul `@/core/use-cases/voting/CreateVoting` tidak ditemukan.

- [ ] **Step 3: Implementasi**

Buat `src/core/use-cases/voting/CreateVoting.ts`:

```ts
import type { Voting } from "@/core/entities/Voting";
import { ValidationError, type DomainError } from "@/core/errors";
import type {
  CreateVotingDTO,
  IVotingRepository,
} from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class CreateVoting {
  constructor(
    private readonly repo: IVotingRepository,
    /** Injectable untuk pengujian deterministik. */
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(data: CreateVotingDTO): Promise<Result<Voting, DomainError>> {
    if (data.berakhirPada.getTime() <= data.mulaiPada.getTime()) {
      return err(new ValidationError("Waktu berakhir harus setelah waktu mulai."));
    }
    if (data.berakhirPada.getTime() <= this.now().getTime()) {
      return err(new ValidationError("Waktu berakhir sudah lewat."));
    }

    for (const k of data.kategori) {
      // Kategori berkandidat tunggal membocorkan isi suara lewat panel
      // partisipasi: "sudah memilih di kategori X" = "memilih satu-satunya
      // kandidat". Dua kandidat adalah batas terkecil yang aman.
      if (k.kandidatIds.length < 2) {
        return err(
          new ValidationError(`Kategori "${k.label}" harus punya minimal 2 kandidat.`),
        );
      }
      if (new Set(k.kandidatIds).size !== k.kandidatIds.length) {
        return err(new ValidationError(`Kategori "${k.label}" memuat kandidat ganda.`));
      }
      if (k.maxPilih > k.kandidatIds.length) {
        return err(
          new ValidationError(
            `Kategori "${k.label}" hanya punya ${k.kandidatIds.length} kandidat, tidak bisa memilih ${k.maxPilih}.`,
          ),
        );
      }
    }

    return ok(await this.repo.create(data));
  }
}
```

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: PASS, 4 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/use-cases/voting/CreateVoting.ts tests/voting-use-cases.test.ts
git commit -m "feat(voting): use case CreateVoting dengan validasi silang kandidat"
```

---

### Task 6: `UpdateVoting` — kunci waktu bertahap

Task paling rawan di rencana ini. Bacalah keputusan 1 di Global Constraints sekali lagi sebelum menulis kode.

**Files:**
- Create: `src/core/use-cases/voting/UpdateVoting.ts`
- Modify: `tests/voting-use-cases.test.ts`

**Interfaces:**
- Consumes: `IVotingRepository`, `UpdateVotingDTO` (Task 4); `votingStatus` (Task 2)
- Produces: `class UpdateVoting { constructor(repo: IVotingRepository, now?: () => Date); execute(id: string, data: UpdateVotingDTO): Promise<Result<Voting, DomainError>> }`

- [ ] **Step 1: Tambahkan test yang gagal**

Tambahkan ke bagian atas `tests/voting-use-cases.test.ts` (impor):

```ts
import { UpdateVoting } from "@/core/use-cases/voting/UpdateVoting";
```

Lalu tempel blok berikut di akhir file:

```ts
// Voting yang sedang BERLANGSUNG pada NOW (1 Agt → 31 Agt, sekarang 10 Agt).
const berlangsung = () => makeVoting();
// Voting yang sudah SELESAI pada NOW.
const selesai = () =>
  makeVoting({
    mulaiPada: new Date("2026-06-01T00:00:00.000Z"),
    berakhirPada: new Date("2026-06-30T00:00:00.000Z"),
  });
// Voting yang belum mulai pada NOW.
const terjadwal = () =>
  makeVoting({
    mulaiPada: new Date("2026-09-01T00:00:00.000Z"),
    berakhirPada: new Date("2026-09-30T00:00:00.000Z"),
  });

function repoWith(voting: Voting) {
  return {
    findById: async () => voting,
    update: vi.fn(async () => voting),
    replaceKategori: vi.fn(async () => undefined),
  } as unknown as IVotingRepository;
}

describe("UpdateVoting", () => {
  it("voting tidak ada → NOT_FOUND", async () => {
    const res = await new UpdateVoting(
      { findById: async () => null } as unknown as IVotingRepository,
      now,
    ).execute("v-x", { judul: "Baru" });
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("BERLANGSUNG: ubah mulaiPada ditolak", async () => {
    const res = await new UpdateVoting(repoWith(berlangsung()), now).execute("v-1", {
      mulaiPada: new Date("2026-08-05T00:00:00.000Z"),
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("BERLANGSUNG: mundurkan berakhirPada ditolak", async () => {
    const res = await new UpdateVoting(repoWith(berlangsung()), now).execute("v-1", {
      berakhirPada: new Date("2026-08-20T00:00:00.000Z"),
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("BERLANGSUNG: perpanjang berakhirPada diterima", async () => {
    const res = await new UpdateVoting(repoWith(berlangsung()), now).execute("v-1", {
      berakhirPada: new Date("2026-09-15T00:00:00.000Z"),
    });
    expect(isOk(res)).toBe(true);
  });

  it("BERLANGSUNG: ganti kategori ditolak", async () => {
    const res = await new UpdateVoting(repoWith(berlangsung()), now).execute("v-1", {
      kategori: [],
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("SELESAI: judul boleh diubah", async () => {
    const res = await new UpdateVoting(repoWith(selesai()), now).execute("v-1", {
      judul: "Judul Arsip",
    });
    expect(isOk(res)).toBe(true);
  });

  it("SELESAI: ubah waktu ditolak", async () => {
    const res = await new UpdateVoting(repoWith(selesai()), now).execute("v-1", {
      berakhirPada: new Date("2026-12-31T00:00:00.000Z"),
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("TERJADWAL: waktu dan kategori boleh diubah", async () => {
    const repo = repoWith(terjadwal());
    const res = await new UpdateVoting(repo, now).execute("v-1", {
      mulaiPada: new Date("2026-09-05T00:00:00.000Z"),
      kategori: [
        {
          label: "Pegawai Terdisiplin",
          deskripsi: null,
          minPilih: 1,
          maxPilih: 1,
          urutan: 0,
          kandidatIds: ["u-1", "u-2"],
        },
      ],
    });
    expect(isOk(res)).toBe(true);
    expect(repo.replaceKategori).toHaveBeenCalledOnce();
  });

  it("kunci tidak bisa dilewati dengan mengirim tanggal yang membuat status tampak TERJADWAL", async () => {
    // Voting sedang BERLANGSUNG. Payload mencoba memundurkan mulaiPada ke masa
    // depan sekaligus mengganti kategori — kalau status dihitung dari tanggal
    // yang diajukan, ini akan lolos dan menghapus semua suara lewat cascade.
    const repo = repoWith(berlangsung());
    const res = await new UpdateVoting(repo, now).execute("v-1", {
      mulaiPada: new Date("2026-12-01T00:00:00.000Z"),
      berakhirPada: new Date("2026-12-31T00:00:00.000Z"),
      kategori: [],
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    expect(repo.replaceKategori).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: FAIL — modul `@/core/use-cases/voting/UpdateVoting` tidak ditemukan.

- [ ] **Step 3: Implementasi**

Buat `src/core/use-cases/voting/UpdateVoting.ts`:

```ts
import type { Voting } from "@/core/entities/Voting";
import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type {
  IVotingRepository,
  UpdateVotingDTO,
} from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Kunci waktu bertahap. Status adalah turunan waktu, dan waktu bisa diedit —
 * jadi status WAJIB dihitung dari tanggal yang TERSIMPAN, bukan dari tanggal
 * yang sedang diajukan. Kalau tidak, admin bisa melewati seluruh kunci hanya
 * dengan mengirim tanggal yang membuat statusnya tampak TERJADWAL, lalu
 * mengganti kategori dan menghapus semua suara yang sudah masuk lewat cascade.
 */
export class UpdateVoting {
  constructor(
    private readonly repo: IVotingRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(id: string, data: UpdateVotingDTO): Promise<Result<Voting, DomainError>> {
    const voting = await this.repo.findById(id);
    if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

    const status = votingStatus(voting.mulaiPada, voting.berakhirPada, this.now());
    const ubahWaktu = data.mulaiPada !== undefined || data.berakhirPada !== undefined;

    if (status === "SELESAI") {
      if (ubahWaktu || data.kategori !== undefined) {
        return err(
          new ValidationError(
            "Voting sudah selesai; hanya judul dan deskripsi yang bisa diubah.",
          ),
        );
      }
    }

    if (status === "BERLANGSUNG") {
      if (data.mulaiPada !== undefined) {
        return err(
          new ValidationError("Voting sudah berjalan; waktu mulai tidak bisa diubah."),
        );
      }
      if (data.kategori !== undefined) {
        return err(
          new ValidationError(
            "Voting sudah berjalan; kategori dan kandidat tidak bisa diubah.",
          ),
        );
      }
      if (
        data.berakhirPada !== undefined &&
        data.berakhirPada.getTime() <= voting.berakhirPada.getTime()
      ) {
        return err(
          new ValidationError("Waktu berakhir hanya bisa diperpanjang, tidak dimajukan."),
        );
      }
    }

    const mulaiPada = data.mulaiPada ?? voting.mulaiPada;
    const berakhirPada = data.berakhirPada ?? voting.berakhirPada;
    if (berakhirPada.getTime() <= mulaiPada.getTime()) {
      return err(new ValidationError("Waktu berakhir harus setelah waktu mulai."));
    }

    const { kategori, ...scalar } = data;
    const updated = await this.repo.update(id, scalar);
    if (kategori !== undefined) await this.repo.replaceKategori(id, kategori);

    return ok(updated);
  }
}
```

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: PASS, 13 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/use-cases/voting/UpdateVoting.ts tests/voting-use-cases.test.ts
git commit -m "feat(voting): UpdateVoting dengan kunci waktu bertahap per status"
```

---

### Task 7: `DeleteVoting`

**Files:**
- Create: `src/core/use-cases/voting/DeleteVoting.ts`
- Modify: `tests/voting-use-cases.test.ts`

**Interfaces:**
- Consumes: `IVotingRepository` (Task 4), `votingStatus` (Task 2)
- Produces: `class DeleteVoting { constructor(repo: IVotingRepository, now?: () => Date); execute(id: string): Promise<Result<void, DomainError>> }`

- [ ] **Step 1: Tambahkan test yang gagal**

Tambahkan impor di `tests/voting-use-cases.test.ts`:

```ts
import { DeleteVoting } from "@/core/use-cases/voting/DeleteVoting";
```

Tempel di akhir file:

```ts
describe("DeleteVoting", () => {
  it("TERJADWAL: dihapus", async () => {
    const del = vi.fn(async () => undefined);
    const repo = { findById: async () => terjadwal(), delete: del } as unknown as IVotingRepository;
    const res = await new DeleteVoting(repo, now).execute("v-1");
    expect(isOk(res)).toBe(true);
    expect(del).toHaveBeenCalledOnce();
  });

  it("BERLANGSUNG: ditolak dan repository tidak disentuh", async () => {
    const del = vi.fn(async () => undefined);
    const repo = { findById: async () => berlangsung(), delete: del } as unknown as IVotingRepository;
    const res = await new DeleteVoting(repo, now).execute("v-1");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    expect(del).not.toHaveBeenCalled();
  });

  it("SELESAI: ditolak — arsip permanen", async () => {
    const del = vi.fn(async () => undefined);
    const repo = { findById: async () => selesai(), delete: del } as unknown as IVotingRepository;
    const res = await new DeleteVoting(repo, now).execute("v-1");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    expect(del).not.toHaveBeenCalled();
  });

  it("voting tidak ada → NOT_FOUND", async () => {
    const repo = { findById: async () => null } as unknown as IVotingRepository;
    const res = await new DeleteVoting(repo, now).execute("v-x");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: FAIL — modul `DeleteVoting` tidak ditemukan.

- [ ] **Step 3: Implementasi**

Buat `src/core/use-cases/voting/DeleteVoting.ts`:

```ts
import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Penghapusan mengandalkan cascade Prisma, jadi satu klik pada event yang sudah
 * berjalan akan melenyapkan kategori, kandidat, seluruh suara, dan hasilnya
 * secara permanen. Karena itu hapus hanya sah selagi TERJADWAL — saat belum ada
 * satu pun suara yang bisa hilang.
 */
export class DeleteVoting {
  constructor(
    private readonly repo: IVotingRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(id: string): Promise<Result<void, DomainError>> {
    const voting = await this.repo.findById(id);
    if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

    const status = votingStatus(voting.mulaiPada, voting.berakhirPada, this.now());
    if (status !== "TERJADWAL") {
      return err(
        new ValidationError(
          "Voting yang sudah berjalan atau selesai tidak bisa dihapus; datanya arsip permanen.",
        ),
      );
    }

    await this.repo.delete(id);
    return ok(undefined);
  }
}
```

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: PASS, 17 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/use-cases/voting/DeleteVoting.ts tests/voting-use-cases.test.ts
git commit -m "feat(voting): DeleteVoting hanya sah selagi TERJADWAL"
```

---

### Task 8: `CastBallot`

**Files:**
- Create: `src/core/use-cases/voting/CastBallot.ts`
- Modify: `tests/voting-use-cases.test.ts`

**Interfaces:**
- Consumes: `IVotingRepository`, `VotingKategoriContext` (Task 4), `votingStatus` (Task 2), `Actor` (`@/core/auth/Actor`)
- Produces: `class CastBallot { constructor(repo: IVotingRepository, now?: () => Date); execute(actor: Actor, kategoriId: string, kandidatIds: string[]): Promise<Result<void, DomainError>> }`

- [ ] **Step 1: Tambahkan test yang gagal**

Tambahkan impor di `tests/voting-use-cases.test.ts`:

```ts
import type { Actor } from "@/core/auth/Actor";
import type { VotingKategoriContext } from "@/core/repositories/IVotingRepository";
import { CastBallot } from "@/core/use-cases/voting/CastBallot";
```

Tempel di akhir file:

```ts
const actor: Actor = { id: "u-9", role: "PEGAWAI", bidangId: null };

function ctx(over: Partial<VotingKategoriContext> = {}): VotingKategoriContext {
  return {
    id: "k-1",
    votingId: "v-1",
    minPilih: 1,
    maxPilih: 2,
    mulaiPada: new Date("2026-08-01T00:00:00.000Z"),
    berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
    kandidatIds: ["c-1", "c-2", "c-3"],
    ...over,
  };
}

function ballotRepo(context: VotingKategoriContext | null, replace = vi.fn(async () => undefined)) {
  return {
    repo: {
      findKategoriContext: async () => context,
      replaceSuara: replace,
    } as unknown as IVotingRepository,
    replace,
  };
}

describe("CastBallot", () => {
  it("kategori tidak ada → NOT_FOUND", async () => {
    const { repo } = ballotRepo(null);
    const res = await new CastBallot(repo, now).execute(actor, "k-x", ["c-1"]);
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("voting belum dibuka → VALIDATION", async () => {
    const { repo } = ballotRepo(
      ctx({
        mulaiPada: new Date("2026-09-01T00:00:00.000Z"),
        berakhirPada: new Date("2026-09-30T00:00:00.000Z"),
      }),
    );
    const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1"]);
    expect(isErr(res) && res.error.message).toMatch(/belum dibuka/i);
  });

  it("voting sudah ditutup → VALIDATION", async () => {
    const { repo } = ballotRepo(
      ctx({
        mulaiPada: new Date("2026-06-01T00:00:00.000Z"),
        berakhirPada: new Date("2026-06-30T00:00:00.000Z"),
      }),
    );
    const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1"]);
    expect(isErr(res) && res.error.message).toMatch(/sudah ditutup/i);
  });

  it("kandidat bukan milik kategori ini → VALIDATION", async () => {
    const { repo } = ballotRepo(ctx());
    const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-99"]);
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("kandidat ganda → VALIDATION", async () => {
    const { repo } = ballotRepo(ctx());
    const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1", "c-1"]);
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("array kosong ditolak — tidak ada penarikan suara", async () => {
    const { repo, replace } = ballotRepo(ctx());
    const res = await new CastBallot(repo, now).execute(actor, "k-1", []);
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    expect(replace).not.toHaveBeenCalled();
  });

  it("di bawah minPilih → VALIDATION", async () => {
    const { repo } = ballotRepo(ctx({ minPilih: 2, maxPilih: 3 }));
    const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1"]);
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("di atas maxPilih → VALIDATION", async () => {
    const { repo } = ballotRepo(ctx({ minPilih: 1, maxPilih: 2 }));
    const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1", "c-2", "c-3"]);
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("jalur sukses menulis surat suara", async () => {
    const { repo, replace } = ballotRepo(ctx());
    const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1", "c-2"]);
    expect(isOk(res)).toBe(true);
    expect(replace).toHaveBeenCalledWith("u-9", "k-1", ["c-1", "c-2"]);
  });

  it("mengganti pilihan meneruskan daftar baru apa adanya", async () => {
    const { repo, replace } = ballotRepo(ctx());
    await new CastBallot(repo, now).execute(actor, "k-1", ["c-3"]);
    expect(replace).toHaveBeenCalledWith("u-9", "k-1", ["c-3"]);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: FAIL — modul `CastBallot` tidak ditemukan.

- [ ] **Step 3: Implementasi**

Buat `src/core/use-cases/voting/CastBallot.ts`:

```ts
import type { Actor } from "@/core/auth/Actor";
import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Mengirim surat suara untuk satu kategori; selalu menggantikan surat suara
 * pemilih sebelumnya di kategori itu.
 *
 * Array kosong TIDAK diperlakukan khusus — ia gagal di pemeriksaan minPilih
 * seperti surat suara kurang lainnya. Konsekuensi yang disengaja: nol baris
 * VotingSuara berarti benar-benar belum memilih, tanpa kecuali. Itulah yang
 * membuat panel partisipasi selalu akurat, karena abstain yang disengaja tidak
 * mungkin menyamar sebagai lupa.
 *
 * Tidak ada larangan memilih diri sendiri — sesuai keputusan produk.
 */
export class CastBallot {
  constructor(
    private readonly repo: IVotingRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(
    actor: Actor,
    kategoriId: string,
    kandidatIds: string[],
  ): Promise<Result<void, DomainError>> {
    const ctx = await this.repo.findKategoriContext(kategoriId);
    if (!ctx) return err(new NotFoundError("Kategori voting tidak ditemukan."));

    const status = votingStatus(ctx.mulaiPada, ctx.berakhirPada, this.now());
    if (status === "TERJADWAL") return err(new ValidationError("Voting belum dibuka."));
    if (status === "SELESAI") return err(new ValidationError("Voting sudah ditutup."));

    if (new Set(kandidatIds).size !== kandidatIds.length) {
      return err(new ValidationError("Ada kandidat yang dipilih lebih dari sekali."));
    }

    const sah = new Set(ctx.kandidatIds);
    if (kandidatIds.some((id) => !sah.has(id))) {
      return err(new ValidationError("Ada kandidat yang bukan milik kategori ini."));
    }

    if (kandidatIds.length < ctx.minPilih || kandidatIds.length > ctx.maxPilih) {
      return err(new ValidationError(pesanJumlah(ctx.minPilih, ctx.maxPilih)));
    }

    await this.repo.replaceSuara(actor.id, kategoriId, kandidatIds);
    return ok(undefined);
  }
}

function pesanJumlah(min: number, max: number): string {
  if (min === max) return `Pilih tepat ${min} pegawai.`;
  return `Pilih ${min} sampai ${max} pegawai.`;
}
```

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: PASS, 27 test.

- [ ] **Step 5: Commit**

```bash
git add src/core/use-cases/voting/CastBallot.ts tests/voting-use-cases.test.ts
git commit -m "feat(voting): CastBallot dengan batas min/max dan tanpa penarikan suara"
```

---

### Task 9: `GetVoting`, `ListVoting`, `GetVotingParticipation`

**Files:**
- Create: `src/core/use-cases/voting/GetVoting.ts`, `src/core/use-cases/voting/ListVoting.ts`, `src/core/use-cases/voting/GetVotingParticipation.ts`
- Modify: `tests/voting-use-cases.test.ts`

**Interfaces:**
- Consumes: `IVotingRepository`, `VotingDetailDTO`, `VotingRingkasDTO`, `PartisipasiView` (Task 4); `Actor`
- Produces:
  - `class GetVoting { constructor(repo: IVotingRepository); execute(actor: Actor, id: string): Promise<Result<VotingDetailDTO, DomainError>> }`
  - `class ListVoting { constructor(repo: IVotingRepository); execute(): Promise<Result<VotingRingkasDTO[], DomainError>> }`
  - `class GetVotingParticipation { constructor(repo: IVotingRepository); execute(votingId: string): Promise<Result<PartisipasiView, DomainError>> }`

- [ ] **Step 1: Tambahkan test yang gagal**

Tambahkan impor di `tests/voting-use-cases.test.ts`:

```ts
import type { VotingDetailDTO } from "@/core/repositories/IVotingRepository";
import { GetVoting } from "@/core/use-cases/voting/GetVoting";
```

Tempel di akhir file:

```ts
function detail(status: VotingDetailDTO["status"]): VotingDetailDTO {
  return {
    id: "v-1",
    judul: "Penghargaan Triwulan III",
    deskripsi: null,
    mulaiPada: "2026-08-01T00:00:00.000Z",
    berakhirPada: "2026-08-31T00:00:00.000Z",
    status,
    kategori: [
      {
        id: "k-1",
        label: "Pegawai Terbaik",
        deskripsi: null,
        minPilih: 1,
        maxPilih: 1,
        urutan: 0,
        kandidat: [],
        pilihanSaya: [],
        hasil: [
          {
            id: "c-1",
            pegawaiId: "u-1",
            nama: "Andi",
            foto: null,
            unitKerja: null,
            aktif: true,
            suara: 3,
            pemenang: true,
          },
        ],
      },
    ],
  };
}

describe("GetVoting", () => {
  it("voting tidak ada → NOT_FOUND", async () => {
    const repo = { findDetail: async () => null } as unknown as IVotingRepository;
    const res = await new GetVoting(repo).execute(actor, "v-x");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("BERLANGSUNG: hasil dibuang", async () => {
    const repo = {
      findDetail: async () => detail("BERLANGSUNG"),
    } as unknown as IVotingRepository;
    const res = await new GetVoting(repo).execute(actor, "v-1");
    expect(isOk(res) && res.value.kategori[0].hasil).toBeUndefined();
  });

  it("TERJADWAL: hasil dibuang", async () => {
    const repo = {
      findDetail: async () => detail("TERJADWAL"),
    } as unknown as IVotingRepository;
    const res = await new GetVoting(repo).execute(actor, "v-1");
    expect(isOk(res) && res.value.kategori[0].hasil).toBeUndefined();
  });

  it("SELESAI: hasil diteruskan", async () => {
    const repo = {
      findDetail: async () => detail("SELESAI"),
    } as unknown as IVotingRepository;
    const res = await new GetVoting(repo).execute(actor, "v-1");
    expect(isOk(res) && res.value.kategori[0].hasil?.[0].pemenang).toBe(true);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: FAIL — modul `GetVoting` tidak ditemukan.

- [ ] **Step 3: Implementasi `GetVoting`**

Buat `src/core/use-cases/voting/GetVoting.ts`:

```ts
import type { Actor } from "@/core/auth/Actor";
import { NotFoundError, type DomainError } from "@/core/errors";
import type {
  IVotingRepository,
  VotingDetailDTO,
} from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Detail voting untuk satu pemilih. Perolehan suara hanya boleh keluar setelah
 * voting tutup — penyaringannya di sini, satu tempat yang teruji, bukan di UI.
 */
export class GetVoting {
  constructor(private readonly repo: IVotingRepository) {}

  async execute(actor: Actor, id: string): Promise<Result<VotingDetailDTO, DomainError>> {
    const detail = await this.repo.findDetail(id, actor.id);
    if (!detail) return err(new NotFoundError("Voting tidak ditemukan."));

    if (detail.status === "SELESAI") return ok(detail);

    return ok({
      ...detail,
      kategori: detail.kategori.map(({ hasil: _hasil, ...sisa }) => sisa),
    });
  }
}
```

- [ ] **Step 4: Implementasi `ListVoting`**

Buat `src/core/use-cases/voting/ListVoting.ts`:

```ts
import type { DomainError } from "@/core/errors";
import type {
  IVotingRepository,
  VotingRingkasDTO,
} from "@/core/repositories/IVotingRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListVoting {
  constructor(private readonly repo: IVotingRepository) {}

  async execute(): Promise<Result<VotingRingkasDTO[], DomainError>> {
    return ok(await this.repo.list());
  }
}
```

- [ ] **Step 5: Implementasi `GetVotingParticipation`**

Buat `src/core/use-cases/voting/GetVotingParticipation.ts`:

```ts
import { NotFoundError, type DomainError } from "@/core/errors";
import type {
  IVotingRepository,
  PartisipasiView,
} from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Pantauan partisipasi untuk SUPERADMIN: siapa sudah mengisi berapa kategori.
 * Tidak pernah membawa siapa memilih siapa. Otorisasi SUPERADMIN ditegakkan di
 * route, sama seperti modul feedback-kategori.
 */
export class GetVotingParticipation {
  constructor(private readonly repo: IVotingRepository) {}

  async execute(votingId: string): Promise<Result<PartisipasiView, DomainError>> {
    const voting = await this.repo.findById(votingId);
    if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

    return ok(await this.repo.partisipasi(votingId));
  }
}
```

- [ ] **Step 6: Jalankan seluruh test dan gate**

Run: `pnpm test tests/voting-use-cases.test.ts`
Expected: PASS, 31 test.

Run: `pnpm type-check`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/core/use-cases/voting/GetVoting.ts src/core/use-cases/voting/ListVoting.ts src/core/use-cases/voting/GetVotingParticipation.ts tests/voting-use-cases.test.ts
git commit -m "feat(voting): GetVoting, ListVoting, dan GetVotingParticipation"
```

---

## Tahap 3 — Infrastructure

### Task 10: `PrismaVotingRepository`

**Files:**
- Create: `src/infrastructure/database/repositories/PrismaVotingRepository.ts`

**Interfaces:**
- Consumes: `IVotingRepository` dan seluruh DTO (Task 4); `Voting` (Task 3); `votingStatus` (Task 2); `prisma` dari `@/infrastructure/database/prisma/client`
- Produces: `class PrismaVotingRepository implements IVotingRepository`

Repository ini diverifikasi lewat `pnpm type-check` dan telusur manual di Tahap 5 — repo ini tidak punya harness integration test untuk Prisma, jadi jangan mengarang satu.

- [ ] **Step 1: Tulis repository**

Buat `src/infrastructure/database/repositories/PrismaVotingRepository.ts`:

```ts
import type { Voting as PrismaVoting } from "@/generated/prisma/client";

import { Voting } from "@/core/entities/Voting";
import type {
  CreateVotingDTO,
  CreateVotingKategoriDTO,
  IVotingRepository,
  KandidatDTO,
  PartisipasiView,
  UpdateVotingDTO,
  VotingDetailDTO,
  VotingKategoriContext,
  VotingRingkasDTO,
} from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { prisma } from "@/infrastructure/database/prisma/client";

const kategoriCreateInput = (k: CreateVotingKategoriDTO) => ({
  label: k.label,
  deskripsi: k.deskripsi,
  minPilih: k.minPilih,
  maxPilih: k.maxPilih,
  urutan: k.urutan,
  kandidat: { create: k.kandidatIds.map((pegawaiId) => ({ pegawaiId })) },
});

export class PrismaVotingRepository implements IVotingRepository {
  private toDomain(row: PrismaVoting): Voting {
    return Voting.create({
      id: row.id,
      judul: row.judul,
      deskripsi: row.deskripsi,
      mulaiPada: row.mulaiPada,
      berakhirPada: row.berakhirPada,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateVotingDTO): Promise<Voting> {
    const row = await prisma.voting.create({
      data: {
        judul: data.judul,
        deskripsi: data.deskripsi,
        mulaiPada: data.mulaiPada,
        berakhirPada: data.berakhirPada,
        kategori: { create: data.kategori.map(kategoriCreateInput) },
      },
    });
    return this.toDomain(row);
  }

  async findById(id: string): Promise<Voting | null> {
    const row = await prisma.voting.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async list(): Promise<VotingRingkasDTO[]> {
    const now = new Date();
    const rows = await prisma.voting.findMany({
      orderBy: { mulaiPada: "desc" },
      include: { _count: { select: { kategori: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      judul: r.judul,
      deskripsi: r.deskripsi,
      mulaiPada: r.mulaiPada.toISOString(),
      berakhirPada: r.berakhirPada.toISOString(),
      status: votingStatus(r.mulaiPada, r.berakhirPada, now),
      jumlahKategori: r._count.kategori,
    }));
  }

  async update(id: string, data: Omit<UpdateVotingDTO, "kategori">): Promise<Voting> {
    const row = await prisma.voting.update({
      where: { id },
      data: {
        judul: data.judul,
        deskripsi: data.deskripsi ?? undefined,
        mulaiPada: data.mulaiPada,
        berakhirPada: data.berakhirPada,
      },
    });
    return this.toDomain(row);
  }

  async replaceKategori(id: string, kategori: CreateVotingKategoriDTO[]): Promise<void> {
    await prisma.$transaction([
      prisma.votingKategori.deleteMany({ where: { votingId: id } }),
      prisma.voting.update({
        where: { id },
        data: { kategori: { create: kategori.map(kategoriCreateInput) } },
      }),
    ]);
  }

  async delete(id: string): Promise<void> {
    await prisma.voting.delete({ where: { id } });
  }

  async findKategoriContext(kategoriId: string): Promise<VotingKategoriContext | null> {
    const row = await prisma.votingKategori.findUnique({
      where: { id: kategoriId },
      select: {
        id: true,
        votingId: true,
        minPilih: true,
        maxPilih: true,
        voting: { select: { mulaiPada: true, berakhirPada: true } },
        kandidat: { select: { id: true } },
      },
    });
    if (!row) return null;

    return {
      id: row.id,
      votingId: row.votingId,
      minPilih: row.minPilih,
      maxPilih: row.maxPilih,
      mulaiPada: row.voting.mulaiPada,
      berakhirPada: row.voting.berakhirPada,
      kandidatIds: row.kandidat.map((k) => k.id),
    };
  }

  async replaceSuara(
    pemilihId: string,
    kategoriId: string,
    kandidatIds: string[],
  ): Promise<void> {
    // Filter relasi pada deleteMany inilah alasan VotingSuara tidak perlu
    // menyimpan kategoriId.
    await prisma.$transaction([
      prisma.votingSuara.deleteMany({ where: { pemilihId, kandidat: { kategoriId } } }),
      prisma.votingSuara.createMany({
        data: kandidatIds.map((kandidatId) => ({ pemilihId, kandidatId })),
      }),
    ]);
  }

  async findDetail(id: string, pemilihId: string): Promise<VotingDetailDTO | null> {
    const row = await prisma.voting.findUnique({
      where: { id },
      include: {
        kategori: {
          orderBy: { urutan: "asc" },
          include: {
            kandidat: {
              include: {
                pegawai: { select: { id: true, nama: true, foto: true, unitKerja: true, aktif: true } },
              },
            },
          },
        },
      },
    });
    if (!row) return null;

    const [tally, pilihanSaya] = await Promise.all([
      prisma.votingSuara.groupBy({
        by: ["kandidatId"],
        where: { kandidat: { kategori: { votingId: id } } },
        _count: { _all: true },
      }),
      prisma.votingSuara.findMany({
        where: { pemilihId, kandidat: { kategori: { votingId: id } } },
        select: { kandidatId: true },
      }),
    ]);

    const suaraPer = new Map(tally.map((t) => [t.kandidatId, t._count._all]));
    const dipilihSaya = new Set(pilihanSaya.map((p) => p.kandidatId));

    return {
      id: row.id,
      judul: row.judul,
      deskripsi: row.deskripsi,
      mulaiPada: row.mulaiPada.toISOString(),
      berakhirPada: row.berakhirPada.toISOString(),
      status: votingStatus(row.mulaiPada, row.berakhirPada, new Date()),
      kategori: row.kategori.map((k) => {
        const kandidat: KandidatDTO[] = k.kandidat.map((c) => ({
          id: c.id,
          pegawaiId: c.pegawai.id,
          nama: c.pegawai.nama,
          foto: c.pegawai.foto,
          unitKerja: c.pegawai.unitKerja,
          aktif: c.pegawai.aktif,
        }));

        const skor = kandidat.map((c) => ({ ...c, suara: suaraPer.get(c.id) ?? 0 }));
        const tertinggi = Math.max(0, ...skor.map((s) => s.suara));

        return {
          id: k.id,
          label: k.label,
          deskripsi: k.deskripsi,
          minPilih: k.minPilih,
          maxPilih: k.maxPilih,
          urutan: k.urutan,
          kandidat,
          pilihanSaya: kandidat.filter((c) => dipilihSaya.has(c.id)).map((c) => c.id),
          // Seri = pemenang bersama. Kategori tanpa satu pun suara: tidak ada
          // pemenang, karena tertinggi bernilai 0.
          hasil: skor
            .map((s) => ({ ...s, pemenang: tertinggi > 0 && s.suara === tertinggi }))
            .sort((a, b) => b.suara - a.suara),
        };
      }),
    };
  }

  async partisipasi(votingId: string): Promise<PartisipasiView> {
    // ponytail: agregasi di JS, bukan groupBy. groupBy.by hanya menerima field
    // skalar model itu sendiri, dan kategoriId bukan skalar milik VotingSuara.
    // Aman di skala puluhan sampai ribuan pegawai; kalau kelak jadi hambatan,
    // denormalisasi kategoriId ke VotingSuara barulah membuka jalan groupBy.
    const [kategori, suara, pegawai] = await Promise.all([
      prisma.votingKategori.findMany({
        where: { votingId },
        orderBy: { urutan: "asc" },
        select: { id: true, label: true },
      }),
      prisma.votingSuara.findMany({
        where: { kandidat: { kategori: { votingId } } },
        select: { pemilihId: true, kandidat: { select: { kategoriId: true } } },
      }),
      prisma.user.findMany({
        where: { aktif: true },
        orderBy: { nama: "asc" },
        select: { id: true, nama: true, nomorWa: true },
      }),
    ]);

    const terisi = new Map<string, Set<string>>();
    for (const s of suara) {
      const set = terisi.get(s.pemilihId) ?? new Set<string>();
      set.add(s.kandidat.kategoriId);
      terisi.set(s.pemilihId, set);
    }

    return {
      totalKategori: kategori.length,
      baris: pegawai.map((p) => {
        const sudahSet = terisi.get(p.id) ?? new Set<string>();
        return {
          pegawaiId: p.id,
          nama: p.nama,
          nomorWa: p.nomorWa,
          sudah: sudahSet.size,
          kategoriBelum: kategori.filter((k) => !sudahSet.has(k.id)).map((k) => k.label),
        };
      }),
    };
  }
}
```

- [ ] **Step 2: Verifikasi tipe dan lint**

Run: `pnpm type-check`
Expected: PASS. Kalau Prisma mengeluh soal tipe `_count` pada `groupBy`, pastikan `pnpm db:generate` dari Task 1 sudah dijalankan.

Run: `pnpm lint`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/infrastructure/database/repositories/PrismaVotingRepository.ts
git commit -m "feat(voting): PrismaVotingRepository dengan tally dan partisipasi"
```

---

## Tahap 4 — Validasi, composition, routes

### Task 11: Schema Zod

**Files:**
- Create: `src/shared/validations/voting.validation.ts`
- Test: `tests/voting-validation.test.ts`

**Interfaces:**
- Consumes: `zod`
- Produces: `createVotingSchema`, `updateVotingSchema`, `castBallotSchema`, dan tipe `CreateVotingInput`, `UpdateVotingInput`, `CastBallotInput`

- [ ] **Step 1: Tulis test yang gagal**

Buat `tests/voting-validation.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  castBallotSchema,
  createVotingSchema,
} from "@/shared/validations/voting.validation";

const valid = {
  judul: "Penghargaan Triwulan III",
  deskripsi: null,
  mulaiPada: "2026-08-20T00:00:00.000Z",
  berakhirPada: "2026-08-31T00:00:00.000Z",
  kategori: [
    {
      label: "Pegawai Terbaik",
      deskripsi: null,
      minPilih: 1,
      maxPilih: 1,
      urutan: 0,
      kandidatIds: ["u-1", "u-2"],
    },
  ],
};

describe("createVotingSchema", () => {
  it("payload sah lolos", () => {
    expect(createVotingSchema.safeParse(valid).success).toBe(true);
  });

  it("berakhirPada sebelum mulaiPada ditolak", () => {
    const res = createVotingSchema.safeParse({
      ...valid,
      berakhirPada: "2026-08-01T00:00:00.000Z",
    });
    expect(res.success).toBe(false);
  });

  it("maxPilih kurang dari minPilih ditolak", () => {
    const res = createVotingSchema.safeParse({
      ...valid,
      kategori: [{ ...valid.kategori[0], minPilih: 3, maxPilih: 2 }],
    });
    expect(res.success).toBe(false);
  });

  it("kandidat kurang dari 2 ditolak", () => {
    const res = createVotingSchema.safeParse({
      ...valid,
      kategori: [{ ...valid.kategori[0], kandidatIds: ["u-1"] }],
    });
    expect(res.success).toBe(false);
  });

  it("kandidat ganda ditolak", () => {
    const res = createVotingSchema.safeParse({
      ...valid,
      kategori: [{ ...valid.kategori[0], kandidatIds: ["u-1", "u-1"] }],
    });
    expect(res.success).toBe(false);
  });

  it("kategori kosong ditolak", () => {
    expect(createVotingSchema.safeParse({ ...valid, kategori: [] }).success).toBe(false);
  });
});

describe("castBallotSchema", () => {
  it("satu kandidat lolos", () => {
    expect(castBallotSchema.safeParse({ kandidatIds: ["c-1"] }).success).toBe(true);
  });

  it("array kosong ditolak — tidak ada penarikan suara", () => {
    expect(castBallotSchema.safeParse({ kandidatIds: [] }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-validation.test.ts`
Expected: FAIL — modul validasi tidak ditemukan.

- [ ] **Step 3: Implementasi**

Buat `src/shared/validations/voting.validation.ts`:

```ts
import { z } from "zod";

const kategoriSchema = z
  .object({
    label: z.string().trim().min(1).max(80),
    deskripsi: z.string().trim().max(400).nullish(),
    minPilih: z.number().int().min(1),
    maxPilih: z.number().int().min(1),
    urutan: z.number().int().min(0),
    // Minimal 2: kategori berkandidat tunggal membocorkan isi suara lewat
    // panel partisipasi.
    kandidatIds: z.array(z.string()).min(2),
  })
  .refine((k) => k.maxPilih >= k.minPilih, {
    message: "Jumlah pilihan maksimal tidak boleh kurang dari jumlah minimal.",
    path: ["maxPilih"],
  })
  .refine((k) => new Set(k.kandidatIds).size === k.kandidatIds.length, {
    message: "Ada kandidat yang tercantum lebih dari sekali.",
    path: ["kandidatIds"],
  });

// .partial() tidak tersedia pada hasil .refine(), jadi objek dasarnya dipisah.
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

// min(1): tidak ada surat suara kosong, karena tidak ada penarikan suara.
// Batas min/max sesungguhnya milik kategori dan ditegakkan di CastBallot.
export const castBallotSchema = z.object({
  kandidatIds: z.array(z.string()).min(1).max(50),
});

export type CreateVotingInput = z.infer<typeof createVotingSchema>;
export type UpdateVotingInput = z.infer<typeof updateVotingSchema>;
export type CastBallotInput = z.infer<typeof castBallotSchema>;
```

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `pnpm test tests/voting-validation.test.ts`
Expected: PASS, 8 test.

- [ ] **Step 5: Commit**

```bash
git add src/shared/validations/voting.validation.ts tests/voting-validation.test.ts
git commit -m "feat(voting): schema Zod untuk voting dan surat suara"
```

---

### Task 12: Composition root

**Files:**
- Create: `src/application/composition/voting.ts`

**Interfaces:**
- Consumes: seluruh use case (Task 5–9), `PrismaVotingRepository` (Task 10)
- Produces: `resolveCreateVotingUseCase`, `resolveUpdateVotingUseCase`, `resolveDeleteVotingUseCase`, `resolveListVotingUseCase`, `resolveGetVotingUseCase`, `resolveCastBallotUseCase`, `resolveGetVotingParticipationUseCase`

- [ ] **Step 1: Tulis composition root**

Buat `src/application/composition/voting.ts`:

```ts
import { CastBallot } from "@/core/use-cases/voting/CastBallot";
import { CreateVoting } from "@/core/use-cases/voting/CreateVoting";
import { DeleteVoting } from "@/core/use-cases/voting/DeleteVoting";
import { GetVoting } from "@/core/use-cases/voting/GetVoting";
import { GetVotingParticipation } from "@/core/use-cases/voting/GetVotingParticipation";
import { ListVoting } from "@/core/use-cases/voting/ListVoting";
import { UpdateVoting } from "@/core/use-cases/voting/UpdateVoting";
import { PrismaVotingRepository } from "@/infrastructure/database/repositories/PrismaVotingRepository";

const repo = () => new PrismaVotingRepository();

export const resolveCreateVotingUseCase = () => new CreateVoting(repo());
export const resolveUpdateVotingUseCase = () => new UpdateVoting(repo());
export const resolveDeleteVotingUseCase = () => new DeleteVoting(repo());
export const resolveListVotingUseCase = () => new ListVoting(repo());
export const resolveGetVotingUseCase = () => new GetVoting(repo());
export const resolveCastBallotUseCase = () => new CastBallot(repo());
export const resolveGetVotingParticipationUseCase = () => new GetVotingParticipation(repo());
```

- [ ] **Step 2: Verifikasi tipe**

Run: `pnpm type-check`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/application/composition/voting.ts
git commit -m "feat(voting): composition root"
```

---

### Task 13: Empat route API

**Files:**
- Create: `src/app/api/v1/voting/route.ts`, `src/app/api/v1/voting/[id]/route.ts`, `src/app/api/v1/voting/[id]/kategori/[kategoriId]/suara/route.ts`, `src/app/api/v1/voting/[id]/partisipasi/route.ts`
- Test: `tests/voting-api.test.ts`

**Interfaces:**
- Consumes: composition root (Task 12), schema Zod (Task 11), `withErrorMapping`/`ok`/`created`/`noContent`/`parseBody`/`requireSession`/`requireRoles`/`unwrap` dari `@/interface-adapters/http`
- Produces: handler `GET`/`POST` pada collection, `GET`/`PATCH`/`DELETE` pada item, `PUT` pada suara, `GET` pada partisipasi

- [ ] **Step 1: Tulis test yang gagal**

Buat `tests/voting-api.test.ts`:

```ts
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  listVoting: vi.fn(),
  createVoting: vi.fn(),
  participation: vi.fn(),
  castBallot: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({ auth: mocks.auth }));
vi.mock("@/application/composition/voting", () => ({
  resolveListVotingUseCase: () => ({ execute: mocks.listVoting }),
  resolveCreateVotingUseCase: () => ({ execute: mocks.createVoting }),
  resolveGetVotingParticipationUseCase: () => ({ execute: mocks.participation }),
  resolveCastBallotUseCase: () => ({ execute: mocks.castBallot }),
  resolveGetVotingUseCase: () => ({ execute: vi.fn() }),
  resolveUpdateVotingUseCase: () => ({ execute: vi.fn() }),
  resolveDeleteVotingUseCase: () => ({ execute: vi.fn() }),
}));

const { GET: listVoting, POST: createVoting } = await import("@/app/api/v1/voting/route");
const { GET: getPartisipasi } = await import("@/app/api/v1/voting/[id]/partisipasi/route");
const { PUT: kirimSuara } = await import(
  "@/app/api/v1/voting/[id]/kategori/[kategoriId]/suara/route"
);

const superadminSession = {
  user: { id: "u-1", role: "SUPERADMIN", roles: ["SUPERADMIN"], bidangId: null, mustChangePassword: false },
};
const pegawaiSession = {
  user: { id: "u-2", role: "PEGAWAI", roles: ["PEGAWAI"], bidangId: null, mustChangePassword: false },
};

function makeRequest(url: string, init?: { method?: string; body?: unknown }) {
  return new NextRequest(url, {
    method: init?.method ?? "GET",
    ...(init?.body ? { body: JSON.stringify(init.body) } : {}),
    headers: { "content-type": "application/json" },
  });
}

const ctxSuara = { params: Promise.resolve({ id: "v-1", kategoriId: "k-1" }) };
const ctxVoting = { params: Promise.resolve({ id: "v-1" }) };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v1/voting", () => {
  it("mengembalikan amplop { data }", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    mocks.listVoting.mockResolvedValue({ ok: true, value: [] });
    const res = await listVoting(makeRequest("http://localhost:3003/api/v1/voting"));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ data: [] });
  });
});

describe("POST /api/v1/voting", () => {
  it("PEGAWAI ditolak 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const res = await createVoting(
      makeRequest("http://localhost:3003/api/v1/voting", { method: "POST", body: {} }),
    );
    expect(res.status).toBe(403);
    expect(mocks.createVoting).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/voting/[id]/partisipasi", () => {
  it("PEGAWAI ditolak 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const res = await getPartisipasi(
      makeRequest("http://localhost:3003/api/v1/voting/v-1/partisipasi"),
      ctxVoting,
    );
    expect(res.status).toBe(403);
    expect(mocks.participation).not.toHaveBeenCalled();
  });

  it("SUPERADMIN diizinkan", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.participation.mockResolvedValue({ ok: true, value: { totalKategori: 0, baris: [] } });
    const res = await getPartisipasi(
      makeRequest("http://localhost:3003/api/v1/voting/v-1/partisipasi"),
      ctxVoting,
    );
    expect(res.status).toBe(200);
  });
});

describe("PUT /api/v1/voting/[id]/kategori/[kategoriId]/suara", () => {
  it("tanpa sesi ditolak 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const res = await kirimSuara(
      makeRequest("http://localhost:3003/api/v1/voting/v-1/kategori/k-1/suara", {
        method: "PUT",
        body: { kandidatIds: ["c-1"] },
      }),
      ctxSuara,
    );
    expect(res.status).toBe(401);
    expect(mocks.castBallot).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `pnpm test tests/voting-api.test.ts`
Expected: FAIL — route module belum ada.

- [ ] **Step 3: Route collection**

Buat `src/app/api/v1/voting/route.ts`:

```ts
import type { NextRequest } from "next/server";

import {
  created,
  ok,
  parseBody,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import {
  resolveCreateVotingUseCase,
  resolveListVotingUseCase,
} from "@/application/composition/voting";
import { createVotingSchema } from "@/shared/validations/voting.validation";

export const GET = withErrorMapping(async (_req: NextRequest) => {
  await requireSession();
  const result = await resolveListVotingUseCase().execute();
  return ok(unwrap(result));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const data = await parseBody(req, createVotingSchema);
  const result = await resolveCreateVotingUseCase().execute({
    judul: data.judul,
    deskripsi: data.deskripsi ?? null,
    mulaiPada: data.mulaiPada,
    berakhirPada: data.berakhirPada,
    kategori: data.kategori.map((k) => ({
      label: k.label,
      deskripsi: k.deskripsi ?? null,
      minPilih: k.minPilih,
      maxPilih: k.maxPilih,
      urutan: k.urutan,
      kandidatIds: k.kandidatIds,
    })),
  });
  return created(unwrap(result).toJSON());
});
```

- [ ] **Step 4: Route item**

Buat `src/app/api/v1/voting/[id]/route.ts`:

```ts
import type { NextRequest } from "next/server";

import {
  noContent,
  ok,
  parseBody,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import {
  resolveDeleteVotingUseCase,
  resolveGetVotingUseCase,
  resolveUpdateVotingUseCase,
} from "@/application/composition/voting";
import { updateVotingSchema } from "@/shared/validations/voting.validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { id } = await params;
  const result = await resolveGetVotingUseCase().execute(user, id);
  return ok(unwrap(result));
});

export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  const data = await parseBody(req, updateVotingSchema);
  const result = await resolveUpdateVotingUseCase().execute(id, {
    judul: data.judul,
    deskripsi: data.deskripsi ?? undefined,
    mulaiPada: data.mulaiPada,
    berakhirPada: data.berakhirPada,
    kategori: data.kategori?.map((k) => ({
      label: k.label,
      deskripsi: k.deskripsi ?? null,
      minPilih: k.minPilih,
      maxPilih: k.maxPilih,
      urutan: k.urutan,
      kandidatIds: k.kandidatIds,
    })),
  });
  return ok(unwrap(result).toJSON());
});

export const DELETE = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  unwrap(await resolveDeleteVotingUseCase().execute(id));
  return noContent();
});
```

- [ ] **Step 5: Route surat suara**

Buat `src/app/api/v1/voting/[id]/kategori/[kategoriId]/suara/route.ts`:

```ts
import type { NextRequest } from "next/server";

import {
  noContent,
  parseBody,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import { resolveCastBallotUseCase } from "@/application/composition/voting";
import { castBallotSchema } from "@/shared/validations/voting.validation";

type Ctx = { params: Promise<{ id: string; kategoriId: string }> };

// PUT, bukan POST: surat suara selalu menggantikan yang sebelumnya.
export const PUT = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kategoriId } = await params;
  const { kandidatIds } = await parseBody(req, castBallotSchema);
  unwrap(await resolveCastBallotUseCase().execute(user, kategoriId, kandidatIds));
  return noContent();
});
```

- [ ] **Step 6: Route partisipasi**

Buat `src/app/api/v1/voting/[id]/partisipasi/route.ts`:

```ts
import type { NextRequest } from "next/server";

import {
  ok,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import { resolveGetVotingParticipationUseCase } from "@/application/composition/voting";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  const result = await resolveGetVotingParticipationUseCase().execute(id);
  return ok(unwrap(result));
});
```

- [ ] **Step 7: Jalankan test dan gate**

Run: `pnpm test tests/voting-api.test.ts`
Expected: PASS, 5 test.

Run: `pnpm type-check && pnpm lint`
Expected: PASS keduanya.

- [ ] **Step 8: Commit**

```bash
git add src/app/api/v1/voting tests/voting-api.test.ts
git commit -m "feat(voting): route API voting, surat suara, dan partisipasi"
```

---

## Tahap 5 — Presentation

### Task 14: Hooks React Query

**Files:**
- Create: `src/presentation/hooks/use-voting.ts`

**Interfaces:**
- Consumes: `api`/`qs` dari `@/presentation/lib/api-client`; tipe input dari `@/shared/validations/voting.validation`
- Produces: `VotingRingkasDTO`, `VotingDetailDTO`, `PartisipasiView` (tipe klien), `useVotingList`, `useVoting`, `useCreateVoting`, `useUpdateVoting`, `useDeleteVoting`, `useCastBallot`, `useVotingPartisipasi`

- [ ] **Step 1: Tulis hooks**

Buat `src/presentation/hooks/use-voting.ts`:

```ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  PartisipasiView,
  VotingDetailDTO,
  VotingRingkasDTO,
} from "@/core/repositories/IVotingRepository";
import { api } from "@/presentation/lib/api-client";
import type {
  CreateVotingInput,
  UpdateVotingInput,
} from "@/shared/validations/voting.validation";

export type { PartisipasiView, VotingDetailDTO, VotingRingkasDTO };

const KEY = ["voting"] as const;

export function useVotingList() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<VotingRingkasDTO[]>("/voting"),
  });
}

export function useVoting(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => api.get<VotingDetailDTO>(`/voting/${id}`),
    enabled: !!id,
  });
}

export function useVotingPartisipasi(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...KEY, id, "partisipasi"],
    queryFn: () => api.get<PartisipasiView>(`/voting/${id}/partisipasi`),
    enabled: !!id && enabled,
  });
}

export function useCreateVoting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateVotingInput) => api.post("/voting", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateVoting(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateVotingInput) => api.patch(`/voting/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteVoting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/voting/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCastBallot(votingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ kategoriId, kandidatIds }: { kategoriId: string; kandidatIds: string[] }) =>
      api.put(`/voting/${votingId}/kategori/${kategoriId}/suara`, { kandidatIds }),
    // Muat ulang detail supaya pilihanSaya ikut segar.
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, votingId] }),
  });
}
```

- [ ] **Step 2: Verifikasi tipe**

Run: `pnpm type-check`
Expected: PASS. `api.put` sudah ada di `src/presentation/lib/api-client.ts:46` — tidak perlu menambah apa pun di sana.

- [ ] **Step 3: Commit**

```bash
git add src/presentation/hooks/use-voting.ts
git commit -m "feat(voting): hooks React Query"
```

---

### Task 15: Entri navigasi + ikon

**Files:**
- Modify: `src/application/rbac/nav-icons.ts`, `src/application/rbac/nav.ts`, `src/presentation/components/icon.tsx`

**Interfaces:**
- Consumes: `NavIconName`
- Produces: nama ikon `"award"` yang bisa dipakai `NavLink`, dan entri nav `voting` pada keempat role

- [ ] **Step 1: Tambah nama ikon**

Di `src/application/rbac/nav-icons.ts`, tambahkan `"award"` di akhir union:

```ts
export type NavIconName =
  | "ticket" | "shield" | "messageCircle" | "book" | "inbox" | "chart"
  | "fileText" | "building" | "users" | "tag" | "bell" | "message" | "award";
```

- [ ] **Step 2: Tambah path ikon**

Di `src/presentation/components/icon.tsx`, tambahkan entri berikut ke dalam objek `ICON_PATHS` (Lucide `award`, grid 24):

```tsx
  award: (
    <>
      <path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" />
      <circle cx="12" cy="8" r="6" />
    </>
  ),
```

- [ ] **Step 3: Daftarkan menu**

Di `src/application/rbac/nav.ts`, sisipkan entri berikut pada `NAV_BY_ROLE`:

- `PEGAWAI`: setelah baris `forum`, di dalam section "Layanan".
- `ADMIN`: setelah baris `forum`, di dalam section "Operasional".
- `PIMPINAN`: setelah baris `forum`, di dalam section "Operasional".
- `SUPERADMIN`: setelah baris `kategori`, di dalam section "Manajemen".

Baris yang disisipkan (identik di keempat tempat, perhatikan indentasi tab pada file ini):

```ts
		{ id: "voting", label: "Voting Pegawai", icon: "award", href: "/voting" },
```

- [ ] **Step 4: Verifikasi**

Run: `pnpm type-check && pnpm lint`
Expected: PASS keduanya.

- [ ] **Step 5: Commit**

```bash
git add src/application/rbac/nav-icons.ts src/application/rbac/nav.ts src/presentation/components/icon.tsx
git commit -m "feat(voting): entri navigasi Voting Pegawai"
```

---

### Task 16: Halaman daftar voting

**Files:**
- Create: `src/app/(app)/voting/page.tsx`, `src/app/(app)/voting/voting-list.tsx`

**Interfaces:**
- Consumes: `requireUser` dari `@/application/auth/session`; `useVotingList` (Task 14)
- Produces: rute `/voting`; komponen `VotingList` menerima prop `{ isSuperadmin: boolean }`

- [ ] **Step 1: Server page**

Buat `src/app/(app)/voting/page.tsx`:

```tsx
import { requireUser } from "@/application/auth/session";

import { VotingList } from "./voting-list";

export default async function VotingPage() {
  const user = await requireUser();
  return <VotingList isSuperadmin={user.role === "SUPERADMIN"} />;
}
```

- [ ] **Step 2: Komponen daftar**

Buat `src/app/(app)/voting/voting-list.tsx`:

```tsx
"use client";

import Link from "next/link";
import { useState } from "react";

import { Button, StatusBadge } from "@bpsprovkaltara/design-system";

import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
import { useVotingList, type VotingRingkasDTO } from "@/presentation/hooks/use-voting";

import { VotingFormDrawer } from "./voting-form-drawer";

const STATUS_LABEL: Record<VotingRingkasDTO["status"], string> = {
  TERJADWAL: "Terjadwal",
  BERLANGSUNG: "Berlangsung",
  SELESAI: "Selesai",
};

function rentang(mulai: string, berakhir: string): string {
  const f = (iso: string) =>
    new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  return `${f(mulai)} – ${f(berakhir)}`;
}

export function VotingList({ isSuperadmin }: { isSuperadmin: boolean }) {
  const { data, isLoading } = useVotingList();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div>
      <div className="t-pagehead">
        <div>
          <h1>Voting Pegawai</h1>
          <p>Pemilihan penghargaan pegawai per kategori.</p>
        </div>
        {isSuperadmin && (
          <Button onClick={() => setDrawerOpen(true)}>
            <Icon name="plus" /> Buat Voting
          </Button>
        )}
      </div>

      {isLoading ? (
        <ListSkeleton />
      ) : !data || data.length === 0 ? (
        <div className="t-empty">Belum ada voting.</div>
      ) : (
        <ul className="t-isstable">
          {data.map((v) => (
            <li key={v.id}>
              <Link href={`/voting/${v.id}`}>
                <span>{v.judul}</span>
                <StatusBadge>{STATUS_LABEL[v.status]}</StatusBadge>
                <span style={{ color: "hsl(var(--content-tertiary))" }}>
                  {rentang(v.mulaiPada, v.berakhirPada)} · {v.jumlahKategori} kategori
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {drawerOpen && <VotingFormDrawer onClose={() => setDrawerOpen(false)} />}
    </div>
  );
}
```

`ListSkeleton({ rows })` sudah ada di
`src/presentation/components/skeleton.tsx:118`. Untuk gaya markup `t-pagehead`
dan `t-empty`, tiru `src/app/(app)/pengguna/users-manager.tsx` — jangan membuat
komponen baru.

- [ ] **Step 3: Verifikasi**

Run: `pnpm type-check && pnpm lint`
Expected: PASS. `VotingFormDrawer` belum ada, jadi type-check akan gagal sampai Task 17 selesai — kerjakan Task 17 lebih dulu kalau ingin gate hijau di sini, atau jalankan gate sekali setelah Task 17.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(app)/voting/page.tsx" "src/app/(app)/voting/voting-list.tsx"
git commit -m "feat(voting): halaman daftar voting"
```

---

### Task 17: Drawer form pembuatan voting

**Files:**
- Create: `src/app/(app)/voting/voting-form-drawer.tsx`

**Interfaces:**
- Consumes: `useCreateVoting` (Task 14), `useUserList` (`@/presentation/hooks/use-users`), `Drawer` (`@/presentation/components/drawer`)
- Produces: `VotingFormDrawer` menerima prop `{ onClose: () => void }`

- [ ] **Step 1: Tulis komponen**

Buat `src/app/(app)/voting/voting-form-drawer.tsx`. Bentuk state dan handler-nya:

```tsx
"use client";

import { useState } from "react";

import { Button, Input, Label } from "@bpsprovkaltara/design-system";

import { Drawer } from "@/presentation/components/drawer";
import { ApiClientError } from "@/presentation/lib/api-client";
import { useUserList } from "@/presentation/hooks/use-users";
import { useCreateVoting } from "@/presentation/hooks/use-voting";

type KategoriForm = {
  label: string;
  deskripsi: string;
  minPilih: number;
  maxPilih: number;
  kandidatIds: string[];
};

const kategoriKosong = (): KategoriForm => ({
  label: "",
  deskripsi: "",
  minPilih: 1,
  maxPilih: 1,
  kandidatIds: [],
});

export function VotingFormDrawer({ onClose }: { onClose: () => void }) {
  const { data: pegawai } = useUserList({ aktif: true });
  const mutation = useCreateVoting();

  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [mulaiPada, setMulaiPada] = useState("");
  const [berakhirPada, setBerakhirPada] = useState("");
  const [kategori, setKategori] = useState<KategoriForm[]>([kategoriKosong()]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const patchKategori = (i: number, patch: Partial<KategoriForm>) =>
    setKategori((prev) => prev.map((k, idx) => (idx === i ? { ...k, ...patch } : k)));

  const toggleKandidat = (i: number, pegawaiId: string) =>
    setKategori((prev) =>
      prev.map((k, idx) =>
        idx !== i
          ? k
          : {
              ...k,
              kandidatIds: k.kandidatIds.includes(pegawaiId)
                ? k.kandidatIds.filter((id) => id !== pegawaiId)
                : [...k.kandidatIds, pegawaiId],
            },
      ),
    );

  // Cermin aturan Zod + use case, supaya tombol mati sebelum request terkirim.
  const valid =
    judul.trim().length >= 3 &&
    !!mulaiPada &&
    !!berakhirPada &&
    new Date(berakhirPada) > new Date(mulaiPada) &&
    kategori.length > 0 &&
    kategori.every(
      (k) =>
        k.label.trim().length > 0 &&
        k.kandidatIds.length >= 2 &&
        k.minPilih >= 1 &&
        k.maxPilih >= k.minPilih &&
        k.maxPilih <= k.kandidatIds.length,
    );

  async function simpan() {
    setErrorMsg(null);
    try {
      await mutation.mutateAsync({
        judul: judul.trim(),
        deskripsi: deskripsi.trim() || null,
        mulaiPada: new Date(mulaiPada),
        berakhirPada: new Date(berakhirPada),
        kategori: kategori.map((k, urutan) => ({
          label: k.label.trim(),
          deskripsi: k.deskripsi.trim() || null,
          minPilih: k.minPilih,
          maxPilih: k.maxPilih,
          urutan,
          kandidatIds: k.kandidatIds,
        })),
      });
      onClose();
    } catch (e) {
      setErrorMsg(e instanceof ApiClientError ? e.message : "Gagal menyimpan voting.");
    }
  }

  return (
    <Drawer open onClose={onClose} title="Buat Voting">
      <div className="t-field">
        <Label htmlFor="judul">Judul</Label>
        <Input id="judul" value={judul} onChange={(e) => setJudul(e.target.value)} />
      </div>

      <div className="t-field">
        <Label htmlFor="mulai">Mulai</Label>
        <Input
          id="mulai"
          type="datetime-local"
          value={mulaiPada}
          onChange={(e) => setMulaiPada(e.target.value)}
        />
      </div>

      <div className="t-field">
        <Label htmlFor="berakhir">Berakhir</Label>
        <Input
          id="berakhir"
          type="datetime-local"
          value={berakhirPada}
          onChange={(e) => setBerakhirPada(e.target.value)}
        />
      </div>

      {kategori.map((k, i) => (
        <fieldset key={i} className="t-field">
          <Label>Kategori {i + 1}</Label>
          <Input
            value={k.label}
            placeholder="mis. Pegawai Terbaik"
            onChange={(e) => patchKategori(i, { label: e.target.value })}
          />
          <Input
            type="number"
            min={1}
            value={k.minPilih}
            onChange={(e) => patchKategori(i, { minPilih: Number(e.target.value) })}
          />
          <Input
            type="number"
            min={1}
            value={k.maxPilih}
            onChange={(e) => patchKategori(i, { maxPilih: Number(e.target.value) })}
          />

          <Button
            type="button"
            onClick={() =>
              patchKategori(i, { kandidatIds: (pegawai ?? []).map((p) => p.id) })
            }
          >
            Pilih semua pegawai
          </Button>

          <div>
            {(pegawai ?? []).map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={k.kandidatIds.includes(p.id)}
                onClick={() => toggleKandidat(i, p.id)}
              >
                {p.nama}
              </button>
            ))}
          </div>

          <p className="t-hintsm">
            Minimal 2 kandidat. Terpilih: {k.kandidatIds.length}.
          </p>
        </fieldset>
      ))}

      <Button type="button" onClick={() => setKategori((prev) => [...prev, kategoriKosong()])}>
        Tambah kategori
      </Button>

      {errorMsg && (
        <p style={{ color: "hsl(var(--feedback-danger))" }}>{errorMsg}</p>
      )}

      <Button disabled={!valid || mutation.isPending} onClick={simpan}>
        Simpan
      </Button>
    </Drawer>
  );
}
```

Tanda tangan `Drawer` sudah cocok: `Drawer({ open, onClose, title, desc?, icon?,
footer?, children, width? })` di `src/presentation/components/drawer.tsx:28`.

Markup tombol kandidat di atas sengaja telanjang. Sebelum menyelesaikan, tiru
gaya kartu `aria-pressed` di `src/app/(app)/pengguna/user-form-drawer.tsx`
sekitar baris 268 (indikator checkbox, kelas, token warna) supaya konsisten
dengan halaman lain.

- [ ] **Step 2: Verifikasi**

Run: `pnpm type-check && pnpm lint`
Expected: PASS.

- [ ] **Step 3: Telusur manual**

Run: `pnpm dev`
Buka `http://localhost:3003/voting` sebagai SUPERADMIN. Klik "Buat Voting", isi
dua kategori (satu `1..1`, satu `2..3`), pakai "Pilih semua pegawai", set
`mulaiPada` ke masa lalu dan `berakhirPada` beberapa hari ke depan. Simpan.
Expected: voting muncul di daftar berstatus **Berlangsung**.

Lalu coba satu kategori dengan hanya satu kandidat.
Expected: tombol Simpan mati; kalau dipaksa lewat API, balasan 400 dengan pesan
"harus punya minimal 2 kandidat".

- [ ] **Step 4: Commit**

```bash
git add "src/app/(app)/voting/voting-form-drawer.tsx"
git commit -m "feat(voting): drawer pembuatan voting dengan pemilih kandidat"
```

---

### Task 18: Halaman detail voting

**Files:**
- Create: `src/app/(app)/voting/[id]/page.tsx`, `src/app/(app)/voting/[id]/voting-detail.tsx`

**Interfaces:**
- Consumes: `requireUser`; `useVoting`, `useCastBallot` (Task 14)
- Produces: rute `/voting/[id]`; komponen `VotingDetail` menerima `{ votingId: string; isSuperadmin: boolean }`

- [ ] **Step 1: Server page**

Buat `src/app/(app)/voting/[id]/page.tsx`:

```tsx
import { requireUser } from "@/application/auth/session";

import { VotingDetail } from "./voting-detail";

export default async function VotingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  return <VotingDetail votingId={id} isSuperadmin={user.role === "SUPERADMIN"} />;
}
```

- [ ] **Step 2: Komponen detail**

Buat `src/app/(app)/voting/[id]/voting-detail.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";

import { Button } from "@bpsprovkaltara/design-system";

import { Avatar } from "@/presentation/components/ticket-atoms";
import { ApiClientError } from "@/presentation/lib/api-client";
import { useCastBallot, useVoting } from "@/presentation/hooks/use-voting";

export function VotingDetail({
  votingId,
  isSuperadmin,
}: {
  votingId: string;
  isSuperadmin: boolean;
}) {
  const { data, isLoading } = useVoting(votingId);
  const castBallot = useCastBallot(votingId);

  // Pilihan lokal per kategori; disemai dari pilihanSaya milik server.
  const [pilihan, setPilihan] = useState<Record<string, string[]>>({});
  const [errorMsg, setErrorMsg] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!data) return;
    setPilihan(Object.fromEntries(data.kategori.map((k) => [k.id, k.pilihanSaya])));
  }, [data]);

  if (isLoading || !data) return <div className="t-empty">Memuat…</div>;

  const bisaMemilih = data.status === "BERLANGSUNG";

  function toggle(kategoriId: string, kandidatId: string, maxPilih: number) {
    setPilihan((prev) => {
      const kini = prev[kategoriId] ?? [];
      if (kini.includes(kandidatId)) {
        return { ...prev, [kategoriId]: kini.filter((id) => id !== kandidatId) };
      }
      // Saat maxPilih 1, memilih nama lain menggantikan yang sebelumnya.
      if (maxPilih === 1) return { ...prev, [kategoriId]: [kandidatId] };
      if (kini.length >= maxPilih) return prev;
      return { ...prev, [kategoriId]: [...kini, kandidatId] };
    });
  }

  async function simpan(kategoriId: string) {
    setErrorMsg((prev) => ({ ...prev, [kategoriId]: "" }));
    try {
      await castBallot.mutateAsync({ kategoriId, kandidatIds: pilihan[kategoriId] ?? [] });
    } catch (e) {
      setErrorMsg((prev) => ({
        ...prev,
        [kategoriId]: e instanceof ApiClientError ? e.message : "Gagal menyimpan pilihan.",
      }));
    }
  }

  return (
    <div>
      <div className="t-pagehead">
        <h1>{data.judul}</h1>
        {data.deskripsi && <p>{data.deskripsi}</p>}
      </div>

      {data.kategori.map((k) => {
        const dipilih = pilihan[k.id] ?? [];
        const jumlahSah = dipilih.length >= k.minPilih && dipilih.length <= k.maxPilih;

        return (
          <section key={k.id} className="t-field">
            <h2>{k.label}</h2>
            {k.deskripsi && <p>{k.deskripsi}</p>}

            {bisaMemilih && (
              <p className="t-hintsm">
                {k.minPilih === k.maxPilih
                  ? `Pilih tepat ${k.minPilih} orang.`
                  : `Pilih ${k.minPilih}–${k.maxPilih} orang.`}
              </p>
            )}

            {data.status === "SELESAI" && k.hasil ? (
              <ol>
                {k.hasil.map((h) => (
                  <li key={h.id}>
                    <Avatar nama={h.nama} foto={h.foto} />
                    <span>{h.nama}</span>
                    <span>{h.suara} suara</span>
                    {h.pemenang && <strong>Pemenang</strong>}
                  </li>
                ))}
              </ol>
            ) : (
              <div>
                {k.kandidat.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={!bisaMemilih}
                    aria-pressed={dipilih.includes(c.id)}
                    onClick={() => toggle(k.id, c.id, k.maxPilih)}
                  >
                    <Avatar nama={c.nama} foto={c.foto} />
                    <span>{c.nama}</span>
                    {/* Kandidat nonaktif tetap bisa dipilih dan tetap bisa menang;
                        badge ini murni supaya pemilih sadar. */}
                    {!c.aktif && <span className="t-rolebadge">nonaktif</span>}
                  </button>
                ))}
              </div>
            )}

            {errorMsg[k.id] && (
              <p style={{ color: "hsl(var(--feedback-danger))" }}>{errorMsg[k.id]}</p>
            )}

            {bisaMemilih && (
              <Button disabled={!jumlahSah || castBallot.isPending} onClick={() => simpan(k.id)}>
                Simpan pilihan
              </Button>
            )}
          </section>
        );
      })}
    </div>
  );
}
```

Tanda tangan `Avatar` sudah cocok: `Avatar({ inisial?, nama?, color?, size?,
foto? })` di `src/presentation/components/ticket-atoms.tsx:59`.

`isSuperadmin` belum dipakai di sini — ia dipakai Task 19 untuk memunculkan
panel partisipasi. Biarkan prop-nya ada; ESLint akan mengeluh soal variabel tak
terpakai, jadi kerjakan Task 19 di sesi yang sama. Tidak ada tombol "Batalkan
pilihan" — itu disengaja.

- [ ] **Step 3: Verifikasi**

Run: `pnpm type-check && pnpm lint`
Expected: PASS.

- [ ] **Step 4: Telusur manual**

Run: `pnpm dev`, login sebagai PEGAWAI, buka voting yang dibuat di Task 17.
Expected:
- Kirim pilihan sah → tersimpan; muat ulang → pilihan bertahan.
- Pilih kurang dari `minPilih` → tombol Simpan mati.
- Tidak ada angka perolehan suara yang muncul di mana pun.
- `GET /api/v1/voting/<id>` di tab lain → respons tidak memuat `hasil`.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(app)/voting/[id]/page.tsx" "src/app/(app)/voting/[id]/voting-detail.tsx"
git commit -m "feat(voting): halaman detail voting, pemilihan, dan hasil"
```

---

## Tahap 6 — Panel partisipasi

Tahap ini berdiri di atas Tahap 1–5 tanpa mengubahnya. Kalau waktu menipis,
Tahap 1–5 sudah merupakan fitur yang utuh dan bisa dipakai.

### Task 19: Panel partisipasi SUPERADMIN

**Files:**
- Create: `src/app/(app)/voting/[id]/partisipasi-panel.tsx`
- Modify: `src/app/(app)/voting/[id]/voting-detail.tsx`

**Interfaces:**
- Consumes: `useVotingPartisipasi` (Task 14)
- Produces: `PartisipasiPanel` menerima `{ votingId: string }`

- [ ] **Step 1: Tulis panel**

Buat `src/app/(app)/voting/[id]/partisipasi-panel.tsx`:

```tsx
"use client";

import { useMemo, useState } from "react";

import { useVotingPartisipasi } from "@/presentation/hooks/use-voting";

export function PartisipasiPanel({ votingId }: { votingId: string }) {
  const { data, isLoading } = useVotingPartisipasi(votingId);
  const [hanyaBelum, setHanyaBelum] = useState(true);

  const baris = useMemo(() => {
    if (!data) return [];
    return hanyaBelum
      ? data.baris.filter((b) => b.sudah < data.totalKategori)
      : data.baris;
  }, [data, hanyaBelum]);

  if (isLoading || !data) return <div className="t-empty">Memuat partisipasi…</div>;

  return (
    <section>
      <h2>Partisipasi</h2>

      <label>
        <input
          type="checkbox"
          checked={hanyaBelum}
          onChange={(e) => setHanyaBelum(e.target.checked)}
        />
        Tampilkan yang belum lengkap saja
      </label>

      {baris.length === 0 ? (
        <div className="t-empty">Semua pegawai sudah mengisi seluruh kategori.</div>
      ) : (
        <table className="t-mtable">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Progres</th>
              <th>Kategori yang belum</th>
              <th>Nomor WA</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.pegawaiId}>
                <td>{b.nama}</td>
                <td>
                  sudah {b.sudah} dari {data.totalKategori}
                </td>
                <td>{b.kategoriBelum.join(", ") || "—"}</td>
                <td>{b.nomorWa ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
```

Tidak ada tombol blast WhatsApp — pengingat dikirim manual di iterasi ini.

- [ ] **Step 2: Pasang panel di halaman detail**

Di `src/app/(app)/voting/[id]/voting-detail.tsx`, tambahkan impor:

```tsx
import { PartisipasiPanel } from "./partisipasi-panel";
```

Lalu sisipkan tepat sebelum `</div>` penutup pada akhir `return`:

```tsx
      {isSuperadmin && <PartisipasiPanel votingId={votingId} />}
```

- [ ] **Step 3: Verifikasi**

Run: `pnpm type-check && pnpm lint && pnpm test`
Expected: PASS ketiganya.

- [ ] **Step 4: Telusur manual**

Run: `pnpm dev`, buka `/voting/<id>` sebagai SUPERADMIN.
Expected: panel partisipasi muncul; pemilih dari Task 18 tampil "sudah 1 dari 2"
lengkap dengan kategori yang belum dan nomor WA-nya.

Buka halaman yang sama sebagai PEGAWAI.
Expected: panel tidak muncul, dan `GET /api/v1/voting/<id>/partisipasi`
membalas 403.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(app)/voting/[id]/partisipasi-panel.tsx" "src/app/(app)/voting/[id]/voting-detail.tsx"
git commit -m "feat(voting): panel partisipasi SUPERADMIN"
```

---

## Verifikasi akhir

Setelah seluruh task selesai:

- [ ] `pnpm type-check` → PASS
- [ ] `pnpm lint` → PASS
- [ ] `pnpm test` → PASS, seluruh berkas `tests/voting-*.test.ts` hijau
- [ ] `git status` bersih selain perubahan yang memang tak berkaitan dan sudah ada sebelum pekerjaan ini dimulai

Telusur manual penutup di `pnpm dev` (port 3003), berurutan:

1. SUPERADMIN membuat voting dua kategori (`1..1` dan `2..3`), kandidat lewat "Pilih semua pegawai", `mulaiPada` di masa lalu → status **Berlangsung**.
2. Membuat kategori berkandidat satu → ditolak dengan pesan jelas.
3. PEGAWAI mengirim surat suara sah; pelanggaran min/max ditolak; **tidak ada jalan mengosongkan pilihan**; ganti pilihan lalu muat ulang → pilihan baru bertahan, tanpa angka perolehan suara.
4. `GET /api/v1/voting/<id>` sebagai pemilih → respons tanpa `hasil`.
5. SUPERADMIN membuka panel partisipasi → pemilih tadi tampil "sudah 1 dari 2".
6. Memundurkan `berakhirPada` → ditolak. Menghapus voting yang berlangsung → ditolak. Memperpanjang `berakhirPada` → diterima.
7. Majukan `berakhirPada` ke masa lalu lewat database untuk mensimulasikan penutupan → hasil dan pemenang muncul, tombol pilih hilang, `PUT …/suara` membalas error, tombol Hapus tetap tidak muncul.
8. PEGAWAI memanggil `POST /api/v1/voting` dan `GET …/partisipasi` → 403 keduanya.
