-- CreateEnum
CREATE TYPE "PayoutMethod" AS ENUM ('MOMO', 'BANK');

-- AlterTable
ALTER TABLE "FarmerProfile" ADD COLUMN     "bankAccountName" TEXT,
ADD COLUMN     "bankAccountNumber" TEXT,
ADD COLUMN     "bankName" TEXT,
ADD COLUMN     "momoName" TEXT,
ADD COLUMN     "momoNumber" TEXT,
ADD COLUMN     "momoProvider" TEXT,
ADD COLUMN     "payoutMethod" "PayoutMethod";
