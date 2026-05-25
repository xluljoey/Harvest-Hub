
import { Request, Response } from "express";
import { Prisma, AccountStatus } from "@prisma/client";
import prisma from "../prisma";
import { NotificationService } from "../services/notification.service";

export class AdminBuyerController {
  static getAllBuyers = async (req: Request, res: Response) => {
    try {
      const { page = "1", limit = "20", search = "", status = "" } = req.query;

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      const where: Prisma.UserWhereInput = {
        role: "BUYER",
        buyerProfile: { isNot: null },
      };

      if (search) {
        const searchStr = search as string;
        where.OR = [
          { fullName: { contains: searchStr, mode: "insensitive" } },
          { username: { contains: searchStr, mode: "insensitive" } },
          { email: { contains: searchStr, mode: "insensitive" } },
          { phone: { contains: searchStr, mode: "insensitive" } },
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

      const [buyers, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: limitNum,
          orderBy: { createdAt: "desc" },
          include: {
            buyerProfile: {
              include: {
                addresses: true,
                orders: true,
              },
            },
          },
        }),
        prisma.user.count({ where }),
      ]);

      const [totalAll, totalActive, totalSuspended, totalInactive] =
        await Promise.all([
          prisma.user.count({
            where: { role: "BUYER", buyerProfile: { isNot: null } },
          }),
          prisma.user.count({
            where: {
              role: "BUYER",
              accountStatus: "ACTIVE",
              buyerProfile: { isNot: null },
            },
          }),
          prisma.user.count({
            where: {
              role: "BUYER",
              accountStatus: "SUSPENDED",
              buyerProfile: { isNot: null },
            },
          }),
          prisma.user.count({
            where: {
              role: "BUYER",
              accountStatus: "INACTIVE",
              buyerProfile: { isNot: null },
            },
          }),
        ]);

      const transformedBuyers = buyers.map((buyer) => {
        const orders = buyer.buyerProfile?.orders || [];
        const totalSpent = orders.reduce((sum, order) => {
          const amount = "totalAmount" in order ? Number(order.totalAmount) : 0;
          return sum + amount;
        }, 0);

        return {
          id: buyer.id,
          name: buyer.fullName,
          username: buyer.username,
          email: buyer.email || "",
          phone: buyer.phone,
          avatar: buyer.avatar || "",
          accountStatus: buyer.accountStatus.toLowerCase(),
          suspensionReason: buyer.suspensionReason,
          suspendedAt: buyer.suspendedAt?.toISOString() || null,
          joined: buyer.createdAt.toISOString(),
          updatedAt: buyer.updatedAt.toISOString(),
          orders: orders.length,
          totalSpent,
          addresses:
            buyer.buyerProfile?.addresses?.map((addr) => ({
              id: addr.id,
              label: addr.label,
              address: addr.fullAddress,
              city: addr.city,
              region: addr.region,
              isDefault: addr.isDefault,
            })) || [],
        };
      });

      res.json({
        success: true,
        data: {
          buyers: transformedBuyers,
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
            inactive: totalInactive,
          },
        },
      });
    } catch (error) {
      console.error("Get all buyers error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch buyers",
      });
    }
  };

  static getBuyerById = async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;

      const buyer = await prisma.user.findFirst({
        where: { id, role: "BUYER" },
        include: {
          buyerProfile: {
            include: {
              addresses: true,
              orders: true,
            },
          },
        },
      });

      if (!buyer) {
        return res.status(404).json({
          success: false,
          message: "Buyer not found",
        });
      }

      const orders = buyer.buyerProfile?.orders || [];
      const totalSpent = orders.reduce((sum, order) => {
        const amount = "totalAmount" in order ? Number(order.totalAmount) : 0;
        return sum + amount;
      }, 0);

      res.json({
        success: true,
        data: {
          id: buyer.id,
          name: buyer.fullName,
          username: buyer.username,
          email: buyer.email || "",
          phone: buyer.phone,
          avatar: buyer.avatar || "",
          accountStatus: buyer.accountStatus.toLowerCase(),
          suspensionReason: buyer.suspensionReason,
          suspendedAt: buyer.suspendedAt?.toISOString() || null,
          joined: buyer.createdAt.toISOString(),
          updatedAt: buyer.updatedAt.toISOString(),
          orders: orders.length,
          totalSpent,
          addresses:
            buyer.buyerProfile?.addresses?.map((addr) => ({
              id: addr.id,
              label: addr.label,
              address: addr.fullAddress,
              city: addr.city,
              region: addr.region,
              isDefault: addr.isDefault,
            })) || [],
        },
      });
    } catch (error) {
      console.error("Get buyer by id error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch buyer details",
      });
    }
  };

  static suspendBuyer = async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const { reason } = req.body;

      if (!reason || !reason.trim()) {
        return res.status(400).json({
          success: false,
          message: "Suspension reason is required",
        });
      }

      const buyer = await prisma.user.findFirst({
        where: { id, role: "BUYER" },
      });

      if (!buyer) {
        return res.status(404).json({
          success: false,
          message: "Buyer not found",
        });
      }

      if (buyer.accountStatus === "SUSPENDED") {
        return res.status(400).json({
          success: false,
          message: "Buyer is already suspended",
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
        message: `${buyer.fullName}'s account has been suspended`,
      });
    } catch (error) {
      console.error("Suspend buyer error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to suspend buyer",
      });
    }
  };

  static reactivateBuyer = async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;

      const buyer = await prisma.user.findFirst({
        where: { id, role: "BUYER" },
      });

      if (!buyer) {
        return res.status(404).json({
          success: false,
          message: "Buyer not found",
        });
      }

      if (buyer.accountStatus === "ACTIVE") {
        return res.status(400).json({
          success: false,
          message: "Buyer is already active",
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
        message: `${buyer.fullName}'s account has been reactivated`,
      });
    } catch (error) {
      console.error("Reactivate buyer error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to reactivate buyer",
      });
    }
  };
}
