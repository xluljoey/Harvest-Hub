import { Request, Response } from "express";
import { PaymentStatus } from "@prisma/client";
import prisma from "../prisma";
import { OrderService } from "../services/order.service";

export class AdminTransactionController {
  static async getAllTransactions(req: Request, res: Response) {
    try {
      const adminId = (req as any).adminId;
      const admin = await prisma.admin.findUnique({
        where: { id: adminId as string },
      });

      if (!admin) {
        return res.status(401).json({
          success: false,
          message: "Admin not found",
        });
      }

      const { page = "1", limit = "10", status, type, search } = req.query;

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      const where: any = {
        farmerPayments: {
          some: {},
        },
      };

      if (status && status !== "all") {
        const statusMap: Record<string, PaymentStatus[]> = {
          completed: ["PAID"],
          pending: ["PENDING"],
          failed: ["FAILED"],
          refunded: ["REFUNDED"],
        };
        const mappedStatuses = statusMap[status as string];
        if (mappedStatuses) {
          where.paymentStatus = { in: mappedStatuses };
        }
      }

      if (type === "refund") {
        where.paymentStatus = "REFUNDED";
      } else if (type === "payment") {
        where.paymentStatus = { not: "REFUNDED" };
      }

      if (search) {
        const searchStr = search as string;
        where.OR = [
          { id: { contains: searchStr, mode: "insensitive" } },
          { contactName: { contains: searchStr, mode: "insensitive" } },
          { contactPhone: { contains: searchStr, mode: "insensitive" } },
          {
            buyer: {
              user: {
                fullName: { contains: searchStr, mode: "insensitive" },
              },
            },
          },
          {
            items: {
              some: {
                product: {
                  farmerProfile: {
                    farmName: {
                      contains: searchStr,
                      mode: "insensitive",
                    },
                  },
                },
              },
            },
          },
          {
            items: {
              some: {
                product: {
                  farmerProfile: {
                    user: {
                      fullName: {
                        contains: searchStr,
                        mode: "insensitive",
                      },
                    },
                  },
                },
              },
            },
          },
          {
            farmerPayments: {
              some: {
                paymentReference: {
                  contains: searchStr,
                  mode: "insensitive",
                },
              },
            },
          },
        ];
      }

      const [orders, total, statusCounts, summaryData] = await Promise.all([
        prisma.order.findMany({
          where,
          skip,
          take: limitNum,
          orderBy: { createdAt: "desc" },
          include: {
            buyer: {
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    email: true,
                    phone: true,
                    avatar: true,
                  },
                },
              },
            },
            items: {
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    images: true,
                    unit: true,
                    price: true,
                    farmerProfile: {
                      select: {
                        id: true,
                        farmName: true,
                        location: true,
                        region: true,
                        momoProvider: true,
                        momoNumber: true,
                        momoName: true,
                        user: {
                          select: {
                            id: true,
                            fullName: true,
                            avatar: true,
                            phone: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            farmerSegments: {
              include: {
                farmerProfile: {
                  select: {
                    id: true,
                    farmName: true,
                    user: {
                      select: {
                        id: true,
                        fullName: true,
                        avatar: true,
                        phone: true,
                      },
                    },
                  },
                },
                delivery: {
                  include: {
                    rider: {
                      include: {
                        user: {
                          select: {
                            fullName: true,
                            phone: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            farmerPayments: {
              include: {
                farmerProfile: {
                  select: {
                    id: true,
                    farmName: true,
                    momoProvider: true,
                    momoNumber: true,
                    momoName: true,
                    user: {
                      select: {
                        id: true,
                        fullName: true,
                        phone: true,
                        avatar: true,
                      },
                    },
                  },
                },
              },
            },
          },
        }),

        prisma.order.count({ where }),

        prisma.order.groupBy({
          by: ["paymentStatus"],
          where: {
            farmerPayments: {
              some: {},
            },
          },
          _count: { paymentStatus: true },
        }),

        getSummaryStats(),
      ]);

      const counts: Record<string, number> = {
        all: await prisma.order.count({
          where: {
            farmerPayments: {
              some: {},
            },
          },
        }),
      };

      const statusToTab: Record<string, string> = {
        PAID: "completed",
        PENDING: "pending",
        UNPAID: "pending",
        FAILED: "failed",
        REFUNDED: "refunded",
      };

      statusCounts.forEach((sc) => {
        const tabKey =
          statusToTab[sc.paymentStatus] || sc.paymentStatus.toLowerCase();
        counts[tabKey] = (counts[tabKey] || 0) + sc._count.paymentStatus;
      });

      const transactions = orders.map((order) => transformToTransaction(order));

      return res.status(200).json({
        success: true,
        data: {
          transactions,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
          },
          counts,
          summary: summaryData,
        },
      });
    } catch (error) {
      console.error("Error fetching transactions:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch transactions",
      });
    }
  }

  static async getTransactionById(req: Request, res: Response) {
    try {
      const adminId = (req as any).adminId;
      const admin = await prisma.admin.findUnique({
        where: { id: adminId as string },
      });

      if (!admin) {
        return res.status(401).json({
          success: false,
          message: "Admin not found",
        });
      }

      const orderId = req.params.transactionId as string;

      if (!orderId) {
        return res.status(400).json({
          success: false,
          message: "Transaction ID is required",
        });
      }

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          buyer: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  phone: true,
                  avatar: true,
                },
              },
            },
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  images: true,
                  unit: true,
                  price: true,
                  farmerProfile: {
                    select: {
                      id: true,
                      farmName: true,
                      location: true,
                      region: true,
                      momoProvider: true,
                      momoNumber: true,
                      momoName: true,
                      user: {
                        select: {
                          id: true,
                          fullName: true,
                          avatar: true,
                          phone: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          farmerSegments: {
            include: {
              farmerProfile: {
                select: {
                  id: true,
                  farmName: true,
                  user: {
                    select: {
                      id: true,
                      fullName: true,
                      avatar: true,
                      phone: true,
                    },
                  },
                },
              },
              delivery: {
                include: {
                  rider: {
                    include: {
                      user: {
                        select: {
                          fullName: true,
                          phone: true,
                          avatar: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          farmerPayments: {
            include: {
              farmerProfile: {
                select: {
                  farmName: true,
                  momoProvider: true,
                  momoNumber: true,
                  momoName: true,
                  user: {
                    select: {
                      id: true,
                      fullName: true,
                      phone: true,
                      avatar: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Transaction not found",
        });
      }

      const transaction = transformToTransaction(order);

      return res.status(200).json({
        success: true,
        data: transaction,
      });
    } catch (error) {
      console.error("Error fetching transaction:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch transaction",
      });
    }
  }

  static async verifyPendingFarmerPayments(req: Request, res: Response) {
    try {
      const adminId = (req as any).adminId;
      const admin = await prisma.admin.findUnique({
        where: { id: adminId as string },
      });

      if (!admin) {
        return res.status(401).json({
          success: false,
          message: "Admin not found",
        });
      }

      const result = await OrderService.processAllPendingDisbursements();

      return res.status(200).json({
        success: true,
        message: "Farmer payment verification completed",
        data: result,
      });
    } catch (error: any) {
      console.error("Verification error:", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to verify farmer payments",
      });
    }
  }

  static async verifySingleFarmerPayment(req: Request, res: Response) {
    try {
      const adminId = (req as any).adminId;
      const admin = await prisma.admin.findUnique({
        where: { id: adminId as string },
      });

      if (!admin) {
        return res.status(401).json({
          success: false,
          message: "Admin not found",
        });
      }

      const paymentId = req.params.paymentId;

      if (!paymentId || Array.isArray(paymentId)) {
        return res.status(400).json({
          success: false,
          message: "Valid payment ID is required",
        });
      }

      const result = await OrderService.verifyFarmerPayment(paymentId);

      return res.status(200).json({
        success: true,
        message: "Farmer payment verified",
        data: {
          id: result.id,
          orderId: result.orderId,
          farmerProfileId: result.farmerProfileId,
          amount: result.amount,
          status: result.paymentStatus,
          transactionId: result.transactionId,
          paidAt: result.paidAt,
        },
      });
    } catch (error: any) {
      console.error("Verification error:", error);
      return res.status(500).json({
        success: false,
        message: error.message || "Failed to verify farmer payment",
      });
    }
  }

  static async getPendingFarmerPayments(req: Request, res: Response) {
    try {
      const adminId = (req as any).adminId;
      const admin = await prisma.admin.findUnique({
        where: { id: adminId as string },
      });

      if (!admin) {
        return res.status(401).json({
          success: false,
          message: "Admin not found",
        });
      }

      const { page = "1", limit = "20" } = req.query;
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      const [payments, total] = await Promise.all([
        prisma.farmerPayment.findMany({
          where: {
            paymentStatus: "PENDING",
            transactionId: { not: null },
          },
          include: {
            farmerProfile: {
              select: {
                farmName: true,
                momoProvider: true,
                momoNumber: true,
                user: {
                  select: {
                    fullName: true,
                    phone: true,
                  },
                },
              },
            },
            order: {
              select: {
                id: true,
                totalAmount: true,
                createdAt: true,
                buyer: {
                  select: {
                    user: {
                      select: {
                        fullName: true,
                      },
                    },
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limitNum,
        }),
        prisma.farmerPayment.count({
          where: {
            paymentStatus: "PENDING",
            transactionId: { not: null },
          },
        }),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          payments: payments.map((p) => ({
            id: p.id,
            orderId: p.orderId,
            amount: p.amount,
            reference: p.paymentReference,
            transactionId: p.transactionId,
            momoProvider: p.momoProvider,
            momoNumber: p.momoNumber,
            createdAt: p.createdAt,
            farmer: {
              name: p.farmerProfile.user.fullName,
              farmName: p.farmerProfile.farmName,
              phone: p.farmerProfile.user.phone,
            },
            buyer: {
              name: p.order.buyer.user.fullName,
            },
          })),
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
          },
        },
      });
    } catch (error: any) {
      console.error("Error fetching pending payments:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch pending farmer payments",
      });
    }
  }
}

async function getSummaryStats() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [
    currentMonthRevenue,
    lastMonthRevenue,
    currentMonthSuccessful,
    lastMonthSuccessful,
    currentMonthFailed,
    lastMonthFailed,
    totalFees,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: {
        paymentStatus: "PAID",
        paidAt: { gte: startOfMonth },
      },
      _sum: { totalAmount: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: {
        paymentStatus: "PAID",
        paidAt: { gte: startOfLastMonth, lt: startOfMonth },
      },
      _sum: { totalAmount: true },
      _count: true,
    }),
    prisma.order.count({
      where: {
        paymentStatus: "PAID",
        paidAt: { gte: startOfMonth },
      },
    }),
    prisma.order.count({
      where: {
        paymentStatus: "PAID",
        paidAt: { gte: startOfLastMonth, lt: startOfMonth },
      },
    }),
    prisma.order.count({
      where: {
        paymentStatus: "FAILED",
        createdAt: { gte: startOfMonth },
      },
    }),
    prisma.order.count({
      where: {
        paymentStatus: "FAILED",
        createdAt: { gte: startOfLastMonth, lt: startOfMonth },
      },
    }),
    prisma.order.aggregate({
      where: {
        paymentStatus: "PAID",
        paidAt: { gte: startOfMonth },
      },
      _sum: { totalAmount: true },
    }),
  ]);

  const currentRevenue = currentMonthRevenue._sum.totalAmount || 0;
  const lastRevenue = lastMonthRevenue._sum.totalAmount || 0;
  const revenueChange =
    lastRevenue > 0
      ? (((currentRevenue - lastRevenue) / lastRevenue) * 100).toFixed(1)
      : "0";

  const successfulChange =
    lastMonthSuccessful > 0
      ? (
          ((currentMonthSuccessful - lastMonthSuccessful) /
            lastMonthSuccessful) *
          100
        ).toFixed(1)
      : "0";

  const failedChange =
    lastMonthFailed > 0
      ? (
          ((currentMonthFailed - lastMonthFailed) / lastMonthFailed) *
          100
        ).toFixed(1)
      : "0";

  const estimatedFees = (totalFees._sum.totalAmount || 0) * 0.05;
  const lastMonthFees = lastRevenue * 0.05;
  const feesChange =
    lastMonthFees > 0
      ? (((estimatedFees - lastMonthFees) / lastMonthFees) * 100).toFixed(1)
      : "0";

  return {
    totalRevenue: {
      value: currentRevenue,
      change: `${Number(revenueChange) >= 0 ? "+" : ""}${revenueChange}%`,
      trend: Number(revenueChange) >= 0 ? "up" : "down",
    },
    successful: {
      value: currentMonthSuccessful,
      change: `${Number(successfulChange) >= 0 ? "+" : ""}${successfulChange}%`,
      trend: Number(successfulChange) >= 0 ? "up" : "down",
    },
    failed: {
      value: currentMonthFailed,
      change: `${Number(failedChange) >= 0 ? "+" : "-"}${Math.abs(
        Number(failedChange),
      )}%`,
      trend: Number(failedChange) <= 0 ? "down" : "up",
    },
    totalFees: {
      value: estimatedFees,
      change: `${Number(feesChange) >= 0 ? "+" : ""}${feesChange}%`,
      trend: Number(feesChange) >= 0 ? "up" : "down",
    },
  };
}

function transformToTransaction(order: any) {
  const farmersMap = new Map();
  order.items.forEach((item: any) => {
    const fp = item.product.farmerProfile;
    if (fp && !farmersMap.has(fp.id)) {
      farmersMap.set(fp.id, {
        id: fp.id,
        name: fp.user.fullName,
        avatar: fp.user.avatar || "",
        farm: fp.farmName,
        phone: fp.user.phone,
        location: `${fp.location}, ${formatRegion(fp.region)}`,
        momoProvider: fp.momoProvider,
        momoNumber: fp.momoNumber,
        momoName: fp.momoName,
      });
    }
  });

  const farmers = Array.from(farmersMap.values());
  const primaryFarmer = farmers[0] || {
    name: "Unknown",
    avatar: "",
    farm: "Unknown",
    phone: "",
    location: "",
  };

  const subtotal = order.items.reduce(
    (sum: number, item: any) => sum + item.priceAtPurchase * item.quantity,
    0,
  );
  
  const platformFeeRate = 0.05;
  const platformFee = subtotal * platformFeeRate;

  const momoFeeRate = 0.015;
  const momoProcessingFee = order.totalAmount * momoFeeRate;

  const totalFee = platformFee + momoProcessingFee;
  const netAmount = order.totalAmount - totalFee;

  const farmerPayouts =
    order.farmerPayments?.map((fp: any) => ({
      id: fp.id,
      farmerId: fp.farmerProfileId,
      farmerName: fp.farmerProfile?.user?.fullName || "Unknown",
      farmName: fp.farmerProfile?.farmName || "Unknown Farm",
      amount: fp.amount,
      status: fp.paymentStatus,
      reference: fp.paymentReference,
      transactionId: fp.transactionId,
      momoProvider: fp.momoProvider,
      momoNumber: fp.momoNumber,
      paidAt: fp.paidAt?.toISOString() || null,
    })) || [];

  const totalFarmerPayout = farmerPayouts.reduce(
    (sum: number, fp: any) => sum + fp.amount,
    0,
  );


  let type = "payment";
  if (order.paymentStatus === "REFUNDED") type = "refund";

  const statusMap: Record<string, string> = {
    PAID: "completed",
    PENDING: "pending",
    UNPAID: "pending",
    FAILED: "failed",
    REFUNDED: "refunded",
  };
  const displayStatus = statusMap[order.paymentStatus] || "pending";

  const firstPayment = order.farmerPayments?.[0];

  const buyerPhone = order.contactPhone || order.buyer?.user?.phone || "";
  const { method, provider, accountNumber } = extractPaymentDetails(
    buyerPhone,
    firstPayment?.momoProvider,
  );

  const timeline = buildTransactionTimeline(order);

  return {
    id: `TXN-${order.id}`,
    orderId: order.id,
    orderNumber: order.id,
    customer: {
      name: order.buyer.user.fullName,
      avatar: order.buyer.user.avatar || "",
      email: order.buyer.user.email || "",
      phone: order.buyer.user.phone,
    },
    farmer: {
      name: primaryFarmer.name,
      avatar: primaryFarmer.avatar,
      farm: primaryFarmer.farm,
      phone: primaryFarmer.phone,
      location: primaryFarmer.location,
    },
    farmers,
    amount: order.totalAmount,
    fee: totalFee,
    net: netAmount,
    method,
    provider,
    accountNumber,
    status: displayStatus,
    type,
    reference: firstPayment?.paymentReference || `ORDER-${order.id}`,
    description:
      type === "refund"
        ? `Refund for cancelled order ${order.id}`
        : `Payment for order ${order.id}`,
    date: order.createdAt.toISOString(),
    completedAt: order.paidAt ? order.paidAt.toISOString() : "",
    items: order.items.map((item: any) => ({
      name: item.product.name,
      quantity: item.quantity,
      unit: item.product.unit.toLowerCase(),
      price: item.priceAtPurchase,
    })),
    breakdown: {
      subtotal,
      platformFee: Math.round(platformFee * 100) / 100,
      momoProcessingFee: Math.round(momoProcessingFee * 100) / 100,
      farmerPayout: Math.round(totalFarmerPayout * 100) / 100,
      
    },
    farmerPayments: farmerPayouts,
    timeline,
    failureReason:
      order.paymentStatus === "FAILED"
        ? "Payment was not completed. The customer may have cancelled or had insufficient funds."
        : undefined,
    refundReason:
      order.paymentStatus === "REFUNDED"
        ? "Order was cancelled and a refund was issued."
        : undefined,
  };
}

function extractPaymentDetails(
  phoneNumber: string | null,
  momoProvider?: string | null,
) {
  if (!phoneNumber) {
    return {
      method: "mobile_money",
      provider: "MTN MoMo",
      accountNumber: "N/A",
    };
  }

  const providerName = momoProvider || detectProvider(phoneNumber);
  const formattedNumber = formatPhoneForDisplay(phoneNumber);

  return {
    method: "mobile_money",
    provider: providerName,
    accountNumber: formattedNumber,
  };
}

function formatPhoneForDisplay(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");

  if (cleaned.startsWith("233") && cleaned.length === 12) {
    const local = cleaned.slice(3);
    return `0${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`;
  }

  if (cleaned.startsWith("0") && cleaned.length === 10) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
  }

  if (cleaned.startsWith("256") && cleaned.length === 12) {
    return `+256 ${cleaned.slice(3, 6)} ${cleaned.slice(6, 9)} ${cleaned.slice(9)}`;
  }

  return phone;
}

function detectProvider(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");

  let localNumber = cleaned;
  if (cleaned.startsWith("233")) {
    localNumber = "0" + cleaned.slice(3);
  }

  const prefix = localNumber.slice(0, 3);

  const mtnPrefixes = ["024", "054", "055", "059"];
  const vodafonePrefixes = ["020", "050"];
  const airtelTigoPrefixes = ["027", "057", "026", "056"];

  if (mtnPrefixes.includes(prefix)) {
    return "MTN MoMo";
  }
  if (vodafonePrefixes.includes(prefix)) {
    return "Vodafone Cash";
  }
  if (airtelTigoPrefixes.includes(prefix)) {
    return "AirtelTigo Money";
  }

  return "Mobile Money";
}

function maskPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, "");

  if (cleaned.length < 6) {
    return phone;
  }

  if (cleaned.startsWith("233")) {
    const localNumber = cleaned.slice(3);
    const prefix = localNumber.slice(0, 3);
    const suffix = localNumber.slice(-3);
    return `0${prefix} XXX ${suffix}`;
  }

  if (cleaned.startsWith("0")) {
    const prefix = cleaned.slice(0, 4);
    const suffix = cleaned.slice(-3);
    return `${prefix} XXX ${suffix}`;
  }

  const prefix = cleaned.slice(0, 3);
  const suffix = cleaned.slice(-3);
  return `${prefix} XXX ${suffix}`;
}

function formatRegion(region: string): string {
  return region
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildTransactionTimeline(order: any) {
  const timeline: {
    label: string;
    date: string;
    completed: boolean;
  }[] = [];

  timeline.push({
    label: "Payment Initiated",
    date: order.createdAt.toISOString(),
    completed: true,
  });

  if (order.paymentStatus === "FAILED") {
    timeline.push({
      label: "Payment Processing",
      date: order.createdAt.toISOString(),
      completed: true,
    });
    timeline.push({
      label: "Payment Failed",
      date: order.updatedAt.toISOString(),
      completed: true,
    });
    return timeline;
  }

  if (order.paymentStatus === "REFUNDED") {
    timeline.push({
      label: "Payment Confirmed",
      date: order.paidAt?.toISOString() || order.createdAt.toISOString(),
      completed: true,
    });
    timeline.push({
      label: "Refund Initiated",
      date: order.updatedAt.toISOString(),
      completed: true,
    });
    timeline.push({
      label: "Refund Completed",
      date: order.updatedAt.toISOString(),
      completed: true,
    });
    return timeline;
  }

  if (order.paymentStatus === "PAID") {
    timeline.push({
      label: "Payment Processing",
      date: order.createdAt.toISOString(),
      completed: true,
    });
    timeline.push({
      label: "Buyer Payment Confirmed",
      date: order.paidAt?.toISOString() || order.updatedAt.toISOString(),
      completed: true,
    });

    const allFarmersPaid = order.farmerPayments?.every(
      (fp: any) => fp.paymentStatus === "PAID",
    );
    const someFarmersPaid = order.farmerPayments?.some(
      (fp: any) => fp.paymentStatus === "PAID",
    );

    timeline.push({
      label: "Farmer Payments Processing",
      date: order.paidAt?.toISOString() || order.updatedAt.toISOString(),
      completed: someFarmersPaid || allFarmersPaid,
    });

    timeline.push({
      label: "All Farmers Paid",
      date: allFarmersPaid
        ? order.farmerPayments
            ?.filter((fp: any) => fp.paidAt)
            .sort(
              (a: any, b: any) =>
                new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
            )[0]
            ?.paidAt?.toISOString() || ""
        : "",
      completed: allFarmersPaid,
    });

    return timeline;
  }

  timeline.push({
    label: "Awaiting Payment Confirmation",
    date: order.createdAt.toISOString(),
    completed: true,
  });
  timeline.push({
    label: "Payment Confirmed",
    date: "",
    completed: false,
  });
  timeline.push({
    label: "Farmer Payments",
    date: "",
    completed: false,
  });

  return timeline;
}
