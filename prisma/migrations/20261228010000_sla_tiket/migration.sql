-- AlterTable
ALTER TABLE "Kategori" ADD COLUMN     "slaJam" INTEGER;

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "diselesaikanAt" TIMESTAMP(3),
ADD COLUMN     "slaMendekatiAt" TIMESTAMP(3),
ADD COLUMN     "slaPengingatAt" TIMESTAMP(3),
ADD COLUMN     "slaPengingatKe" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "slaTerlampauiAt" TIMESTAMP(3),
ADD COLUMN     "tenggatAt" TIMESTAMP(3),
ADD COLUMN     "tertundaSejak" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Ticket_status_tenggatAt_idx" ON "Ticket"("status", "tenggatAt");
