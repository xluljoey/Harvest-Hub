/*
  Warnings:

  - You are about to drop the column `bankAccountName` on the `FarmerProfile` table. All the data in the column will be lost.
  - You are about to drop the column `bankAccountNumber` on the `FarmerProfile` table. All the data in the column will be lost.
  - You are about to drop the column `bankName` on the `FarmerProfile` table. All the data in the column will be lost.
  - You are about to drop the column `payoutMethod` on the `FarmerProfile` table. All the data in the column will be lost.
  - You are about to drop the column `paymentReference` on the `Order` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "FarmerProfile" DROP COLUMN "bankAccountName",
DROP COLUMN "bankAccountNumber",
DROP COLUMN "bankName",
DROP COLUMN "payoutMethod";

-- AlterTable
ALTER TABLE "Order" DROP COLUMN "paymentReference";

-- CreateTable
CREATE TABLE "FarmerPayment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "farmerProfileId" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paymentReference" TEXT NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "momoProvider" TEXT,
    "momoNumber" TEXT,
    "transactionId" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FarmerPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FarmerPayment_paymentReference_key" ON "FarmerPayment"("paymentReference");

-- CreateIndex
CREATE INDEX "FarmerPayment_orderId_idx" ON "FarmerPayment"("orderId");

-- CreateIndex
CREATE INDEX "FarmerPayment_farmerProfileId_idx" ON "FarmerPayment"("farmerProfileId");

-- CreateIndex
CREATE INDEX "FarmerPayment_paymentStatus_idx" ON "FarmerPayment"("paymentStatus");

-- AddForeignKey
ALTER TABLE "FarmerPayment" ADD CONSTRAINT "FarmerPayment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmerPayment" ADD CONSTRAINT "FarmerPayment_farmerProfileId_fkey" FOREIGN KEY ("farmerProfileId") REFERENCES "FarmerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
