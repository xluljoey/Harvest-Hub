import { Request, Response } from "express";
import { VerificationStatus, AccountStatus, Prisma } from "@prisma/client";
import prisma from "../prisma";

async function findRiderByIdOrUserId(id: string) {
  let rider = await prisma.riderProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          accountStatus: true,
        },
      },
    },
  });

  if (!rider) {
    rider = await prisma.riderProfile.findUnique({
      where: { userId: id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            accountStatus: true,
          },
        },
      },
    });
  }

  return rider;
}

async function createRiderNotification(
  userId: string,
  title: string,
  body: string,
) {
  try {
    await prisma.notification.create({
      data: {
        userId,
        title,
        body,
        type: "SYSTEM",
      },
    });
  } catch (error) {
    console.error("Failed to create rider notification:", error);
  }
}

export class AdminRiderController {
  static async getAllRiders(req: Request, res: Response) {
    try {
      const {
        page = "1",
        limit = "20",
        search,
        status,
        verification,
        vehicleType,
        region,
        availability,
        resubmitted,
        sortBy = "createdAt",
        sortOrder = "desc",
      } = req.query;

      const pageNum = Math.max(1, parseInt(page as string));
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string)));
      const skip = (pageNum - 1) * limitNum;

      const where: Prisma.RiderProfileWhereInput = {};

      if (search) {
        const searchStr = (search as string).trim();
        where.OR = [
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
          {
            user: {
              email: { contains: searchStr, mode: "insensitive" },
            },
          },
          {
            user: {
              phone: { contains: searchStr, mode: "insensitive" },
            },
          },
          {
            vehiclePlateNumber: {
              contains: searchStr,
              mode: "insensitive",
            },
          },
          { idNumber: { contains: searchStr, mode: "insensitive" } },
          { city: { contains: searchStr, mode: "insensitive" } },
        ];
      }

      if (status) {
        where.user = {
          ...((where.user as Prisma.UserWhereInput) || {}),
          accountStatus: (status as string).toUpperCase() as AccountStatus,
        };
      }

      if (verification) {
        where.verificationStatus = (
          verification as string
        ).toUpperCase() as VerificationStatus;
      }

      if (resubmitted === "true") {
        where.verificationStatus = "PENDING";
        where.resubmittedAt = { not: null };
      }

      if (vehicleType) {
        where.vehicleType = (vehicleType as string).toUpperCase() as any;
      }

      if (region) {
        where.region = (region as string).toUpperCase() as any;
      }

      if (availability) {
        where.availability = (availability as string).toUpperCase() as any;
      }

      const order: Prisma.SortOrder = sortOrder === "asc" ? "asc" : "desc";

      const orderByMap: Record<
        string,
        Prisma.RiderProfileOrderByWithRelationInput
      > = {
        createdAt: { createdAt: order },
        rating: { rating: order },
        totalDeliveries: { totalDeliveries: order },
        totalEarnings: { totalEarnings: order },
        name: { user: { fullName: order } },
      };

      const orderBy = orderByMap[sortBy as string] || {
        createdAt: "desc" as Prisma.SortOrder,
      };

      const [
        riders,
        total,
        allCount,
        activeCount,
        suspendedCount,
        pendingCount,
        verifiedCount,
        rejectedCount,
        resubmittedCount,
      ] = await Promise.all([
        prisma.riderProfile.findMany({
          where,
          include: {
            user: {
              select: {
                id: true,
                username: true,
                fullName: true,
                email: true,
                phone: true,
                avatar: true,
                accountStatus: true,
                suspensionReason: true,
                suspendedAt: true,
                createdAt: true,
                updatedAt: true,
              },
            },
            _count: {
              select: {
                deliveries: true,
              },
            },
          },
          orderBy,
          skip,
          take: limitNum,
        }),
        prisma.riderProfile.count({ where }),
        prisma.riderProfile.count(),
        prisma.riderProfile.count({
          where: { user: { accountStatus: "ACTIVE" } },
        }),
        prisma.riderProfile.count({
          where: { user: { accountStatus: "SUSPENDED" } },
        }),
        prisma.riderProfile.count({
          where: { verificationStatus: "PENDING" },
        }),
        prisma.riderProfile.count({
          where: { verificationStatus: "VERIFIED" },
        }),
        prisma.riderProfile.count({
          where: { verificationStatus: "REJECTED" },
        }),
        prisma.riderProfile.count({
          where: {
            verificationStatus: "PENDING",
            resubmittedAt: { not: null },
          },
        }),
      ]);

      const totalPages = Math.ceil(total / limitNum);
      const transformedRiders = riders.map((rider) => ({
        id: rider.user.id,
        name: rider.user.fullName,
        username: rider.user.username,
        avatar: rider.user.avatar,
        email: rider.user.email,
        phone: rider.user.phone,
        accountStatus: rider.user.accountStatus,
        location: rider.location,
        region: rider.region,
        city: rider.city,
        verificationStatus: rider.verificationStatus,
        vehicleType: rider.vehicleType,
        vehiclePlateNumber: rider.vehiclePlateNumber,
        vehicleImage: rider.vehicleImage,
        idNumber: rider.idNumber,
        idDocument: rider.idDocument,
        driversLicenseNo: rider.driversLicenseNo,
        driversLicense: rider.driversLicense,
        totalDeliveries: rider.totalDeliveries,
        rating: rider.rating,
        totalEarnings: rider.totalEarnings,
        availability: rider.availability,
        isAvailable: rider.isAvailable,
        joined: rider.user.createdAt,
        rejectionReason: rider.rejectionReason,
        rejectedAt: rider.rejectedAt,
        resubmittedAt: rider.resubmittedAt,
        reviewCount: rider.reviewCount,
        suspensionReason: rider.user.suspensionReason,
        suspendedAt: rider.user.suspendedAt,
      }));

      res.json({
        success: true,
        riders: transformedRiders,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages,
          hasNext: pageNum < totalPages,
          hasPrev: pageNum > 1,
        },
        counts: {
          all: allCount,
          active: activeCount,
          suspended: suspendedCount,
          pending: pendingCount,
          verified: verifiedCount,
          rejected: rejectedCount,
          resubmitted: resubmittedCount,
        },
      });
    } catch (error: any) {
      console.error("Admin getAllRiders error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch riders",
        error: error.message,
      });
    }
  }

 static async getRiderById(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    let rider = await prisma.riderProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            email: true,
            phone: true,
            avatar: true,
            accountStatus: true,
            suspensionReason: true,
            suspendedAt: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        deliveries: {
          orderBy: { createdAt: "desc" },
          take: 20,
          include: {
            segment: {
              select: {
                id: true,
                orderId: true,
                status: true,
                totalAmount: true,
                farmerProfileId: true,
                order: {
                  select: {
                    id: true,
                    overallStatus: true,
                    totalAmount: true,
                    createdAt: true,
                    contactName: true,
                    deliveryAddress: true,
                    deliveryCity: true,
                  },
                },
                farmerProfile: {
                  select: {
                    id: true,
                    farmName: true,
                    location: true,
                  },
                },
              },
            },
          },
        },
        _count: {
          select: {
            deliveries: true,
          },
        },
      },
    });

    if (!rider) {
      rider = await prisma.riderProfile.findUnique({
        where: { userId: id },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              fullName: true,
              email: true,
              phone: true,
              avatar: true,
              accountStatus: true,
              suspensionReason: true,
              suspendedAt: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          deliveries: {
            orderBy: { createdAt: "desc" },
            take: 20,
            include: {
              segment: {
                select: {
                  id: true,
                  orderId: true,
                  status: true,
                  totalAmount: true,
                  farmerProfileId: true,
                  order: {
                    select: {
                      id: true,
                      overallStatus: true,
                      totalAmount: true,
                      createdAt: true,
                      contactName: true,
                      deliveryAddress: true,
                      deliveryCity: true,
                    },
                  },
                  farmerProfile: {
                    select: {
                      id: true,
                      farmName: true,
                      location: true,
                    },
                  },
                },
              },
            },
          },
          _count: {
            select: {
              deliveries: true,
            },
          },
        },
      });
    }

    if (!rider) {
      return res.status(404).json({
        success: false,
        message: "Rider not found",
      });
    }

    const deliveryStats = await prisma.delivery.groupBy({
      by: ["status"],
      where: { riderId: rider.id },
      _count: { status: true },
    });

    res.json({
      success: true,
      data: {
        ...rider,
        deliveryStats,
      },
    });
  } catch (error: any) {
    console.error("Admin getRiderById error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch rider details",
      error: error.message,
    });
  }
}
  static async approveRider(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const rider = await findRiderByIdOrUserId(id);

      if (!rider) {
        return res.status(404).json({
          success: false,
          message: "Rider not found",
        });
      }

      if (rider.verificationStatus === "VERIFIED") {
        return res.status(400).json({
          success: false,
          message: "Rider is already verified",
        });
      }

      if (rider.user.accountStatus === "SUSPENDED") {
        return res.status(400).json({
          success: false,
          message:
            "Cannot approve a suspended rider. Reactivate the account first.",
        });
      }

      const updatedRider = await prisma.riderProfile.update({
        where: { id: rider.id },
        data: {
          verificationStatus: "VERIFIED",
          rejectionReason: null,
          rejectedAt: null,
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              fullName: true,
              email: true,
              phone: true,
              accountStatus: true,
            },
          },
        },
      });

      await createRiderNotification(
        rider.user.id,
        "Account Verified!",
        "Congratulations! Your rider account has been verified. You can now start accepting delivery requests.",
      );

      res.json({
        success: true,
        message: `Rider "${rider.user.fullName}" has been approved successfully`,
        data: updatedRider,
      });
    } catch (error: any) {
      console.error("Admin approveRider error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to approve rider",
        error: error.message,
      });
    }
  }

  static async rejectRider(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { reason } = req.body;

      if (!reason || !reason.trim()) {
        return res.status(400).json({
          success: false,
          message: "Rejection reason is required",
        });
      }

      const rider = await findRiderByIdOrUserId(id);

      if (!rider) {
        return res.status(404).json({
          success: false,
          message: "Rider not found",
        });
      }

      if (rider.verificationStatus === "REJECTED") {
        return res.status(400).json({
          success: false,
          message: "Rider is already rejected",
        });
      }

      const updatedRider = await prisma.riderProfile.update({
        where: { id: rider.id },
        data: {
          verificationStatus: "REJECTED",
          rejectionReason: reason.trim(),
          rejectedAt: new Date(),
          isAvailable: false,
          availability: "OFFLINE",
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              fullName: true,
              email: true,
              phone: true,
              accountStatus: true,
            },
          },
        },
      });

      await createRiderNotification(
        rider.user.id,
        "Verification Update",
        `Your rider verification was not approved. Reason: ${reason.trim()}. Please update your documents and resubmit.`,
      );

      res.json({
        success: true,
        message: `Rider "${rider.user.fullName}" has been rejected`,
        data: updatedRider,
      });
    } catch (error: any) {
      console.error("Admin rejectRider error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to reject rider",
        error: error.message,
      });
    }
  }

  static async suspendRider(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { reason } = req.body;

      if (!reason || !reason.trim()) {
        return res.status(400).json({
          success: false,
          message: "Suspension reason is required",
        });
      }

      const rider = await findRiderByIdOrUserId(id);

      if (!rider) {
        return res.status(404).json({
          success: false,
          message: "Rider not found",
        });
      }

      if (rider.user.accountStatus === "SUSPENDED") {
        return res.status(400).json({
          success: false,
          message: "Rider is already suspended",
        });
      }

      const [updatedUser, updatedRider] = await prisma.$transaction([
        prisma.user.update({
          where: { id: rider.user.id },
          data: {
            accountStatus: "SUSPENDED",
            suspensionReason: reason.trim(),
            suspendedAt: new Date(),
          },
          select: {
            id: true,
            username: true,
            fullName: true,
            email: true,
            phone: true,
            accountStatus: true,
            suspensionReason: true,
            suspendedAt: true,
          },
        }),
        prisma.riderProfile.update({
          where: { id: rider.id },
          data: {
            isAvailable: false,
            availability: "OFFLINE",
          },
        }),
      ]);

      await createRiderNotification(
        rider.user.id,
        "Account Suspended",
        `Your account has been suspended. Reason: ${reason.trim()}. Contact support if you believe this is a mistake.`,
      );

      res.json({
        success: true,
        message: `Rider "${rider.user.fullName}" has been suspended`,
        data: {
          user: updatedUser,
          riderProfile: updatedRider,
        },
      });
    } catch (error: any) {
      console.error("Admin suspendRider error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to suspend rider",
        error: error.message,
      });
    }
  }

  static async reactivateRider(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const rider = await findRiderByIdOrUserId(id);

      if (!rider) {
        return res.status(404).json({
          success: false,
          message: "Rider not found",
        });
      }

      if (rider.user.accountStatus !== "SUSPENDED") {
        return res.status(400).json({
          success: false,
          message: "Rider is not currently suspended",
        });
      }

      const updatedUser = await prisma.user.update({
        where: { id: rider.user.id },
        data: {
          accountStatus: "ACTIVE",
          suspensionReason: null,
          suspendedAt: null,
        },
        select: {
          id: true,
          username: true,
          fullName: true,
          email: true,
          phone: true,
          accountStatus: true,
        },
      });

      await createRiderNotification(
        rider.user.id,
        "Account Reactivated ✅",
        "Your account has been reactivated. You can now accept delivery requests again.",
      );

      res.json({
        success: true,
        message: `Rider "${rider.user.fullName}" has been reactivated`,
        data: updatedUser,
      });
    } catch (error: any) {
      console.error("Admin reactivateRider error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to reactivate rider",
        error: error.message,
      });
    }
  }

  static async resetVerification(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { reason } = req.body;

      const rider = await findRiderByIdOrUserId(id);

      if (!rider) {
        return res.status(404).json({
          success: false,
          message: "Rider not found",
        });
      }

      const updatedRider = await prisma.riderProfile.update({
        where: { id: rider.id },
        data: {
          verificationStatus: "PENDING",
          rejectionReason: null,
          rejectedAt: null,
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              fullName: true,
              email: true,
              phone: true,
              accountStatus: true,
            },
          },
        },
      });

      await createRiderNotification(
        rider.user.id,
        "Verification Reset",
        reason
          ? `Your verification status has been reset. Reason: ${reason.trim()}. Your documents will be reviewed again.`
          : "Your verification status has been reset to pending. Your documents will be reviewed again.",
      );

      res.json({
        success: true,
        message: `Verification reset for rider "${rider.user.fullName}"`,
        data: updatedRider,
      });
    } catch (error: any) {
      console.error("Admin resetVerification error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to reset verification",
        error: error.message,
      });
    }
  }

  static async getRiderStats(_req: Request, res: Response) {
    try {
      const [
        totalRiders,
        verifiedRiders,
        pendingRiders,
        rejectedRiders,
        suspendedRiders,
        activeRiders,
        onlineRiders,
        vehicleStats,
        regionStats,
        recentRiders,
      ] = await Promise.all([
        prisma.riderProfile.count(),
        prisma.riderProfile.count({
          where: { verificationStatus: "VERIFIED" },
        }),
        prisma.riderProfile.count({
          where: { verificationStatus: "PENDING" },
        }),
        prisma.riderProfile.count({
          where: { verificationStatus: "REJECTED" },
        }),
        prisma.user.count({
          where: { role: "RIDER", accountStatus: "SUSPENDED" },
        }),
        prisma.user.count({
          where: { role: "RIDER", accountStatus: "ACTIVE" },
        }),
        prisma.riderProfile.count({
          where: { availability: "ONLINE", isAvailable: true },
        }),
        prisma.riderProfile.groupBy({
          by: ["vehicleType"],
          _count: { vehicleType: true },
        }),
        prisma.riderProfile.groupBy({
          by: ["region"],
          _count: { region: true },
          orderBy: { _count: { region: "desc" } },
        }),
        prisma.riderProfile.count({
          where: {
            createdAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
          },
        }),
      ]);

      const aggregateStats = await prisma.riderProfile.aggregate({
        _avg: {
          rating: true,
          totalDeliveries: true,
          totalEarnings: true,
        },
        _sum: {
          totalDeliveries: true,
          totalEarnings: true,
        },
        _max: {
          totalDeliveries: true,
          totalEarnings: true,
          rating: true,
        },
      });

      const topRiders = await prisma.riderProfile.findMany({
        where: {
          verificationStatus: "VERIFIED",
          user: { accountStatus: "ACTIVE" },
        },
        orderBy: { totalDeliveries: "desc" },
        take: 5,
        include: {
          user: {
            select: {
              fullName: true,
              username: true,
              avatar: true,
            },
          },
        },
      });

      res.json({
        success: true,
        data: {
          overview: {
            totalRiders,
            verifiedRiders,
            pendingRiders,
            rejectedRiders,
            suspendedRiders,
            activeRiders,
            onlineRiders,
            recentRegistrations: recentRiders,
          },
          vehicleBreakdown: vehicleStats.map((v) => ({
            type: v.vehicleType,
            count: v._count.vehicleType,
          })),
          regionBreakdown: regionStats.map((r) => ({
            region: r.region,
            count: r._count.region,
          })),
          performance: {
            averageRating: aggregateStats._avg.rating || 0,
            averageDeliveries: Math.round(
              aggregateStats._avg.totalDeliveries || 0,
            ),
            totalDeliveriesAllRiders: aggregateStats._sum.totalDeliveries || 0,
            totalEarningsAllRiders: aggregateStats._sum.totalEarnings || 0,
            maxDeliveriesByOne: aggregateStats._max.totalDeliveries || 0,
            maxEarningsByOne: aggregateStats._max.totalEarnings || 0,
            highestRating: aggregateStats._max.rating || 0,
          },
          topRiders: topRiders.map((r) => ({
            id: r.id,
            name: r.user.fullName,
            username: r.user.username,
            avatar: r.user.avatar,
            totalDeliveries: r.totalDeliveries,
            totalEarnings: r.totalEarnings,
            rating: r.rating,
            vehicleType: r.vehicleType,
          })),
        },
      });
    } catch (error: any) {
      console.error("Admin getRiderStats error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch rider statistics",
        error: error.message,
      });
    }
  }

  static async deleteRider(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { confirm } = req.body;

      if (confirm !== "DELETE_RIDER") {
        return res.status(400).json({
          success: false,
          message:
            'Please confirm deletion by sending { "confirm": "DELETE_RIDER" }',
        });
      }

      const includeConfig = {
        user: { select: { id: true, fullName: true } },
        _count: { select: { deliveries: true } },
      };

      let rider = await prisma.riderProfile.findUnique({
        where: { id },
        include: includeConfig,
      });

      if (!rider) {
        rider = await prisma.riderProfile.findUnique({
          where: { userId: id },
          include: includeConfig,
        });
      }

      if (!rider) {
        return res.status(404).json({
          success: false,
          message: "Rider not found",
        });
      }

      if (rider._count.deliveries > 0) {
        const activeDeliveries = await prisma.delivery.count({
          where: {
            riderId: rider.id,
            status: {
              in: ["ACCEPTED", "PICKING_UP", "PICKED_UP", "IN_TRANSIT"],
            },
          },
        });

        if (activeDeliveries > 0) {
          return res.status(400).json({
            success: false,
            message: `Cannot delete rider with ${activeDeliveries} active deliveries. Complete or reassign them first.`,
          });
        }
      }

      await prisma.$transaction([
        prisma.notification.deleteMany({
          where: { userId: rider.user.id },
        }),
        prisma.message.deleteMany({
          where: {
            OR: [{ senderId: rider.user.id }, { receiverId: rider.user.id }],
          },
        }),
        prisma.riderProfile.delete({
          where: { id: rider.id },
        }),
        prisma.user.delete({
          where: { id: rider.user.id },
        }),
      ]);

      res.json({
        success: true,
        message: `Rider "${rider.user.fullName}" and all associated data have been deleted`,
      });
    } catch (error: any) {
      console.error("Admin deleteRider error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to delete rider",
        error: error.message,
      });
    }
  }
}
