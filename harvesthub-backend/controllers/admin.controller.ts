
import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../prisma";

import { ApiResponse } from "../utils/api-response";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  AccountStatus,
  VerificationStatus,
  RiderAvailability,
} from "@prisma/client";

export const adminLogin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const admin = await prisma.admin.findUnique({
      where: { email },
    });

    if (!admin) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ adminId: admin.id }, process.env.JWT_SECRET!, {
      expiresIn: "7d",
    });

    res.json({
      message: "Login successful",
      token,
    });
  } catch (error) {
    res.status(500).json({ message: "Admin login failed" });
  }
};

export const getAdminProfile = async (req: Request, res: Response) => {
  try {
    const adminId = (req as any).adminId;

    const admin = await prisma.admin.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        email: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.json(admin);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch admin profile" });
  }
};

export class AdminController {
  static async getDashboardStats(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const [
        totalFarmers,
        totalBuyers,
        totalRiders,
        pendingFarmerVerifications,
        pendingRiderVerifications,
        verifiedFarmers,
        verifiedRiders,
        suspendedAccounts,
        activeBuyers,
        activeRidersOnline,
      ] = await Promise.all([
        prisma.user.count({ where: { role: "FARMER" } }),
        prisma.user.count({ where: { role: "BUYER" } }),
        prisma.user.count({ where: { role: "RIDER" } }),
        prisma.farmerProfile.count({
          where: { verificationStatus: "PENDING" },
        }),
        prisma.riderProfile.count({
          where: { verificationStatus: "PENDING" },
        }),
        prisma.farmerProfile.count({
          where: { verificationStatus: "VERIFIED" },
        }),
        prisma.riderProfile.count({
          where: { verificationStatus: "VERIFIED" },
        }),
        prisma.user.count({ where: { accountStatus: "SUSPENDED" } }),
        prisma.user.count({
          where: { role: "BUYER", accountStatus: "ACTIVE" },
        }),
        prisma.riderProfile.count({ where: { isAvailable: true } }),
      ]);

      ApiResponse.success(
        res,
        {
          totalUsers: totalFarmers + totalBuyers + totalRiders,
          totalFarmers,
          totalBuyers,
          totalRiders,
          pendingVerifications:
            pendingFarmerVerifications + pendingRiderVerifications,
          pendingFarmerVerifications,
          pendingRiderVerifications,
          verifiedFarmers,
          verifiedRiders,
          suspendedAccounts,
          activeBuyers,
          activeRidersOnline,
        },
        "Dashboard stats retrieved"
      );
    } catch (error) {
      console.error("Dashboard stats error:", error);
      ApiResponse.error(res, "Failed to retrieve stats", 500);
    }
  }

  static async getAllFarmers(req: AuthRequest, res: Response): Promise<void> {
    try {
      const {
        page = "1",
        limit = "10",
        search,
        region,
        verificationStatus,
        accountStatus,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      const where: any = { role: "FARMER" };

      if (search) {
        const s = search as string;
        where.OR = [
          { fullName: { contains: s, mode: "insensitive" } },
          { username: { contains: s, mode: "insensitive" } },
          { email: { contains: s, mode: "insensitive" } },
          { phone: { contains: s } },
          {
            farmerProfile: {
              is: {
                farmName: { contains: s, mode: "insensitive" },
              },
            },
          },
        ];
      }

      if (accountStatus) {
        where.accountStatus = accountStatus as string;
      }

      if (region || verificationStatus) {
        const farmerProfileFilter: any = {};
        if (region) farmerProfileFilter.region = region as string;
        if (verificationStatus)
          farmerProfileFilter.verificationStatus =
            verificationStatus as string;
        where.farmerProfile = { is: farmerProfileFilter };
      }

      const [farmers, total] = await Promise.all([
        prisma.user.findMany({
          where,
          include: {
            farmerProfile: {
              include: {
                _count: { select: { products: true } },
              },
            },
          },
          skip,
          take: limitNum,
          orderBy: { [sortBy as string]: sortOrder as string },
        }),
        prisma.user.count({ where }),
      ]);

      const formatted = farmers.map((f) => {
        const { password, ...data } = f;
        return {
          ...data,
          farmerProfile: f.farmerProfile
            ? {
                ...f.farmerProfile,
                totalProducts: f.farmerProfile._count.products,
              }
            : null,
        };
      });

      ApiResponse.paginated(
        res,
        formatted,
        total,
        pageNum,
        limitNum,
        "Farmers retrieved"
      );
    } catch (error) {
      console.error("Get all farmers error:", error);
      ApiResponse.error(res, "Failed to retrieve farmers", 500);
    }
  }

  static async getAllBuyers(req: AuthRequest, res: Response): Promise<void> {
    try {
      const {
        page = "1",
        limit = "10",
        search,
        accountStatus,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      const where: any = { role: "BUYER" };

      if (search) {
        const s = search as string;
        where.OR = [
          { fullName: { contains: s, mode: "insensitive" } },
          { username: { contains: s, mode: "insensitive" } },
          { email: { contains: s, mode: "insensitive" } },
          { phone: { contains: s } },
        ];
      }

      if (accountStatus) {
        where.accountStatus = accountStatus as string;
      }

      const [buyers, total] = await Promise.all([
        prisma.user.findMany({
          where,
          include: {
            buyerProfile: {
              include: {
                orders: { select: { totalAmount: true } },
                _count: { select: { orders: true } },
              },
            },
          },
          skip,
          take: limitNum,
          orderBy: { [sortBy as string]: sortOrder as string },
        }),
        prisma.user.count({ where }),
      ]);

      const formatted = buyers.map((b) => {
        const { password, ...data } = b;
        const totalOrders = b.buyerProfile?._count.orders || 0;
        const totalSpent =
          b.buyerProfile?.orders.reduce(
            (sum, o) => sum + o.totalAmount,
            0
          ) || 0;
        return { ...data, totalOrders, totalSpent };
      });

      ApiResponse.paginated(
        res,
        formatted,
        total,
        pageNum,
        limitNum,
        "Buyers retrieved"
      );
    } catch (error) {
      console.error("Get all buyers error:", error);
      ApiResponse.error(res, "Failed to retrieve buyers", 500);
    }
  }

  static async getAllRiders(req: AuthRequest, res: Response): Promise<void> {
    try {
      const {
        page = "1",
        limit = "10",
        search,
        region,
        verificationStatus,
        accountStatus,
        vehicleType,
        isAvailable,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      const where: any = { role: "RIDER" };

      if (search) {
        const s = search as string;
        where.OR = [
          { fullName: { contains: s, mode: "insensitive" } },
          { username: { contains: s, mode: "insensitive" } },
          { email: { contains: s, mode: "insensitive" } },
          { phone: { contains: s } },
        ];
      }

      if (accountStatus) {
        where.accountStatus = accountStatus as string;
      }

      if (
        region ||
        verificationStatus ||
        vehicleType ||
        isAvailable !== undefined
      ) {
        const riderProfileFilter: any = {};
        if (region) riderProfileFilter.region = region as string;
        if (verificationStatus)
          riderProfileFilter.verificationStatus =
            verificationStatus as string;
        if (vehicleType)
          riderProfileFilter.vehicleType = vehicleType as string;
        if (isAvailable !== undefined)
          riderProfileFilter.isAvailable = isAvailable === "true";
        where.riderProfile = { is: riderProfileFilter };
      }

      const [riders, total] = await Promise.all([
        prisma.user.findMany({
          where,
          include: {
            riderProfile: {
              include: {
                _count: { select: { deliveries: true } },
              },
            },
          },
          skip,
          take: limitNum,
          orderBy: { [sortBy as string]: sortOrder as string },
        }),
        prisma.user.count({ where }),
      ]);

      const formatted = riders.map((r) => {
        const { password, ...data } = r;
        return data;
      });

      ApiResponse.paginated(
        res,
        formatted,
        total,
        pageNum,
        limitNum,
        "Riders retrieved"
      );
    } catch (error) {
      console.error("Get all riders error:", error);
      ApiResponse.error(res, "Failed to retrieve riders", 500);
    }
  }

  static async getUserDetails(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.params.id as string;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          farmerProfile: {
            include: {
              products: true,
              _count: { select: { products: true } },
            },
          },
          riderProfile: {
            include: {
              deliveries: true,
              _count: { select: { deliveries: true } },
            },
          },
          buyerProfile: {
            include: {
              orders: true,
              addresses: true,
              _count: { select: { orders: true } },
            },
          },
        },
      });

      if (!user) {
        ApiResponse.error(res, "User not found", 404);
        return;
      }

      const { password, ...data } = user;

      ApiResponse.success(res, data, "User details retrieved");
    } catch (error) {
      console.error("Get user details error:", error);
      ApiResponse.error(res, "Failed to retrieve user details", 500);
    }
  }

  static async verifyFarmer(req: AuthRequest, res: Response): Promise<void> {
    try {
      const profileId = req.params.id as string;
      const { status } = req.body;

      if (!["VERIFIED", "REJECTED"].includes(status)) {
        ApiResponse.error(
          res,
          'Status must be "VERIFIED" or "REJECTED"',
          400
        );
        return;
      }

      let profile = await prisma.farmerProfile.findUnique({
        where: { id: profileId },
        include: {
          user: {
            select: { id: true, fullName: true, username: true },
          },
        },
      });

      if (!profile) {
        profile = await prisma.farmerProfile.findUnique({
          where: { userId: profileId },
          include: {
            user: {
              select: { id: true, fullName: true, username: true },
            },
          },
        });
      }

      if (!profile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      if (status === "VERIFIED" && !profile.idDocument) {
        ApiResponse.error(
          res,
          "Cannot verify farmer without ID document",
          400
        );
        return;
      }

      const updated = await prisma.farmerProfile.update({
        where: { id: profile.id },
        data: {
          verificationStatus: status as VerificationStatus,
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              username: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      ApiResponse.success(
        res,
        updated,
        status === "VERIFIED"
          ? `Farmer "${updated.user.fullName}" has been verified. They can now list products.`
          : `Farmer "${updated.user.fullName}" verification has been rejected.`
      );
    } catch (error) {
      console.error("Verify farmer error:", error);
      ApiResponse.error(res, "Failed to verify farmer", 500);
    }
  }

  static async verifyRider(req: AuthRequest, res: Response): Promise<void> {
    try {
      const profileId = req.params.id as string;
      const { status } = req.body;

      if (!["VERIFIED", "REJECTED"].includes(status)) {
        ApiResponse.error(
          res,
          'Status must be "VERIFIED" or "REJECTED"',
          400
        );
        return;
      }

      let profile = await prisma.riderProfile.findUnique({
        where: { id: profileId },
        include: {
          user: {
            select: { id: true, fullName: true, username: true },
          },
        },
      });

      if (!profile) {
        profile = await prisma.riderProfile.findUnique({
          where: { userId: profileId },
          include: {
            user: {
              select: { id: true, fullName: true, username: true },
            },
          },
        });
      }

      if (!profile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      if (status === "VERIFIED") {
        if (!profile.idDocument) {
          ApiResponse.error(
            res,
            "Cannot verify rider without ID document",
            400
          );
          return;
        }
        if (!profile.driversLicense) {
          ApiResponse.error(
            res,
            "Cannot verify rider without drivers license",
            400
          );
          return;
        }
      }

      const updateData: any = {
        verificationStatus: status as VerificationStatus,
      };

      if (status === "REJECTED") {
        updateData.isAvailable = false;
        updateData.availability = RiderAvailability.OFFLINE;
      }

      const updated = await prisma.riderProfile.update({
        where: { id: profile.id },
        data: updateData,
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              username: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      ApiResponse.success(
        res,
        updated,
        status === "VERIFIED"
          ? `Rider "${updated.user.fullName}" has been verified. They can now accept deliveries.`
          : `Rider "${updated.user.fullName}" verification has been rejected.`
      );
    } catch (error) {
      console.error("Verify rider error:", error);
      ApiResponse.error(res, "Failed to verify rider", 500);
    }
  }

  static async updateAccountStatus(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.params.id as string;
      const { status, reason } = req.body;

      if (!["ACTIVE", "SUSPENDED", "INACTIVE"].includes(status)) {
        ApiResponse.error(
          res,
          'Status must be "ACTIVE", "SUSPENDED", or "INACTIVE"',
          400
        );
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { riderProfile: true },
      });

      if (!user) {
        ApiResponse.error(res, "User not found", 404);
        return;
      }

      if (
        status === "SUSPENDED" &&
        user.role === "RIDER" &&
        user.riderProfile
      ) {
        await prisma.riderProfile.update({
          where: { userId: user.id },
          data: {
            isAvailable: false,
            availability: RiderAvailability.OFFLINE,
          },
        });
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          accountStatus: status as AccountStatus,
        },
        select: {
          id: true,
          username: true,
          fullName: true,
          role: true,
          accountStatus: true,
          email: true,
          phone: true,
        },
      });

      const messages: Record<string, string> = {
        SUSPENDED: `${updated.role.toLowerCase()} "${updated.fullName}" has been suspended.${reason ? ` Reason: ${reason}` : ""}`,
        ACTIVE: `${updated.role.toLowerCase()} "${updated.fullName}" account has been reactivated.`,
        INACTIVE: `${updated.role.toLowerCase()} "${updated.fullName}" account has been deactivated.`,
      };

      ApiResponse.success(res, updated, messages[status]);
    } catch (error) {
      console.error("Update account status error:", error);
      ApiResponse.error(res, "Failed to update account status", 500);
    }
  }

  static async getPendingVerifications(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const [pendingFarmers, pendingRiders] = await Promise.all([
        prisma.farmerProfile.findMany({
          where: { verificationStatus: "PENDING" },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                username: true,
                phone: true,
                email: true,
                avatar: true,
                createdAt: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        }),
        prisma.riderProfile.findMany({
          where: { verificationStatus: "PENDING" },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                username: true,
                phone: true,
                email: true,
                avatar: true,
                createdAt: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        }),
      ]);

      ApiResponse.success(
        res,
        {
          totalPending: pendingFarmers.length + pendingRiders.length,
          pendingFarmers: {
            count: pendingFarmers.length,
            data: pendingFarmers,
          },
          pendingRiders: {
            count: pendingRiders.length,
            data: pendingRiders,
          },
        },
        "Pending verifications retrieved"
      );
    } catch (error) {
      console.error("Get pending verifications error:", error);
      ApiResponse.error(
        res,
        "Failed to retrieve pending verifications",
        500
      );
    }
  }
}