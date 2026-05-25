import prisma from "../prisma";

export interface AdminNotification {
  id: string;
  type: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  actionHref?: string;
  createdAt: Date;
}

export class AdminNotificationService {
  static async getNotifications(params: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  }) {
    const { page = 1, limit = 20, unreadOnly = false } = params;

    const notifications: AdminNotification[] = [];

    const pendingFarmers = await prisma.farmerProfile.findMany({
      where: { verificationStatus: "PENDING" },
      select: {
        id: true,
        farmName: true,
        createdAt: true,
        user: {
          select: { fullName: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    pendingFarmers.forEach((farmer) => {
      notifications.push({
        id: `farmer-verification-${farmer.id}`,
        type: "VERIFICATION",
        title: "Farmer verification request",
        description: `${farmer.user.fullName} (${farmer.farmName}) is awaiting verification`,
        time: farmer.createdAt.toISOString(),
        read: false,
        actionHref: "/farmers",
        createdAt: farmer.createdAt,
      });
    });

    const pendingRiders = await prisma.riderProfile.findMany({
      where: { verificationStatus: "PENDING" },
      select: {
        id: true,
        city: true,
        createdAt: true,
        user: {
          select: { fullName: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    pendingRiders.forEach((rider) => {
      notifications.push({
        id: `rider-verification-${rider.id}`,
        type: "VERIFICATION",
        title: "Rider verification request",
        description: `${rider.user.fullName} from ${rider.city} is awaiting verification`,
        time: rider.createdAt.toISOString(),
        read: false,
        actionHref: "/riders",
        createdAt: rider.createdAt,
      });
    });
    const pendingProducts = await prisma.product.findMany({
      where: { approvalStatus: "PENDING" },
      select: {
        id: true,
        name: true,
        createdAt: true,
        farmerProfile: {
          select: {
            farmName: true,
            user: { select: { fullName: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    pendingProducts.forEach((product) => {
      notifications.push({
        id: `product-approval-${product.id}`,
        type: "PRODUCT",
        title: "Product awaiting approval",
        description: `"${product.name}" by ${product.farmerProfile.farmName} needs review`,
        time: product.createdAt.toISOString(),
        read: false,
        actionHref: "/products",
        createdAt: product.createdAt,
      });
    });
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentOrders = await prisma.order.findMany({
      where: {
        paymentStatus: "PAID",
        createdAt: { gte: oneDayAgo },
      },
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
      take: 10,
    });

    recentOrders.forEach((order) => {
      notifications.push({
        id: `order-${order.id}`,
        type: "ORDER",
        title: "New order placed",
        description: `${order.buyer.user.fullName} placed an order for GH₵ ${order.totalAmount.toFixed(2)}`,
        time: order.createdAt.toISOString(),
        read: false,
        actionHref: "/orders",
        createdAt: order.createdAt,
      });
    });

    const recentUsers = await prisma.user.findMany({
      where: {
        createdAt: { gte: oneDayAgo },
      },
      select: {
        id: true,
        fullName: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    recentUsers.forEach((user) => {
      notifications.push({
        id: `user-registration-${user.id}`,
        type: "USER",
        title: `New ${user.role.toLowerCase()} registration`,
        description: `${user.fullName} joined as a ${user.role.toLowerCase()}`,
        time: user.createdAt.toISOString(),
        read: false,
        actionHref:
          user.role === "FARMER"
            ? "/farmers"
            : user.role === "RIDER"
              ? "/riders"
              : "/buyers",
        createdAt: user.createdAt,
      });
    });

    const pendingConfirmation = await prisma.order.findMany({
      where: {
        overallStatus: "PENDING",
        paymentStatus: "PAID",
      },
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

    pendingConfirmation.forEach((order) => {
      notifications.push({
        id: `order-pending-${order.id}`,
        type: "ORDER",
        title: "Order awaiting confirmation",
        description: `Order ${order.id} (GH₵ ${order.totalAmount.toFixed(2)}) needs confirmation`,
        time: order.createdAt.toISOString(),
        read: false,
        actionHref: "/orders",
        createdAt: order.createdAt,
      });
    });

    notifications.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const total = notifications.length;
    const paginated = notifications.slice((page - 1) * limit, page * limit);

    return {
      notifications: paginated,
      unreadCount: notifications.filter((n) => !n.read).length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getUnreadCount() {
    const [pendingFarmers, pendingRiders, pendingProducts, pendingOrders] =
      await Promise.all([
        prisma.farmerProfile.count({
          where: { verificationStatus: "PENDING" },
        }),
        prisma.riderProfile.count({
          where: { verificationStatus: "PENDING" },
        }),
        prisma.product.count({
          where: { approvalStatus: "PENDING" },
        }),
        prisma.order.count({
          where: { overallStatus: "PENDING", paymentStatus: "PAID" },
        }),
      ]);

    return {
      total: pendingFarmers + pendingRiders + pendingProducts + pendingOrders,
      pendingFarmers,
      pendingRiders,
      pendingProducts,
      pendingOrders,
    };
  }
}
