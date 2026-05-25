/*
  Warnings:

  - You are about to drop the column `deliveryFee` on the `Delivery` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "RiderType" AS ENUM ('IN_APP', 'EXTERNAL');

-- CreateEnum
CREATE TYPE "RiderAssignmentStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- AlterTable
ALTER TABLE "Delivery" DROP COLUMN "deliveryFee",
ADD COLUMN     "assignedAt" TIMESTAMP(3),
ADD COLUMN     "deliveredAt" TIMESTAMP(3),
ADD COLUMN     "externalCompany" TEXT,
ADD COLUMN     "externalPhone" TEXT,
ADD COLUMN     "externalRiderName" TEXT,
ADD COLUMN     "pickedUpAt" TIMESTAMP(3),
ADD COLUMN     "riderType" "RiderType" NOT NULL DEFAULT 'IN_APP';

-- CreateTable
CREATE TABLE "RiderAssignment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "riderId" TEXT NOT NULL,
    "status" "RiderAssignmentStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RiderAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RiderAssignment_orderId_idx" ON "RiderAssignment"("orderId");

-- CreateIndex
CREATE INDEX "RiderAssignment_riderId_status_idx" ON "RiderAssignment"("riderId", "status");

-- AddForeignKey
ALTER TABLE "RiderAssignment" ADD CONSTRAINT "RiderAssignment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiderAssignment" ADD CONSTRAINT "RiderAssignment_riderId_fkey" FOREIGN KEY ("riderId") REFERENCES "RiderProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
