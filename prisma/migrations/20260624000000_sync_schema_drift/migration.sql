-- CreateEnum
CREATE TYPE "TicketVisibility" AS ENUM ('PRIVAT', 'PUBLIK');

-- CreateEnum
CREATE TYPE "WaStatus" AS ENUM ('QUEUED', 'SENT', 'FAILED', 'EXPIRED');

-- AlterTable
ALTER TABLE "Attachment" ADD COLUMN     "eventId" TEXT,
ADD COLUMN     "uploadedById" TEXT;

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "visibilitas" "TicketVisibility" NOT NULL DEFAULT 'PRIVAT';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "nomorWa" TEXT;

-- CreateTable
CREATE TABLE "FeedbackKategori" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "deskripsi" TEXT,
    "icon" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeedbackKategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WaNotification" (
    "id" TEXT NOT NULL,
    "reminderId" TEXT,
    "phone" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "WaStatus" NOT NULL DEFAULT 'QUEUED',
    "idempotencyKey" TEXT NOT NULL,
    "lastError" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ticketId" TEXT,
    "recipientUserId" TEXT,

    CONSTRAINT "WaNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FeedbackKategori_slug_key" ON "FeedbackKategori"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "WaNotification_idempotencyKey_key" ON "WaNotification"("idempotencyKey");

-- CreateIndex
CREATE INDEX "WaNotification_reminderId_idx" ON "WaNotification"("reminderId");

-- CreateIndex
CREATE INDEX "WaNotification_ticketId_idx" ON "WaNotification"("ticketId");

-- CreateIndex
CREATE INDEX "Attachment_eventId_idx" ON "Attachment"("eventId");

-- CreateIndex
CREATE INDEX "Ticket_visibilitas_idx" ON "Ticket"("visibilitas");

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "TicketEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WaNotification" ADD CONSTRAINT "WaNotification_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WaNotification" ADD CONSTRAINT "WaNotification_recipientUserId_fkey" FOREIGN KEY ("recipientUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
