
import { Response } from "express";
import prisma from "../prisma";
import { ApiResponse } from "../utils/api-response";
import { AuthRequest } from "../middleware/auth.middleware";
import { uploadToCloudinary } from "../utils/cloudinary.utils";
import { GhanaRegion } from "@prisma/client";

export class BuyerController {
  static async getMyProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyer = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          buyerProfile: {
            include: {
              orders: true,
              addresses: true,
              _count: { select: { orders: true } },
            },
          },
        },
      });

      if (!buyer?.buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const { password, ...data } = buyer;

      const totalSpent = buyer.buyerProfile.orders.reduce(
        (sum, order) => sum + order.totalAmount,
        0,
      );

      ApiResponse.success(
        res,
        {
          ...data,
          totalOrders: buyer.buyerProfile._count.orders,
          totalSpent,
        },
        "Profile retrieved",
      );
    } catch (error) {
      console.error("Get buyer profile error:", error);
      ApiResponse.error(res, "Failed to retrieve profile", 500);
    }
  }

  static async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { fullName, email } = req.body;

      const files = req.files as {
        [field: string]: Express.Multer.File[];
      };

      const updateData: any = {};
      if (fullName) updateData.fullName = fullName;
      if (email !== undefined) updateData.email = email || null;

      if (files?.avatar?.[0]) {
        const result = await uploadToCloudinary(
          files.avatar[0].buffer,
          "avatars/buyers",
        );
        updateData.avatar = result.url;
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: updateData,
        include: {
          buyerProfile: {
            include: {
              orders: true,
              addresses: true,
            },
          },
        },
      });

      const { password, ...data } = updated;

      ApiResponse.success(res, data, "Profile updated successfully");
    } catch (error: any) {
      console.error("Update buyer profile error:", error);
      if (error.code === "P2002") {
        ApiResponse.error(res, "Email is already taken", 409);
        return;
      }
      ApiResponse.error(res, "Failed to update profile", 500);
    }
  }

  static async addAddress(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { label, fullAddress, city, region, isDefault, phone } = req.body;

      if (!label || !fullAddress || !city || !region) {
        ApiResponse.error(
          res,
          "Label, full address, city, and region are required",
          400,
        );
        return;
      }

      const buyerProfile = await prisma.buyerProfile.findUnique({
        where: { userId },
      });

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      if (isDefault) {
        await prisma.address.updateMany({
          where: { buyerId: buyerProfile.id },
          data: { isDefault: false },
        });
      }

      const address = await prisma.address.create({
        data: {
          buyerId: buyerProfile.id,
          label,
          fullAddress,
          city,
          region,
          phone: phone || null,
          isDefault: isDefault || false,
        },
      });

      ApiResponse.success(res, address, "Address added successfully", 201);
    } catch (error) {
      console.error("Add address error:", error);
      ApiResponse.error(res, "Failed to add address", 500);
    }
  }

  static async getAddresses(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await prisma.buyerProfile.findUnique({
        where: { userId },
        include: { addresses: true },
      });

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      ApiResponse.success(res, buyerProfile.addresses, "Addresses retrieved");
    } catch (error) {
      console.error("Get addresses error:", error);
      ApiResponse.error(res, "Failed to retrieve addresses", 500);
    }
  }

  static async updateAddress(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const addressId = req.params.id as string;

      const { label, fullAddress, city, region, phone, isDefault } = req.body;

      const buyerProfile = await prisma.buyerProfile.findUnique({
        where: { userId },
      });
      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const existing = await prisma.address.findFirst({
        where: { id: addressId, buyerId: buyerProfile.id },
      });

      if (!existing) {
        ApiResponse.error(res, "Address not found", 404);
        return;
      }

      if (isDefault === true || isDefault === "true") {
        await prisma.address.updateMany({
          where: { buyerId: buyerProfile.id },
          data: { isDefault: false },
        });
      }

      const updated = await prisma.address.update({
        where: { id: addressId },
        data: {
          ...(label !== undefined && { label }),
          ...(fullAddress !== undefined && { fullAddress }),
          ...(city !== undefined && { city }),
          ...(region !== undefined && { region: region as GhanaRegion }),
          ...(phone !== undefined && { phone: phone || null }),
          ...(isDefault !== undefined && {
            isDefault: isDefault === true || isDefault === "true",
          }),
        },
      });

      ApiResponse.success(res, updated, "Address updated successfully");
    } catch (error) {
      console.error("Update address error:", error);
      ApiResponse.error(res, "Failed to update address", 500);
    }
  }

  static async deleteAddress(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const addressId = req.params.id as string;

      const buyerProfile = await prisma.buyerProfile.findUnique({
        where: { userId },
      });
      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const existing = await prisma.address.findFirst({
        where: { id: addressId, buyerId: buyerProfile.id },
      });

      if (!existing) {
        ApiResponse.error(res, "Address not found", 404);
        return;
      }

      await prisma.address.delete({ where: { id: addressId } });
      if (existing.isDefault) {
        const next = await prisma.address.findFirst({
          where: { buyerId: buyerProfile.id },
          orderBy: { createdAt: "asc" },
        });

        if (next) {
          await prisma.address.update({
            where: { id: next.id },
            data: { isDefault: true },
          });
        }
      }

      ApiResponse.success(res, null, "Address deleted successfully");
    } catch (error) {
      console.error("Delete address error:", error);
      ApiResponse.error(res, "Failed to delete address", 500);
    }
  }

  static async setDefaultAddress(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const addressId = req.params.id as string;

      const buyerProfile = await prisma.buyerProfile.findUnique({
        where: { userId },
      });
      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const existing = await prisma.address.findFirst({
        where: { id: addressId, buyerId: buyerProfile.id },
      });

      if (!existing) {
        ApiResponse.error(res, "Address not found", 404);
        return;
      }

      await prisma.$transaction([
        prisma.address.updateMany({
          where: { buyerId: buyerProfile.id },
          data: { isDefault: false },
        }),
        prisma.address.update({
          where: { id: addressId },
          data: { isDefault: true },
        }),
      ]);

      const updatedList = await prisma.address.findMany({
        where: { buyerId: buyerProfile.id },
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      });

      ApiResponse.success(res, updatedList, "Default address updated");
    } catch (error) {
      console.error("Set default address error:", error);
      ApiResponse.error(res, "Failed to set default address", 500);
    }
  }
}
