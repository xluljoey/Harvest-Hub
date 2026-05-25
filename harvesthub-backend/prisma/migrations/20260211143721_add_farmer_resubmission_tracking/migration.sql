-- AlterTable
ALTER TABLE "FarmerProfile" ADD COLUMN     "resubmittedAt" TIMESTAMP(3),
ADD COLUMN     "reviewCount" INTEGER NOT NULL DEFAULT 0;
