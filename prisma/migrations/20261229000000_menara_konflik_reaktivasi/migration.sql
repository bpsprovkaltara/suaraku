-- AlterTable
ALTER TABLE "User" ADD COLUMN     "dinonaktifkanMenara" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "MenaraSyncState" ADD COLUMN     "conflicts" JSONB NOT NULL DEFAULT '[]';
