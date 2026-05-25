/*
  Warnings:

  - Added the required column `reviewCount` to the `RiderProfile` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'PRODUCT_APPROVED';
ALTER TYPE "NotificationType" ADD VALUE 'PRODUCT_REJECTED';

-- AlterTable
ALTER TABLE "RiderProfile" ADD COLUMN     "resubmittedAt" TIMESTAMP(3),
ADD COLUMN     "reviewCount" INTEGER NOT NULL;
