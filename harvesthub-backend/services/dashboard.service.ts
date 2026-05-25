import prisma from "../prisma";

export class DashboardService {
  static async getStats() {
    const now = new Date();
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
      23,
      59,
      59,
    );

    const [
      totalRevenue,
      lastMonthRevenue,
      totalOrders,
      lastMonthOrders,
      currentMonthOrders,
      totalUsers,
      lastMonthUsers,
      activeFarmers,
      lastMonthActiveFarmers,
      totalRiders,
      totalProducts,
      pendingProducts,
      pendingOrders,
      activeDeliveries,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { paymentStatus: "PAID" },
        _sum: { totalAmount: true },
      }),
      prisma.order.aggregate({
        where: {
          paymentStatus: "PAID",
          paidAt: { gte: startOfLastMonth, lte: endOfLastMonth },
        },
        _sum: { totalAmount: true },
      }),
      prisma.order.count({
        where: { paymentStatus: { in: ["PAID", "PENDING"] } },
      }),
      prisma.order.count({
        where: {
          paymentStatus: { in: ["PAID", "PENDING"] },
          createdAt: { gte: startOfLastMonth, lte: endOfLastMonth },
        },
      }),
      prisma.order.count({
        where: {
          paymentStatus: { in: ["PAID", "PENDING"] },
          createdAt: { gte: startOfCurrentMonth },
        },
      }),
      prisma.user.count(),
      prisma.user.count({
        where: { createdAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
      }),
      prisma.farmerProfile.count({
        where: { verificationStatus: "VERIFIED" },
      }),
      prisma.farmerProfile.count({
        where: {
          verificationStatus: "VERIFIED",
          createdAt: { lte: endOfLastMonth },
        },
      }),
      prisma.riderProfile.count({
        where: { verificationStatus: "VERIFIED" },
      }),
      prisma.product.count({
        where: { approvalStatus: "APPROVED" },
      }),
      prisma.product.count({
        where: { approvalStatus: "PENDING" },
      }),
      prisma.order.count({
        where: { overallStatus: "PENDING", paymentStatus: "PAID" },
      }),
      prisma.delivery.count({
        where: {
          status: {
            in: [
              "PENDING",
              "ACCEPTED",
              "PICKING_UP",
              "PICKED_UP",
              "IN_TRANSIT",
            ],
          },
        },
      }),
    ]);

    const currentRevenue = totalRevenue._sum.totalAmount || 0;
    const prevRevenue = lastMonthRevenue._sum.totalAmount || 0;
    const revenueGrowth =
      prevRevenue > 0
        ? ((currentRevenue - prevRevenue) / prevRevenue) * 100
        : currentRevenue > 0
          ? 100
          : 0;

    const orderGrowth =
      lastMonthOrders > 0
        ? ((currentMonthOrders - lastMonthOrders) / lastMonthOrders) * 100
        : currentMonthOrders > 0
          ? 100
          : 0;

    const currentMonthUsers = await prisma.user.count({
      where: { createdAt: { gte: startOfCurrentMonth } },
    });
    const userGrowth =
      lastMonthUsers > 0
        ? ((currentMonthUsers - lastMonthUsers) / lastMonthUsers) * 100
        : currentMonthUsers > 0
          ? 100
          : 0;

    const farmerGrowth =
      lastMonthActiveFarmers > 0
        ? ((activeFarmers - lastMonthActiveFarmers) / lastMonthActiveFarmers) *
          100
        : activeFarmers > 0
          ? 100
          : 0;

    return {
      totalRevenue: currentRevenue,
      revenueGrowth: parseFloat(revenueGrowth.toFixed(1)),
      totalOrders,
      orderGrowth: parseFloat(orderGrowth.toFixed(1)),
      totalUsers,
      userGrowth: parseFloat(userGrowth.toFixed(1)),
      activeFarmers,
      farmerGrowth: parseFloat(farmerGrowth.toFixed(1)),
      totalRiders,
      totalProducts,
      pendingProducts,
      pendingOrders,
      activeDeliveries,
    };
  }

  static async getRevenueChart(period: string = "6months") {
    const now = new Date();
    let months = 6;
    if (period === "12months") months = 12;
    if (period === "3months") months = 3;

    const data: { month: string; revenue: number; orders: number }[] = [];

    for (let i = months - 1; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(
        now.getFullYear(),
        now.getMonth() - i + 1,
        0,
        23,
        59,
        59,
      );

      const [revenueAgg, orderCount] = await Promise.all([
        prisma.order.aggregate({
          where: {
            paymentStatus: "PAID",
            paidAt: { gte: start, lte: end },
          },
          _sum: { totalAmount: true },
        }),
        prisma.order.count({
          where: {
            paymentStatus: { in: ["PAID", "PENDING"] },
            createdAt: { gte: start, lte: end },
          },
        }),
      ]);

      const monthLabel = start.toLocaleString("default", {
        month: "short",
        year: "numeric",
      });

      data.push({
        month: monthLabel,
        revenue: revenueAgg._sum.totalAmount || 0,
        orders: orderCount,
      });
    }

    return data;
  }

  static async getOrdersChart() {
    const now = new Date();
    const data: {
      month: string;
      pending: number;
      confirmed: number;
      shipped: number;
      delivered: number;
      cancelled: number;
    }[] = [];

    for (let i = 5; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(
        now.getFullYear(),
        now.getMonth() - i + 1,
        0,
        23,
        59,
        59,
      );

      const statuses = await prisma.order.groupBy({
        by: ["overallStatus"],
        where: {
          createdAt: { gte: start, lte: end },
          paymentStatus: { in: ["PAID", "PENDING"] },
          overallStatus: { not: null },
        },
        _count: { overallStatus: true },
      });

      const statusMap: Record<string, number> = {};
      statuses.forEach((s) => {
        if (s.overallStatus) {
          statusMap[s.overallStatus] = s._count.overallStatus;
        }
      });

      const monthLabel = start.toLocaleString("default", { month: "short" });

      data.push({
        month: monthLabel,
        pending: statusMap["PENDING"] || 0,
        confirmed: statusMap["CONFIRMED"] || 0,
        shipped: statusMap["SHIPPED"] || 0,
        delivered: statusMap["DELIVERED"] || 0,
        cancelled: statusMap["CANCELLED"] || 0,
      });
    }

    return data;
  }

  static async getRecentOrders(limit: number = 8) {
    const orders = await prisma.order.findMany({
      where: { paymentStatus: { in: ["PAID", "PENDING"] } },
      include: {
        buyer: {
          select: {
            user: {
              select: {
                fullName: true,
                avatar: true,
              },
            },
          },
        },
        items: {
          select: {
            quantity: true,
            product: {
              select: { name: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return orders.map((order) => ({
      id: order.id,
      customerName: order.buyer.user.fullName,
      customerAvatar: order.buyer.user.avatar,
      totalAmount: order.totalAmount,
      status: order.overallStatus,
      paymentStatus: order.paymentStatus,
      fulfillmentType: order.fulfillmentType,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      itemSummary: order.items
        .slice(0, 2)
        .map((item) => item.product.name)
        .join(", "),
      createdAt: order.createdAt,
    }));
  }

  static async getTopProducts(limit: number = 5) {
    const topItems = await prisma.orderItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true },
      _count: { productId: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: limit,
    });

    const productIds = topItems.map((item) => item.productId);

    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        name: true,
        price: true,
        unit: true,
        images: true,
        category: true,
        averageRating: true,
        totalReviews: true,
        farmerProfile: {
          select: {
            farmName: true,
          },
        },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    return topItems.map((item) => {
      const product = productMap.get(item.productId);
      return {
        productId: item.productId,
        name: product?.name || "Unknown Product",
        image: product?.images?.[0] || null,
        category: product?.category || null,
        price: product?.price || 0,
        unit: product?.unit || "",
        farmName: product?.farmerProfile?.farmName || "",
        averageRating: product?.averageRating || 0,
        totalReviews: product?.totalReviews || 0,
        totalQuantitySold: item._sum.quantity || 0,
        totalOrders: item._count.productId,
      };
    });
  }

  static async getActivityFeed(limit: number = 15) {
    const activities: {
      id: string;
      type: string;
      title: string;
      description: string;
      timestamp: Date;
      icon?: string;
    }[] = [];

    const recentOrders = await prisma.order.findMany({
      where: { paymentStatus: "PAID" },
      select: {
        id: true,
        totalAmount: true,
        createdAt: true,
        buyer: {
          select: {
            user: { select: { fullName: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    recentOrders.forEach((order) => {
      activities.push({
        id: `order-${order.id}`,
        type: "ORDER",
        title: "New Order",
        description: `${order.buyer.user.fullName} placed an order for GH₵ ${order.totalAmount.toFixed(2)}`,
        timestamp: order.createdAt,
        icon: "shopping-bag",
      });
    });

    const recentUsers = await prisma.user.findMany({
      select: {
        id: true,
        fullName: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    recentUsers.forEach((user) => {
      activities.push({
        id: `user-${user.id}`,
        type: "USER",
        title: `New ${user.role.charAt(0) + user.role.slice(1).toLowerCase()}`,
        description: `${user.fullName} joined as a ${user.role.toLowerCase()}`,
        timestamp: user.createdAt,
        icon: "user-plus",
      });
    });

    const recentDeliveries = await prisma.delivery.findMany({
      where: { status: "DELIVERED" },
      select: {
        id: true,
        deliveredAt: true,
        createdAt: true,
        segment: {
          select: {
            order: {
              select: {
                id: true,
                buyer: {
                  select: {
                    user: { select: { fullName: true } },
                  },
                },
              },
            },
          },
        },
        rider: {
          select: {
            user: { select: { fullName: true } },
          },
        },
      },
      orderBy: { deliveredAt: "desc" },
      take: 5,
    });

    recentDeliveries.forEach((delivery) => {
      const buyerName = delivery.segment.order.buyer.user.fullName;
      const riderName = delivery.rider?.user.fullName || "Rider";

      activities.push({
        id: `delivery-${delivery.id}`,
        type: "DELIVERY",
        title: "Delivery Completed",
        description: `${riderName} delivered order to ${buyerName}`,
        timestamp: delivery.deliveredAt || delivery.createdAt,
        icon: "truck",
      });
    });

    const recentProducts = await prisma.product.findMany({
      where: { approvalStatus: "APPROVED", approvedAt: { not: null } },
      select: {
        id: true,
        name: true,
        approvedAt: true,
        farmerProfile: {
          select: { farmName: true },
        },
      },
      orderBy: { approvedAt: "desc" },
      take: 5,
    });

    recentProducts.forEach((product) => {
      activities.push({
        id: `product-${product.id}`,
        type: "PRODUCT",
        title: "Product Approved",
        description: `"${product.name}" by ${product.farmerProfile.farmName} was approved`,
        timestamp: product.approvedAt!,
        icon: "check-circle",
      });
    });

    activities.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    return activities.slice(0, limit);
  }

  static async getDashboard() {
    const [
      stats,
      revenueChart,
      ordersChart,
      recentOrders,
      topProducts,
      activityFeed,
    ] = await Promise.all([
      this.getStats(),
      this.getRevenueChart(),
      this.getOrdersChart(),
      this.getRecentOrders(),
      this.getTopProducts(),
      this.getActivityFeed(),
    ]);

    return {
      stats,
      revenueChart,
      ordersChart,
      recentOrders,
      topProducts,
      activityFeed,
    };
  }
}
