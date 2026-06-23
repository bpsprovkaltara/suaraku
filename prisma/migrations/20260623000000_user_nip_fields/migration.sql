-- Realign pegawai NIP fields:
--   "nip"    = Nomor Induk Pegawai (NIP nasional)  — already exists from init
--   "nipBps" = NIP khusus BPS (internal, pendek)   — new column
-- Legacy "nik" was only ever applied to dev via `db push` (never in a migration);
-- drop it if present so dev/prod converge on the same shape.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "nipBps" TEXT;
ALTER TABLE "User" DROP COLUMN IF EXISTS "nik";
