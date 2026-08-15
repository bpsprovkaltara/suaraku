-- CreateEnum
CREATE TYPE "JenisKelamin" AS ENUM ('LAKI_LAKI', 'PEREMPUAN');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "jenisKelamin" "JenisKelamin",
ALTER COLUMN "roles" DROP DEFAULT;
