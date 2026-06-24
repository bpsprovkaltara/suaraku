-- Migration: multi-role + mustChangePassword
-- Step 1: add new columns
ALTER TABLE "User" ADD COLUMN "roles" "Role"[] DEFAULT '{}';
ALTER TABLE "User" ADD COLUMN "mustChangePassword" boolean NOT NULL DEFAULT false;

-- Step 2: backfill roles from the existing scalar role column
UPDATE "User" SET "roles" = ARRAY["role"]::"Role"[];

-- Step 3: drop the old scalar role column
ALTER TABLE "User" DROP COLUMN "role";
