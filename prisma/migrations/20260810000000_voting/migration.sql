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