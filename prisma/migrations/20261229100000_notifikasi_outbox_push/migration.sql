-- CreateEnum
CREATE TYPE "KanalNotifikasi" AS ENUM ('PUSH', 'WA');

-- CreateEnum
CREATE TYPE "StatusKiriman" AS ENUM ('MENUNGGU', 'MENGIRIM', 'TERKIRIM', 'GAGAL', 'DILEWATI');

-- CreateEnum
CREATE TYPE "PlatformPerangkat" AS ENUM ('WEB', 'ANDROID', 'IOS');

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "pengingatKonfirmasiAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "waDimatikan" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "PerangkatPush" (
    "id" TEXT NOT NULL,
    "fid" TEXT NOT NULL,
    "platform" "PlatformPerangkat" NOT NULL DEFAULT 'WEB',
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,

    CONSTRAINT "PerangkatPush_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KirimanNotifikasi" (
    "id" TEXT NOT NULL,
    "kanal" "KanalNotifikasi" NOT NULL,
    "kunci" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "teks" TEXT NOT NULL,
    "tautan" TEXT NOT NULL,
    "topik" TEXT,
    "mendesak" BOOLEAN NOT NULL DEFAULT false,
    "wajib" BOOLEAN NOT NULL DEFAULT false,
    "syaratBelumDibaca" BOOLEAN NOT NULL DEFAULT false,
    "status" "StatusKiriman" NOT NULL DEFAULT 'MENUNGGU',
    "percobaan" INTEGER NOT NULL DEFAULT 0,
    "jadwalAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diklaimAt" TIMESTAMP(3),
    "terkirimAt" TIMESTAMP(3),
    "alasan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "notificationId" TEXT,
    "ticketId" TEXT,

    CONSTRAINT "KirimanNotifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PerangkatPush_fid_key" ON "PerangkatPush"("fid");

-- CreateIndex
CREATE INDEX "PerangkatPush_userId_idx" ON "PerangkatPush"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "KirimanNotifikasi_kunci_key" ON "KirimanNotifikasi"("kunci");

-- CreateIndex
CREATE INDEX "KirimanNotifikasi_status_jadwalAt_idx" ON "KirimanNotifikasi"("status", "jadwalAt");

-- CreateIndex
CREATE INDEX "KirimanNotifikasi_userId_idx" ON "KirimanNotifikasi"("userId");

-- CreateIndex
CREATE INDEX "KirimanNotifikasi_ticketId_idx" ON "KirimanNotifikasi"("ticketId");

-- AddForeignKey
ALTER TABLE "PerangkatPush" ADD CONSTRAINT "PerangkatPush_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KirimanNotifikasi" ADD CONSTRAINT "KirimanNotifikasi_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KirimanNotifikasi" ADD CONSTRAINT "KirimanNotifikasi_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "Notification"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KirimanNotifikasi" ADD CONSTRAINT "KirimanNotifikasi_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

