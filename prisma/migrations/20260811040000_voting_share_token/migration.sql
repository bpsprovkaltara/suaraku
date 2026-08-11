-- AddColumn
ALTER TABLE "Voting" ADD COLUMN "shareToken" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Voting_shareToken_key" ON "Voting"("shareToken");
