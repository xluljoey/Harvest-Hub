import { Response } from "express";
import prisma from "../prisma";
import { ApiResponse } from "../utils/api-response";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  uploadToCloudinary,
  uploadMultipleToCloudinary,
} from "../utils/cloudinary.utils";

async function notifyAdminsOfResubmission(
  farmerId: string,
  farmerName: string,
  farmName: string,
  reviewCount: number,
): Promise<void> {
  const admins = await prisma.admin.findMany({
    select: { id: true, email: true },
  });
}

export class FarmerController {
  static async getMyProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const farmer = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          farmerProfile: {
            include: {
              products: true,
              _count: { select: { products: true } },
            },
          },
        },
      });

      if (!farmer?.farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const { password, ...data } = farmer;

      ApiResponse.success(res, data, "Profile retrieved");
    } catch (error) {
      console.error("Get farmer profile error:", error);
      ApiResponse.error(res, "Failed to retrieve profile", 500);
    }
  }

  static async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { fullName, email, farmName, location, region, bio } = req.body;

      const currentProfile = await prisma.farmerProfile.findUnique({
        where: { userId },
        include: { user: { select: { fullName: true } } },
      });

      if (!currentProfile) {
        ApiResponse.error(res, "Profile not found", 404);
        return;
      }

      const isVerified = currentProfile.verificationStatus === "VERIFIED";
      const isRejected = currentProfile.verificationStatus === "REJECTED";

      const files = req.files as {
        [field: string]: Express.Multer.File[];
      };

      const userUpdate: Record<string, unknown> = {};
      const profileUpdate: Record<string, unknown> = {};

      if (isVerified) {
        if (bio !== undefined) profileUpdate.bio = bio || null;
        if (email !== undefined) userUpdate.email = email || null;

        if (files?.avatar?.[0]) {
          const result = await uploadToCloudinary(
            files.avatar[0].buffer,
            "avatars/farmers",
          );
          userUpdate.avatar = result.url;
        }

        if (farmName || location || region) {
          ApiResponse.error(
            res,
            "Verified accounts cannot change farm name, location, or region. Contact support for assistance.",
            403,
          );
          return;
        }

        if (files?.idDocument?.[0]) {
          ApiResponse.error(
            res,
            "Verified accounts cannot re-upload ID documents.",
            403,
          );
          return;
        }

        if (files?.farmImages?.length) {
          ApiResponse.error(
            res,
            "Verified accounts cannot change farm images. Contact support for assistance.",
            403,
          );
          return;
        }
      } else {
        if (fullName) userUpdate.fullName = fullName;
        if (email !== undefined) userUpdate.email = email || null;

        if (files?.avatar?.[0]) {
          const result = await uploadToCloudinary(
            files.avatar[0].buffer,
            "avatars/farmers",
          );
          userUpdate.avatar = result.url;
        }

        if (farmName) profileUpdate.farmName = farmName;
        if (location) profileUpdate.location = location;
        if (region) profileUpdate.region = region;
        if (bio !== undefined) profileUpdate.bio = bio || null;

        if (files?.idDocument?.[0]) {
          const result = await uploadToCloudinary(
            files.idDocument[0].buffer,
            "documents/farmer-ids",
          );
          profileUpdate.idDocument = result.url;
        }

        if (files?.farmImages?.length) {
          if (files.farmImages.length > 4) {
            ApiResponse.error(res, "Maximum 4 farm images allowed", 400);
            return;
          }
          const results = await uploadMultipleToCloudinary(
            files.farmImages,
            "farms/images",
          );
          profileUpdate.farmImages = results.map((r) => r.url);
        }

        if (isRejected) {
          const verificationFieldsUpdated =
            !!farmName ||
            !!location ||
            !!region ||
            !!fullName ||
            !!files?.idDocument?.[0] ||
            !!files?.farmImages?.length ||
            bio !== undefined;

          if (verificationFieldsUpdated) {
            profileUpdate.verificationStatus = "PENDING";
            profileUpdate.rejectionReason = null;
            profileUpdate.rejectedAt = null;
            profileUpdate.resubmittedAt = new Date();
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
          await tx.farmerProfile.update({
            where: { userId },
            data: profileUpdate,
          });
        }

        if (profileUpdate.verificationStatus === "PENDING" && isRejected) {
          await tx.farmerProfile.update({
            where: { userId },
            data: { reviewCount: { increment: 1 } },
          });
        }

        return tx.user.findUnique({
          where: { id: userId },
          include: {
            farmerProfile: {
              include: {
                products: true,
                _count: { select: { products: true } },
              },
            },
          },
        });
      });

      if (profileUpdate.verificationStatus === "PENDING" && isRejected) {
        notifyAdminsOfResubmission(
          userId,
          currentProfile.user.fullName,
          (profileUpdate.farmName as string) || currentProfile.farmName,
          (currentProfile.reviewCount || 0) + 1,
        ).catch((err) =>
          console.error("Failed to notify admins of resubmission:", err),
        );
      }

      const { password, ...data } = updated!;

      let message = "Profile updated successfully";
      if (profileUpdate.verificationStatus === "PENDING" && isRejected) {
        message =
          "Profile updated and resubmitted for verification. An admin will review your application.";
      }

      ApiResponse.success(res, data, message);
    } catch (error: unknown) {
      console.error("Update farmer profile error:", error);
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

  static async getPayoutDetails(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const profile = await prisma.farmerProfile.findUnique({
        where: { userId },
        select: {
          momoProvider: true,
          momoNumber: true,
          momoName: true,
        },
      });

      if (!profile) {
        ApiResponse.error(res, "Profile not found", 404);
        return;
      }

      const hasMomoSetup = !!(
        profile.momoProvider &&
        profile.momoNumber &&
        profile.momoName
      );

      ApiResponse.success(
        res,
        {
          momoProvider: profile.momoProvider,
          momoNumber: profile.momoNumber,
          momoName: profile.momoName,
          hasMomoSetup,
        },
        "Payout details retrieved",
      );
    } catch (error) {
      console.error("Get payout details error:", error);
      ApiResponse.error(res, "Failed to get payout details", 500);
    }
  }

  static async updatePayoutDetails(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { momoProvider, momoNumber, momoName } = req.body;

      const profile = await prisma.farmerProfile.findUnique({
        where: { userId },
      });

      if (!profile) {
        ApiResponse.error(res, "Profile not found", 404);
        return;
      }

      if (!momoProvider || !momoProvider.trim()) {
        ApiResponse.error(res, "MoMo provider/network is required", 400);
        return;
      }

      const validProviders = ["mtn", "vodafone", "airteltigo"];
      const normalizedProvider = momoProvider.trim().toLowerCase();

      if (!validProviders.includes(normalizedProvider)) {
        ApiResponse.error(
          res,
          "Invalid MoMo provider. Must be MTN, Vodafone, or AirtelTigo",
          400,
        );
        return;
      }

      if (!momoNumber || !momoNumber.trim()) {
        ApiResponse.error(res, "MoMo number is required", 400);
        return;
      }

      const cleanNumber = momoNumber.trim().replace(/\s/g, "");

      if (!/^0[235]\d{8}$/.test(cleanNumber)) {
        ApiResponse.error(
          res,
          "Invalid MoMo number. Must be a valid Ghana phone number (e.g., 0241234567)",
          400,
        );
        return;
      }

      const prefixProviderMap: Record<string, string[]> = {
        mtn: ["024", "025", "053", "054", "055", "059"],
        vodafone: ["020", "050"],
        airteltigo: ["026", "027", "056", "057"],
      };

      const numberPrefix = cleanNumber.substring(0, 3);
      const validPrefixes = prefixProviderMap[normalizedProvider] || [];

      if (!validPrefixes.includes(numberPrefix)) {
        ApiResponse.error(
          res,
          `Phone number prefix ${numberPrefix} does not match ${momoProvider}. Please verify your number and provider.`,
          400,
        );
        return;
      }

      if (!momoName || !momoName.trim()) {
        ApiResponse.error(res, "MoMo account name is required", 400);
        return;
      }

      if (momoName.trim().length < 3) {
        ApiResponse.error(
          res,
          "MoMo account name must be at least 3 characters",
          400,
        );
        return;
      }

      const updated = await prisma.farmerProfile.update({
        where: { userId },
        data: {
          momoProvider: normalizedProvider,
          momoNumber: cleanNumber,
          momoName: momoName.trim(),
        },
        select: {
          momoProvider: true,
          momoNumber: true,
          momoName: true,
        },
      });

      ApiResponse.success(
        res,
        {
          momoProvider: updated.momoProvider,
          momoNumber: updated.momoNumber,
          momoName: updated.momoName,
          hasMomoSetup: true,
        },
        "MoMo payout details updated successfully. You can now receive payments directly.",
      );
    } catch (error) {
      console.error("Update payout details error:", error);
      ApiResponse.error(res, "Failed to update payout details", 500);
    }
  }

  static async getVerificationStatus(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const profile = await prisma.farmerProfile.findUnique({
        where: { userId },
        select: {
          verificationStatus: true,
          rejectionReason: true,
          rejectedAt: true,
          idDocument: true,
          momoProvider: true,
          momoNumber: true,
          momoName: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!profile) {
        ApiResponse.error(res, "Profile not found", 404);
        return;
      }

      const hasMomoSetup = !!(
        profile.momoProvider &&
        profile.momoNumber &&
        profile.momoName
      );

      const statusMessages: Record<string, string> = {
        PENDING:
          "Your verification is being reviewed. This usually takes 1-2 business days.",
        VERIFIED:
          "Your account is verified. You can list products and start selling.",
        REJECTED:
          "Your verification was rejected. Please update your details and resubmit.",
        UNVERIFIED:
          "Please upload your ID document to start the verification process.",
      };

      let additionalMessage = "";
      if (profile.verificationStatus === "VERIFIED" && !hasMomoSetup) {
        additionalMessage =
          " Note: Please set up your MoMo payout details to receive payments.";
      }

      ApiResponse.success(
        res,
        {
          verificationStatus: profile.verificationStatus,
          rejectionReason: profile.rejectionReason,
          rejectedAt: profile.rejectedAt?.toISOString() || null,
          hasIdDocument: !!profile.idDocument,
          hasMomoSetup,
          message:
            statusMessages[profile.verificationStatus] + additionalMessage,
        },
        "Verification status retrieved",
      );
    } catch (error) {
      console.error("Get verification status error:", error);
      ApiResponse.error(res, "Failed to get verification status", 500);
    }
  }

  static async getFarmerById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const farmerId = req.params.id as string;

      let farmer = await prisma.farmerProfile.findFirst({
        where: {
          id: farmerId,
          verificationStatus: "VERIFIED",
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
          products: {
            where: {
              approvalStatus: "APPROVED",
              isAvailable: true,
            },
          },
          _count: {
            select: {
              products: {
                where: {
                  approvalStatus: "APPROVED",
                  isAvailable: true,
                },
              },
            },
          },
        },
      });

      if (!farmer) {
        farmer = await prisma.farmerProfile.findFirst({
          where: {
            userId: farmerId,
            verificationStatus: "VERIFIED",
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
            products: {
              where: {
                approvalStatus: "APPROVED",
                isAvailable: true,
              },
            },
            _count: {
              select: {
                products: {
                  where: {
                    approvalStatus: "APPROVED",
                    isAvailable: true,
                  },
                },
              },
            },
          },
        });
      }

      if (!farmer) {
        ApiResponse.error(res, "Farmer not found", 404);
        return;
      }

      ApiResponse.success(res, farmer, "Farmer retrieved");
    } catch (error) {
      console.error("Get farmer by ID error:", error);
      ApiResponse.error(res, "Failed to retrieve farmer", 500);
    }
  }

  static async getVerifiedFarmers(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const search = (req.query.search as string)?.trim() || undefined;
      const region = (req.query.region as string)?.trim() || undefined;
      const sortBy = (req.query.sortBy as string) || "rating";
      const sortOrder = (req.query.sortOrder as string) || "desc";

      const skip = (page - 1) * limit;

      const where: any = {
        verificationStatus: "VERIFIED",
        user: {
          accountStatus: "ACTIVE",
        },
      };

      if (search) {
        where.OR = [
          { farmName: { contains: search, mode: "insensitive" } },
          { location: { contains: search, mode: "insensitive" } },
          { bio: { contains: search, mode: "insensitive" } },
          {
            user: {
              fullName: { contains: search, mode: "insensitive" },
            },
          },
        ];
      }

      if (region) {
        where.region = region;
      }

      let orderBy: any = { rating: "desc" };
      switch (sortBy) {
        case "rating":
          orderBy = { rating: sortOrder };
          break;
        case "totalSales":
          orderBy = { totalSales: sortOrder };
          break;
        case "newest":
          orderBy = { createdAt: sortOrder };
          break;
        case "name":
          orderBy = { farmName: sortOrder === "desc" ? "desc" : "asc" };
          break;
        default:
          orderBy = { rating: "desc" };
      }

      const [farmers, total] = await Promise.all([
        prisma.farmerProfile.findMany({
          where,
          skip,
          take: limit,
          orderBy,
          select: {
            id: true,
            farmName: true,
            location: true,
            region: true,
            bio: true,
            rating: true,
            totalSales: true,
            farmImages: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
              },
            },
            _count: {
              select: {
                products: {
                  where: {
                    approvalStatus: "APPROVED",
                    isAvailable: true,
                  },
                },
              },
            },
          },
        }),
        prisma.farmerProfile.count({ where }),
      ]);

      const formattedFarmers = farmers.map((farmer) => ({
        id: farmer.id,
        farmName: farmer.farmName,
        location: farmer.location,
        region: farmer.region,
        bio: farmer.bio,
        rating: farmer.rating,
        totalSales: farmer.totalSales,
        farmImages: farmer.farmImages,
        totalProducts: farmer._count.products,
        isVerified: true,
        createdAt: farmer.createdAt,
        user: farmer.user,
      }));

      ApiResponse.paginated(res, formattedFarmers, total, page, limit);
    } catch (error) {
      console.error("Get verified farmers error:", error);
      ApiResponse.error(res, "Failed to retrieve farmers", 500);
    }
  }

  static async getPaymentHistory(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const status = req.query.status as string;

      const skip = (page - 1) * limit;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId },
        select: { id: true },
      });

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const where: any = {
        farmerProfileId: farmerProfile.id,
      };

      if (status && ["UNPAID", "PENDING", "PAID", "FAILED"].includes(status)) {
        where.paymentStatus = status;
      }

      const [payments, total, stats] = await Promise.all([
        prisma.farmerPayment.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: {
            order: {
              select: {
                id: true,
                totalAmount: true,
                overallStatus: true,
                createdAt: true,
                buyer: {
                  select: {
                    user: {
                      select: {
                        fullName: true,
                        phone: true,
                      },
                    },
                  },
                },
                items: {
                  select: {
                    quantity: true,
                    priceAtPurchase: true,
                    product: {
                      select: {
                        name: true,
                        unit: true,
                      },
                    },
                  },
                },
              },
            },
          },
        }),
        prisma.farmerPayment.count({ where }),
        prisma.farmerPayment.aggregate({
          where: {
            farmerProfileId: farmerProfile.id,
            paymentStatus: "PAID",
          },
          _sum: { amount: true },
          _count: true,
        }),
      ]);

      const formattedPayments = payments.map((payment) => ({
        id: payment.id,
        orderId: payment.orderId,
        amount: payment.amount,
        paymentStatus: payment.paymentStatus,
        paymentReference: payment.paymentReference,
        transactionId: payment.transactionId,
        momoProvider: payment.momoProvider,
        momoNumber: payment.momoNumber,
        paidAt: payment.paidAt?.toISOString() || null,
        createdAt: payment.createdAt.toISOString(),
        order: {
          id: payment.order.id,
          totalAmount: payment.order.totalAmount,
          overallStatus: payment.order.overallStatus,
          createdAt: payment.order.createdAt.toISOString(),
          buyerName: payment.order.buyer.user.fullName,
          buyerPhone: payment.order.buyer.user.phone,
          items: payment.order.items.map((item) => ({
            productName: item.product.name,
            quantity: item.quantity,
            unit: item.product.unit,
            price: item.priceAtPurchase,
          })),
        },
      }));

      ApiResponse.success(
        res,
        {
          payments: formattedPayments,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
          summary: {
            totalEarnings: stats._sum.amount || 0,
            totalPaidOrders: stats._count || 0,
          },
        },
        "Payment history retrieved",
      );
    } catch (error) {
      console.error("Get payment history error:", error);
      ApiResponse.error(res, "Failed to retrieve payment history", 500);
    }
  }

  static async getEarningsSummary(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId },
        select: { id: true, totalSales: true },
      });

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfLastMonth = new Date(
        now.getFullYear(),
        now.getMonth() - 1,
        1,
      );
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const [
        totalEarnings,
        thisMonthEarnings,
        lastMonthEarnings,
        thisWeekEarnings,
        pendingPayments,
        recentPayments,
      ] = await Promise.all([
        prisma.farmerPayment.aggregate({
          where: {
            farmerProfileId: farmerProfile.id,
            paymentStatus: "PAID",
          },
          _sum: { amount: true },
          _count: true,
        }),

        prisma.farmerPayment.aggregate({
          where: {
            farmerProfileId: farmerProfile.id,
            paymentStatus: "PAID",
            paidAt: { gte: startOfMonth },
          },
          _sum: { amount: true },
          _count: true,
        }),

        prisma.farmerPayment.aggregate({
          where: {
            farmerProfileId: farmerProfile.id,
            paymentStatus: "PAID",
            paidAt: { gte: startOfLastMonth, lt: startOfMonth },
          },
          _sum: { amount: true },
          _count: true,
        }),

        prisma.farmerPayment.aggregate({
          where: {
            farmerProfileId: farmerProfile.id,
            paymentStatus: "PAID",
            paidAt: { gte: startOfWeek },
          },
          _sum: { amount: true },
          _count: true,
        }),

        prisma.farmerPayment.aggregate({
          where: {
            farmerProfileId: farmerProfile.id,
            paymentStatus: "PENDING",
          },
          _sum: { amount: true },
          _count: true,
        }),

        prisma.farmerPayment.findMany({
          where: {
            farmerProfileId: farmerProfile.id,
            paymentStatus: "PAID",
          },
          orderBy: { paidAt: "desc" },
          take: 5,
          select: {
            id: true,
            amount: true,
            paidAt: true,
            orderId: true,
          },
        }),
      ]);

      const thisMonth = thisMonthEarnings._sum.amount || 0;
      const lastMonth = lastMonthEarnings._sum.amount || 0;
      const monthlyGrowth =
        lastMonth > 0
          ? (((thisMonth - lastMonth) / lastMonth) * 100).toFixed(1)
          : thisMonth > 0
            ? "100"
            : "0";

      ApiResponse.success(
        res,
        {
          totalEarnings: {
            amount: totalEarnings._sum.amount || 0,
            orderCount: totalEarnings._count || 0,
          },
          thisMonth: {
            amount: thisMonth,
            orderCount: thisMonthEarnings._count || 0,
            growth: `${Number(monthlyGrowth) >= 0 ? "+" : ""}${monthlyGrowth}%`,
          },
          thisWeek: {
            amount: thisWeekEarnings._sum.amount || 0,
            orderCount: thisWeekEarnings._count || 0,
          },
          pending: {
            amount: pendingPayments._sum.amount || 0,
            orderCount: pendingPayments._count || 0,
          },
          totalSales: farmerProfile.totalSales,
          recentPayments: recentPayments.map((p) => ({
            id: p.id,
            amount: p.amount,
            orderId: p.orderId,
            paidAt: p.paidAt?.toISOString() || null,
          })),
        },
        "Earnings summary retrieved",
      );
    } catch (error) {
      console.error("Get earnings summary error:", error);
      ApiResponse.error(res, "Failed to retrieve earnings summary", 500);
    }
  }
}
