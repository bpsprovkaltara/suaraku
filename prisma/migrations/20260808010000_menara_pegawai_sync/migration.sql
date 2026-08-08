-- Kolom nullable tanpa default: instan, tanpa rewrite tabel (Postgres 11+).
ALTER TABLE "User"
  ADD COLUMN "foto"            TEXT,
  ADD COLUMN "menaraPegawaiId" TEXT,
  ADD COLUMN "menaraUpdatedAt" TIMESTAMP(3);

-- CONCURRENTLY tidak bisa di dalam blok transaksi; tabel User kecil
-- (satu satker), jadi index inline aman dan menjaga migration atomik.
CREATE UNIQUE INDEX "User_menaraPegawaiId_key" ON "User"("menaraPegawaiId");
CREATE INDEX "User_nip_idx" ON "User"("nip");

CREATE TYPE "MenaraSyncStatus" AS ENUM ('IDLE', 'RUNNING', 'SUCCEEDED', 'FAILED');

CREATE TABLE "MenaraSyncState" (
  "id"             TEXT NOT NULL DEFAULT 'menara',
  "cursor"         BIGINT,
  "status"         "MenaraSyncStatus" NOT NULL DEFAULT 'IDLE',
  "mode"           TEXT,
  "runToken"       TEXT,
  "leaseExpiresAt" TIMESTAMP(3),
  "lastAttemptAt"  TIMESTAMP(3),
  "lastSuccessAt"  TIMESTAMP(3),
  "lastFailureAt"  TIMESTAMP(3),
  "lastError"      TEXT,
  "summary"        JSONB,
  "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MenaraSyncState_pkey" PRIMARY KEY ("id")
);
