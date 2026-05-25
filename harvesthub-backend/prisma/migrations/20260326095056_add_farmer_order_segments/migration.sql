/*
  Warnings:

  - You are about to drop the column `orderId` on the `Delivery` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `Order` table. All the data in the column will be lost.
  - You are about to drop the column `orderId` on the `RiderAssignment` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[segmentId]` on the table `Delivery` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `segmentId` to the `Delivery` table without a default value. This is not possible if the table is not empty.
  - Added the required column `segmentId` to the `RiderAssignment` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Delivery" DROP CONSTRAINT "Delivery_orderId_fkey";

-- DropForeignKey
ALTER TABLE "RiderAssignment" DROP CONSTRAINT "RiderAssignment_orderId_fkey";

-- DropIndex
DROP INDEX "Delivery_orderId_key";

-- DropIndex
DROP INDEX "Order_status_idx";

-- DropIndex
DROP INDEX "RiderAssignment_orderId_idx";

-- AlterTable
ALTER TABLE "Delivery" DROP COLUMN "orderId",
ADD COLUMN     "segmentId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Order" DROP COLUMN "status",
ADD COLUMN     "overallStatus" "OrderStatus";

-- AlterTable
ALTER TABLE "RiderAssignment" DROP COLUMN "orderId",
ADD COLUMN     "segmentId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "FarmerOrderSegment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "farmerProfileId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "deliveryStatus" "DeliveryStatus",
    "riderId" TEXT,
    "riderType" "RiderType",
    "externalRiderName" TEXT,
    "externalCompany" TEXT,
    "externalPhone" TEXT,
    "assignedAt" TIMESTAMP(3),
    "pickedUpAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FarmerOrderSegment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FarmerOrderSegment_orderId_idx" ON "FarmerOrderSegment"("orderId");

-- CreateIndex
CREATE INDEX "FarmerOrderSegment_farmerProfileId_idx" ON "FarmerOrderSegment"("farmerProfileId");

-- CreateIndex
CREATE INDEX "FarmerOrderSegment_status_idx" ON "FarmerOrderSegment"("status");

-- CreateIndex
CREATE UNIQUE INDEX "FarmerOrderSegment_orderId_farmerProfileId_key" ON "FarmerOrderSegment"("orderId", "farmerProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "Delivery_segmentId_key" ON "Delivery"("segmentId");

-- CreateIndex
CREATE INDEX "RiderAssignment_segmentId_idx" ON "RiderAssignment"("segmentId");

-- AddForeignKey
ALTER TABLE "FarmerOrderSegment" ADD CONSTRAINT "FarmerOrderSegment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmerOrderSegment" ADD CONSTRAINT "FarmerOrderSegment_farmerProfileId_fkey" FOREIGN KEY ("farmerProfileId") REFERENCES "FarmerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmerOrderSegment" ADD CONSTRAINT "FarmerOrderSegment_riderId_fkey" FOREIGN KEY ("riderId") REFERENCES "RiderProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "FarmerOrderSegment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiderAssignment" ADD CONSTRAINT "RiderAssignment_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "FarmerOrderSegment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
