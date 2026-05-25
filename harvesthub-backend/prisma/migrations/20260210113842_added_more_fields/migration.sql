/*
  Warnings:

  - The values [ADMIN] on the enum `UserRole` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `farmerId` on the `Product` table. All the data in the column will be lost.
  - Added the required column `farmerProfileId` to the `Product` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- AlterEnum
BEGIN;
CREATE TYPE "UserRole_new" AS ENUM ('BUYER', 'FARMER', 'RIDER');
ALTER TABLE "User" ALTER COLUMN "role" TYPE "UserRole_new" USING ("role"::text::"UserRole_new");
ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "public"."UserRole_old";
COMMIT;

-- AlterEnum
ALTER TYPE "VehicleType" ADD VALUE 'TRUCK';

-- AlterEnum
ALTER TYPE "VerificationStatus" ADD VALUE 'UNVERIFIED';

-- DropForeignKey
ALTER TABLE "Product" DROP CONSTRAINT "Product_farmerId_fkey";

-- AlterTable
ALTER TABLE "FarmerProfile" ADD COLUMN     "farmImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "verificationStatus" SET DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "farmerId",
ADD COLUMN     "farmerProfileId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "RiderProfile" ADD COLUMN     "driversLicenseNo" TEXT,
ALTER COLUMN "verificationStatus" SET DEFAULT 'PENDING',
ALTER COLUMN "availability" SET DEFAULT 'OFFLINE';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "accountStatus" "AccountStatus" NOT NULL DEFAULT 'ACTIVE';

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_farmerProfileId_fkey" FOREIGN KEY ("farmerProfileId") REFERENCES "FarmerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
