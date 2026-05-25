
import { Request, Response } from "express";
import { Prisma, AccountStatus, VerificationStatus } from "@prisma/client";
import prisma from "../prisma";
import { NotificationService } from "../services/notification.service";

export class AdminFarmerController {
  static getAllFarmers = async (req: Request, res: Response) => {
    try {
      const {
        page = "1",
        limit = "20",
        search = "",
        status = "",
        verification = "",
      } = req.query;

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      const where: Prisma.UserWhereInput = {
        role: "FARMER",
        farmerProfile: { isNot: null },
      };

      if (search) {
        const searchStr = search as string;
        where.OR = [
          { fullName: { contains: searchStr, mode: "insensitive" } },
          { username: { contains: searchStr, mode: "insensitive" } },
          { email: { contains: searchStr, mode: "insensitive" } },
          { phone: { contains: searchStr, mode: "insensitive" } },
          {
            farmerProfile: {
              farmName: { contains: searchStr, mode: "insensitive" },
            },
          },
          {
            farmerProfile: {
              location: { contains: searchStr, mode: "insensitive" },
            },
          },
        ];
      }

      if (status) {
        const statusMap: Record<string, AccountStatus> = {
          active: "ACTIVE",
          suspended: "SUSPENDED",
          inactive: "INACTIVE",
        };
        const mapped = statusMap[status as string];
        if (mapped) {
          where.accountStatus = mapped;
        }
      }

      if (verification) {
        const verificationMap: Record<string, VerificationStatus> = {
          verified: "VERIFIED",
          pending: "PENDING",
          rejected: "REJECTED",
        };
        const mapped = verificationMap[verification as string];
        if (mapped) {
          where.farmerProfile = {
            ...(where.farmerProfile as Prisma.FarmerProfileWhereInput),
            verificationStatus: mapped,
          };
        }
      }

      const [farmers, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: limitNum,
          orderBy: { createdAt: "desc" },
          include: {
            farmerProfile: {
              include: {
                products: true,
              },
            },
          },
        }),
        prisma.user.count({ where }),
      ]);

      const [
        totalAll,
        totalActive,
        totalSuspended,
        totalPending,
        totalVerified,
        totalRejected,
      ] = await Promise.all([
        prisma.user.count({
          where: { role: "FARMER", farmerProfile: { isNot: null } },
        }),
        prisma.user.count({
          where: {
            role: "FARMER",
            accountStatus: "ACTIVE",
            farmerProfile: { isNot: null },
          },
        }),
        prisma.user.count({
          where: {
            role: "FARMER",
            accountStatus: "SUSPENDED",
            farmerProfile: { isNot: null },
          },
        }),
        prisma.user.count({
          where: {
            role: "FARMER",
            farmerProfile: { verificationStatus: "PENDING" },
          },
        }),
        prisma.user.count({
          where: {
            role: "FARMER",
            farmerProfile: { verificationStatus: "VERIFIED" },
          },
        }),
        prisma.user.count({
          where: {
            role: "FARMER",
            farmerProfile: { verificationStatus: "REJECTED" },
          },
        }),
      ]);

      const transformedFarmers = farmers.map((farmer) => ({
        id: farmer.id,
        name: farmer.fullName,
        username: farmer.username,
        email: farmer.email || "",
        phone: farmer.phone,
        avatar: farmer.avatar || "",
        accountStatus: farmer.accountStatus.toLowerCase(),
        suspensionReason: farmer.suspensionReason,
        suspendedAt: farmer.suspendedAt?.toISOString() || null,
        joined: farmer.createdAt.toISOString(),
        farm: farmer.farmerProfile?.farmName || "",
        location: farmer.farmerProfile?.location || "",
        region: farmer.farmerProfile?.region || "",
        verification:
          farmer.farmerProfile?.verificationStatus.toLowerCase() || "pending",
        rejectionReason: farmer.farmerProfile?.rejectionReason || null,
        rejectedAt: farmer.farmerProfile?.rejectedAt?.toISOString() || null,
        resubmittedAt:
          farmer.farmerProfile?.resubmittedAt?.toISOString() || null, 
        bio: farmer.farmerProfile?.bio || "",
        idDocument: farmer.farmerProfile?.idDocument || "",
        farmPhotos: farmer.farmerProfile?.farmImages || [],
        rating: farmer.farmerProfile?.rating || 0,
        totalSales: farmer.farmerProfile?.totalSales || 0,
        products: farmer.farmerProfile?.products?.length || 0,
      }));

      res.json({
        success: true,
        data: {
          farmers: transformedFarmers,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
          },
          counts: {
            all: totalAll,
            active: totalActive,
            suspended: totalSuspended,
            pending: totalPending,
            verified: totalVerified,
            rejected: totalRejected,
          },
        },
      });
    } catch (error) {
      console.error("Get all farmers error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch farmers",
      });
    }
  };

  static getFarmerById = async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;

      const farmer = await prisma.user.findFirst({
        where: { id, role: "FARMER" },
        include: {
          farmerProfile: {
            include: {
              products: true,
            },
          },
        },
      });

      if (!farmer) {
        return res.status(404).json({
          success: false,
          message: "Farmer not found",
        });
      }

      res.json({
        success: true,
        data: {
          id: farmer.id,
          name: farmer.fullName,
          username: farmer.username,
          email: farmer.email || "",
          phone: farmer.phone,
          avatar: farmer.avatar || "",
          accountStatus: farmer.accountStatus.toLowerCase(),
          suspensionReason: farmer.suspensionReason,
          suspendedAt: farmer.suspendedAt?.toISOString() || null,
          joined: farmer.createdAt.toISOString(),
          farm: farmer.farmerProfile?.farmName || "",
          location: farmer.farmerProfile?.location || "",
          region: farmer.farmerProfile?.region || "",
          verification:
            farmer.farmerProfile?.verificationStatus.toLowerCase() || "pending",
          rejectionReason: farmer.farmerProfile?.rejectionReason || null,
          rejectedAt: farmer.farmerProfile?.rejectedAt?.toISOString() || null,
          bio: farmer.farmerProfile?.bio || "",
          idDocument: farmer.farmerProfile?.idDocument || "",
          farmPhotos: farmer.farmerProfile?.farmImages || [],
          rating: farmer.farmerProfile?.rating || 0,
          totalSales: farmer.farmerProfile?.totalSales || 0,
          products: farmer.farmerProfile?.products?.length || 0,
        },
      });
    } catch (error) {
      console.error("Get farmer by id error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch farmer details",
      });
    }
  };

  static approveFarmer = async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;

      const farmer = await prisma.user.findFirst({
        where: { id, role: "FARMER" },
        include: { farmerProfile: true },
      });

      if (!farmer || !farmer.farmerProfile) {
        return res.status(404).json({
          success: false,
          message: "Farmer not found",
        });
      }

      if (farmer.farmerProfile.verificationStatus === "VERIFIED") {
        return res.status(400).json({
          success: false,
          message: "Farmer is already verified",
        });
      }

      await prisma.$transaction([
        prisma.farmerProfile.update({
          where: { userId: id },
          data: {
            verificationStatus: "VERIFIED",
            rejectionReason: null,
            rejectedAt: null,
          },
        }),
        prisma.user.update({
          where: { id },
          data: {
            accountStatus: "ACTIVE",
            suspensionReason: null,
            suspendedAt: null,
          },
        }),
      ]);


      await NotificationService.notifyFarmerApproved(id);

      res.json({
        success: true,
        message: `${farmer.fullName} has been approved successfully`,
      });
    } catch (error) {
      console.error("Approve farmer error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to approve farmer",
      });
    }
  };

  static rejectFarmer = async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const { reason } = req.body;

      if (!reason || !reason.trim()) {
        return res.status(400).json({
          success: false,
          message: "Rejection reason is required",
        });
      }

      const farmer = await prisma.user.findFirst({
        where: { id, role: "FARMER" },
        include: { farmerProfile: true },
      });

      if (!farmer || !farmer.farmerProfile) {
        return res.status(404).json({
          success: false,
          message: "Farmer not found",
        });
      }

      await prisma.$transaction([
        prisma.farmerProfile.update({
          where: { userId: id },
          data: {
            verificationStatus: "REJECTED",
            rejectionReason: reason.trim(),
            rejectedAt: new Date(),
          },
        }),
        prisma.user.update({
          where: { id },
          data: { accountStatus: "INACTIVE" },
        }),
      ]);


      await NotificationService.notifyFarmerRejected(id, reason.trim());

      res.json({
        success: true,
        message: `${farmer.fullName}'s application has been rejected`,
      });
    } catch (error) {
      console.error("Reject farmer error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to reject farmer",
      });
    }
  };

  static suspendFarmer = async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const { reason } = req.body;

      if (!reason || !reason.trim()) {
        return res.status(400).json({
          success: false,
          message: "Suspension reason is required",
        });
      }

      const farmer = await prisma.user.findFirst({
        where: { id, role: "FARMER" },
      });

      if (!farmer) {
        return res.status(404).json({
          success: false,
          message: "Farmer not found",
        });
      }

      if (farmer.accountStatus === "SUSPENDED") {
        return res.status(400).json({
          success: false,
          message: "Farmer is already suspended",
        });
      }

      await prisma.user.update({
        where: { id },
        data: {
          accountStatus: "SUSPENDED",
          suspensionReason: reason.trim(),
          suspendedAt: new Date(),
        },
      });


      await NotificationService.notifyAccountSuspended(id, reason.trim());

      res.json({
        success: true,
        message: `${farmer.fullName}'s account has been suspended`,
      });
    } catch (error) {
      console.error("Suspend farmer error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to suspend farmer",
      });
    }
  };

  static reactivateFarmer = async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;

      const farmer = await prisma.user.findFirst({
        where: { id, role: "FARMER" },
      });

      if (!farmer) {
        return res.status(404).json({
          success: false,
          message: "Farmer not found",
        });
      }

      if (farmer.accountStatus === "ACTIVE") {
        return res.status(400).json({
          success: false,
          message: "Farmer is already active",
        });
      }

      await prisma.user.update({
        where: { id },
        data: {
          accountStatus: "ACTIVE",
          suspensionReason: null,
          suspendedAt: null,
        },
      });

      await NotificationService.notifyAccountReactivated(id);

      res.json({
        success: true,
        message: `${farmer.fullName}'s account has been reactivated`,
      });
    } catch (error) {
      console.error("Reactivate farmer error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to reactivate farmer",
      });
    }
  };
}
