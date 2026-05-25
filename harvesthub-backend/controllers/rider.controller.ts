import { Response } from "express";
import prisma from "../prisma";
import { ApiResponse } from "../utils/api-response";
import { AuthRequest } from "../middleware/auth.middleware";
import { uploadToCloudinary } from "../utils/cloudinary.utils";
import { RiderAvailability } from "@prisma/client";

async function notifyAdminsOfRiderResubmission(
  riderId: string,
  riderName: string,
  reviewCount: number,
): Promise<void> {
  const admins = await prisma.admin.findMany({
    select: { id: true, email: true },
  });
}

export class RiderController {
  static async getMyProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const rider = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          riderProfile: {
            include: {
              deliveries: true,
              _count: { select: { deliveries: true } },
            },
          },
        },
      });

      if (!rider?.riderProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const { password, ...data } = rider;

      ApiResponse.success(res, data, "Profile retrieved");
    } catch (error) {
      console.error("Get rider profile error:", error);
      ApiResponse.error(res, "Failed to retrieve profile", 500);
    }
  }

  static async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const {
        fullName,
        email,
        city,
        location,
        region,
        vehicleType,
        vehiclePlateNumber,
        driversLicenseNo,
        idNumber,
      } = req.body;

      const files = req.files as {
        [field: string]: Express.Multer.File[];
      };

      const currentProfile = await prisma.riderProfile.findUnique({
        where: { userId },
        include: { user: { select: { fullName: true } } },
      });

      if (!currentProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const isVerified = currentProfile.verificationStatus === "VERIFIED";
      const isRejected = currentProfile.verificationStatus === "REJECTED";

      const userUpdate: Record<string, unknown> = {};
      const profileUpdate: Record<string, unknown> = {};

      if (isVerified) {
        if (email !== undefined) userUpdate.email = email || null;

        if (files?.avatar?.[0]) {
          const result = await uploadToCloudinary(
            files.avatar[0].buffer,
            "avatars/riders",
          );
          userUpdate.avatar = result.url;
        }

        if (region || vehicleType || idNumber) {
          ApiResponse.error(
            res,
            "Verified accounts cannot change region, vehicle type, or ID number. Contact support for assistance.",
            403,
          );
          return;
        }

        if (files?.idDocument?.[0] || files?.driversLicense?.[0]) {
          ApiResponse.error(
            res,
            "Verified accounts cannot re-upload verification documents.",
            403,
          );
          return;
        }

        if (city) profileUpdate.city = city;
        if (location) profileUpdate.location = location;
        if (vehiclePlateNumber !== undefined)
          profileUpdate.vehiclePlateNumber = vehiclePlateNumber || null;
        if (driversLicenseNo !== undefined)
          profileUpdate.driversLicenseNo = driversLicenseNo || null;

        if (files?.vehicleImage?.[0]) {
          const result = await uploadToCloudinary(
            files.vehicleImage[0].buffer,
            "vehicles",
          );
          profileUpdate.vehicleImage = result.url;
        }
      } else {
        if (fullName) userUpdate.fullName = fullName;
        if (email !== undefined) userUpdate.email = email || null;

        if (files?.avatar?.[0]) {
          const result = await uploadToCloudinary(
            files.avatar[0].buffer,
            "avatars/riders",
          );
          userUpdate.avatar = result.url;
        }

        if (city) profileUpdate.city = city;
        if (location) profileUpdate.location = location;
        if (region) profileUpdate.region = region;
        if (vehicleType) profileUpdate.vehicleType = vehicleType;
        if (vehiclePlateNumber !== undefined)
          profileUpdate.vehiclePlateNumber = vehiclePlateNumber || null;
        if (driversLicenseNo !== undefined)
          profileUpdate.driversLicenseNo = driversLicenseNo || null;
        if (idNumber) profileUpdate.idNumber = idNumber;

        if (files?.idDocument?.[0]) {
          const result = await uploadToCloudinary(
            files.idDocument[0].buffer,
            "documents/rider-ids",
          );
          profileUpdate.idDocument = result.url;
        }

        if (files?.driversLicense?.[0]) {
          const result = await uploadToCloudinary(
            files.driversLicense[0].buffer,
            "documents/drivers-licenses",
          );
          profileUpdate.driversLicense = result.url;
        }

        if (files?.vehicleImage?.[0]) {
          const result = await uploadToCloudinary(
            files.vehicleImage[0].buffer,
            "vehicles",
          );
          profileUpdate.vehicleImage = result.url;
        }

        if (isRejected) {
          const verificationFieldsUpdated =
            !!fullName ||
            !!region ||
            !!vehicleType ||
            !!idNumber ||
            !!files?.idDocument?.[0] ||
            !!files?.driversLicense?.[0] ||
            !!files?.vehicleImage?.[0];

          if (verificationFieldsUpdated) {
            profileUpdate.verificationStatus = "PENDING";
            profileUpdate.rejectionReason = null;
            profileUpdate.rejectedAt = null;
            profileUpdate.resubmittedAt = new Date();
            profileUpdate.isAvailable = false;
            profileUpdate.availability = RiderAvailability.OFFLINE;
          }
        }
      }

      if (
        Object.keys(userUpdate).length === 0 &&
        Object.keys(profileUpdate).length === 0
      ) {
        ApiResponse.error(res, "No changes to update", 400);
        return;
      }

      const updated = await prisma.$transaction(async (tx) => {
        if (Object.keys(userUpdate).length > 0) {
          await tx.user.update({ where: { id: userId }, data: userUpdate });
        }
        if (Object.keys(profileUpdate).length > 0) {
          await tx.riderProfile.update({
            where: { userId },
            data: profileUpdate,
          });
        }

        if (profileUpdate.verificationStatus === "PENDING" && isRejected) {
          await tx.riderProfile.update({
            where: { userId },
            data: { reviewCount: { increment: 1 } },
          });
        }

        return tx.user.findUnique({
          where: { id: userId },
          include: { riderProfile: true },
        });
      });
      if (profileUpdate.verificationStatus === "PENDING" && isRejected) {
        notifyAdminsOfRiderResubmission(
          userId,
          currentProfile.user.fullName,
          (currentProfile.reviewCount || 0) + 1,
        ).catch((err) =>
          console.error("Failed to notify admins of rider resubmission:", err),
        );
      }

      const { password, ...data } = updated!;

      let message = "Profile updated successfully";
      if (profileUpdate.verificationStatus === "PENDING" && isRejected) {
        message =
          "Profile updated and resubmitted for verification. You have been taken offline until re-verified.";
      }

      ApiResponse.success(res, data, message);
    } catch (error: unknown) {
      console.error("Update rider profile error:", error);
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code: string }).code === "P2002"
      ) {
        ApiResponse.error(res, "Email is already taken", 409);
        return;
      }
      ApiResponse.error(res, "Failed to update profile", 500);
    }
  }

  static async toggleAvailability(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const profile = await prisma.riderProfile.findUnique({
        where: { userId },
      });

      if (!profile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      if (profile.verificationStatus !== "VERIFIED") {
        ApiResponse.error(
          res,
          "Your account must be verified before you can go online",
          403,
        );
        return;
      }

      const newIsAvailable = !profile.isAvailable;

      const updated = await prisma.riderProfile.update({
        where: { userId },
        data: {
          isAvailable: newIsAvailable,
          availability: newIsAvailable
            ? RiderAvailability.ONLINE
            : RiderAvailability.OFFLINE,
        },
      });

      ApiResponse.success(
        res,
        {
          isAvailable: updated.isAvailable,
          availability: updated.availability,
        },
        `You are now ${
          updated.isAvailable
            ? "online and available for deliveries"
            : "offline"
        }`,
      );
    } catch (error) {
      console.error("Toggle availability error:", error);
      ApiResponse.error(res, "Failed to update availability", 500);
    }
  }

  static async getVerificationStatus(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const profile = await prisma.riderProfile.findUnique({
        where: { userId },
        select: {
          verificationStatus: true,
          rejectionReason: true,
          rejectedAt: true,
          resubmittedAt: true,
          reviewCount: true,
          idDocument: true,
          driversLicense: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!profile) {
        ApiResponse.error(res, "Profile not found", 404);
        return;
      }

      const statusMessages: Record<string, string> = {
        PENDING:
          profile.reviewCount && profile.reviewCount > 0
            ? `Your resubmitted documents are being reviewed (Review #${profile.reviewCount}). This usually takes 1-2 business days.`
            : "Your verification is being reviewed. This usually takes 1-2 business days.",
        VERIFIED:
          "Your account is verified. You can go online and accept deliveries.",
        REJECTED:
          "Your verification was rejected. Please update your details and resubmit.",
        UNVERIFIED:
          "Please upload your ID and drivers license to start verification.",
      };

      ApiResponse.success(
        res,
        {
          verificationStatus: profile.verificationStatus,
          rejectionReason: profile.rejectionReason,
          rejectedAt: profile.rejectedAt?.toISOString() || null,
          resubmittedAt: profile.resubmittedAt?.toISOString() || null,
          reviewCount: profile.reviewCount || 0,
          hasIdDocument: !!profile.idDocument,
          hasDriversLicense: !!profile.driversLicense,
          message: statusMessages[profile.verificationStatus],
        },
        "Verification status retrieved",
      );
    } catch (error) {
      console.error("Get verification status error:", error);
      ApiResponse.error(res, "Failed to get verification status", 500);
    }
  }

  static async getVerifiedRiders(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const {
        search,
        region,
        sortBy = "rating",
        sortOrder = "desc",
        page = "1",
        limit = "20",
        vehicleType,
      } = req.query;

      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.min(
        50,
        Math.max(1, parseInt(limit as string, 10) || 20),
      );
      const skip = (pageNum - 1) * limitNum;

      const whereClause: any = {
        verificationStatus: "VERIFIED",
        user: {
          accountStatus: "ACTIVE",
        },
      };

      if (search) {
        const searchStr = search as string;
        whereClause.OR = [
          {
            user: {
              fullName: { contains: searchStr, mode: "insensitive" },
            },
          },
          {
            user: {
              username: { contains: searchStr, mode: "insensitive" },
            },
          },
          { city: { contains: searchStr, mode: "insensitive" } },
          { location: { contains: searchStr, mode: "insensitive" } },
        ];
      }

      if (region) {
        whereClause.region = region as string;
      }

      if (vehicleType) {
        whereClause.vehicleType = vehicleType as string;
      }

      let orderBy: any;
      const order = sortOrder === "asc" ? "asc" : "desc";

      switch (sortBy) {
        case "rating":
          orderBy = { rating: order };
          break;
        case "totalDeliveries":
          orderBy = { totalDeliveries: order };
          break;
        case "newest":
          orderBy = { createdAt: "desc" };
          break;
        case "name":
          orderBy = { user: { fullName: order } };
          break;
        default:
          orderBy = { rating: "desc" };
      }

      const total = await prisma.riderProfile.count({ where: whereClause });

      const riderProfiles = await prisma.riderProfile.findMany({
        where: whereClause,
        select: {
          id: true,
          vehicleType: true,
          vehiclePlateNumber: true,
          vehicleImage: true,
          driversLicenseNo: true,
          location: true,
          city: true,
          region: true,
          isAvailable: true,
          availability: true,
          rating: true,
          totalDeliveries: true,
          verificationStatus: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              fullName: true,
              username: true,
              avatar: true,
              phone: true,
              createdAt: true,
            },
          },
        },
        orderBy,
        skip,
        take: limitNum,
      });

      const data = riderProfiles.map((profile) => ({
        id: profile.id,
        vehicleType: profile.vehicleType,
        vehicleNumber: profile.vehiclePlateNumber || "",
        licenseNumber: profile.driversLicenseNo || "",
        location: profile.city
          ? `${profile.city}, ${profile.location}`
          : profile.location,
        region: profile.region,
        isAvailable: profile.isAvailable,
        availability: profile.availability,
        rating: profile.rating,
        totalDeliveries: profile.totalDeliveries,
        verificationStatus: profile.verificationStatus,
        riderImages: profile.vehicleImage ? [profile.vehicleImage] : [],
        createdAt: profile.createdAt,
        user: profile.user,
      }));

      const totalPages = Math.ceil(total / limitNum);

      res.status(200).json({
        success: true,
        data,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages,
          hasNext: pageNum < totalPages,
          hasPrev: pageNum > 1,
        },
      });
    } catch (error) {
      console.error("Error fetching verified riders:", error);
      ApiResponse.error(res, "Failed to fetch riders", 500);
    }
  }

  static async getRiderById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const riderId = req.params.id as string;

      if (!riderId) {
        ApiResponse.error(res, "Rider ID is required", 400);
        return;
      }

      const riderProfile = await prisma.riderProfile.findFirst({
        where: {
          id: riderId,
          verificationStatus: "VERIFIED",
          user: {
            accountStatus: "ACTIVE",
          },
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              username: true,
              avatar: true,
              phone: true,
              createdAt: true,
            },
          },
        },
      });

      if (!riderProfile) {
        ApiResponse.error(res, "Rider not found", 404);
        return;
      }

      const data = {
        id: riderProfile.id,
        vehicleType: riderProfile.vehicleType,
        vehicleNumber: riderProfile.vehiclePlateNumber || "",
        licenseNumber: riderProfile.driversLicenseNo || "",
        location: riderProfile.city
          ? `${riderProfile.city}, ${riderProfile.location}`
          : riderProfile.location,
        region: riderProfile.region,
        isAvailable: riderProfile.isAvailable,
        availability: riderProfile.availability,
        rating: riderProfile.rating,
        totalDeliveries: riderProfile.totalDeliveries,
        verificationStatus: riderProfile.verificationStatus,
        riderImages: riderProfile.vehicleImage
          ? [riderProfile.vehicleImage]
          : [],
        createdAt: riderProfile.createdAt,
        user: riderProfile.user,
      };

      ApiResponse.success(res, data, "Rider details retrieved successfully");
    } catch (error) {
      console.error("Get rider by ID error:", error);
      ApiResponse.error(res, "Failed to fetch rider details", 500);
    }
  }
}
