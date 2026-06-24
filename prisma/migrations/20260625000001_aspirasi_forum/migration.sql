-- Migration: aspirasi_forum
-- Creates the Aspirasi table and migrates ForumComment/ForumVote
-- from ticket-scoped (ticketId) to aspirasi-scoped (aspirasiId).
-- Also removes TicketVisibility enum/column (reverted from sync_schema_drift).

-- CreateTable Aspirasi
CREATE TABLE "Aspirasi" (
    "id" TEXT NOT NULL,
    "kode" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "lokasi" TEXT,
    "views" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "pelaporId" TEXT NOT NULL,

    CONSTRAINT "Aspirasi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Aspirasi_kode_key" ON "Aspirasi"("kode");
CREATE INDEX "Aspirasi_pelaporId_idx" ON "Aspirasi"("pelaporId");

-- AddForeignKey
ALTER TABLE "Aspirasi" ADD CONSTRAINT "Aspirasi_pelaporId_fkey"
    FOREIGN KEY ("pelaporId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Clean up old ticket-scoped forum rows (ticketId-linked; incompatible with new schema).
-- ForumVote first (FK → ForumComment), then ForumComment.
DELETE FROM "ForumVote";
DELETE FROM "ForumComment";

-- AlterTable Attachment: ticketId becomes nullable, add aspirasiId
ALTER TABLE "Attachment" ALTER COLUMN "ticketId" DROP NOT NULL;
ALTER TABLE "Attachment" ADD COLUMN "aspirasiId" TEXT;

-- CreateIndex
CREATE INDEX "Attachment_aspirasiId_idx" ON "Attachment"("aspirasiId");

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_aspirasiId_fkey"
    FOREIGN KEY ("aspirasiId") REFERENCES "Aspirasi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable ForumComment: replace ticketId with aspirasiId
ALTER TABLE "ForumComment" DROP CONSTRAINT "ForumComment_ticketId_fkey";
DROP INDEX "ForumComment_ticketId_idx";
ALTER TABLE "ForumComment" DROP COLUMN "ticketId";
ALTER TABLE "ForumComment" ADD COLUMN "aspirasiId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ForumComment" ALTER COLUMN "aspirasiId" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "ForumComment_aspirasiId_idx" ON "ForumComment"("aspirasiId");

-- AddForeignKey
ALTER TABLE "ForumComment" ADD CONSTRAINT "ForumComment_aspirasiId_fkey"
    FOREIGN KEY ("aspirasiId") REFERENCES "Aspirasi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable ForumVote: replace ticketId with aspirasiId
ALTER TABLE "ForumVote" DROP CONSTRAINT "ForumVote_ticketId_fkey";
DROP INDEX "ForumVote_userId_ticketId_key";
DROP INDEX "ForumVote_ticketId_idx";
ALTER TABLE "ForumVote" DROP COLUMN "ticketId";
ALTER TABLE "ForumVote" ADD COLUMN "aspirasiId" TEXT;

-- CreateIndex
CREATE INDEX "ForumVote_aspirasiId_idx" ON "ForumVote"("aspirasiId");
CREATE UNIQUE INDEX "ForumVote_userId_aspirasiId_key" ON "ForumVote"("userId", "aspirasiId");

-- AddForeignKey
ALTER TABLE "ForumVote" ADD CONSTRAINT "ForumVote_aspirasiId_fkey"
    FOREIGN KEY ("aspirasiId") REFERENCES "Aspirasi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable Ticket: remove visibilitas (reverted from sync_schema_drift migration)
DROP INDEX IF EXISTS "Ticket_visibilitas_idx";
ALTER TABLE "Ticket" DROP COLUMN IF EXISTS "visibilitas";

-- DropEnum TicketVisibility (no longer in schema.prisma)
DROP TYPE IF EXISTS "TicketVisibility";
