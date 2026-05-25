import { Request, Response } from "express";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import prisma from "../prisma";

export class AdminOrderController {
  static async getAllOrders(req: Request, res: Response) {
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

      const { page = "1", limit = "10", status, payment, search } = req.query;

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      const where: any = {};

      if (status && status !== "all") {
        where.overallStatus = (status as string).toUpperCase() as OrderStatus;
      }

      if (payment && payment !== "all") {
        where.paymentStatus = (
          payment as string
        ).toUpperCase() as PaymentStatus;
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
            buyer: {
              user: {
                phone: { contains: searchStr, mode: "insensitive" },
              },
            },
          },
          {
            items: {
              some: {
                product: {
                  farmerProfile: {
                    farmName: { contains: searchStr, mode: "insensitive" },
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
                      fullName: { contains: searchStr, mode: "insensitive" },
                    },
                  },
                },
              },
            },
          },
        ];
      }

      const [orders, total, statusCounts] = await Promise.all([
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
                    farmerProfileId: true,
                    farmerProfile: {
                      select: {
                        id: true,
                        farmName: true,
                        location: true,
                        region: true,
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
                    location: true,
                    region: true,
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
                rider: {
                  include: {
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
                riderAssignments: {
                  include: {
                    rider: {
                      include: {
                        user: {
                          select: {
                            fullName: true,
                            avatar: true,
                            phone: true,
                          },
                        },
                      },
                    },
                  },
                  orderBy: { createdAt: "desc" },
                },
              },
            },
            farmerPayments: {
              include: {
                farmerProfile: {
                  select: {
                    id: true,
                    farmName: true,
                    location: true,
                    user: {
                      select: {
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
        }),

        prisma.order.count({ where }),

        prisma.order.groupBy({
          by: ["overallStatus"],
          _count: { overallStatus: true },
        }),
      ]);

      const totalOrders = await prisma.order.count();
      const counts: Record<string, number> = { all: totalOrders };
      statusCounts.forEach((sc) => {
        if (sc.overallStatus) {
          counts[sc.overallStatus.toLowerCase()] = sc._count.overallStatus;
        }
      });

      const transformedOrders = orders.map((order) => transformOrder(order));

      return res.status(200).json({
        success: true,
        data: {
          orders: transformedOrders,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
          },
          counts,
        },
      });
    } catch (error) {
      console.error("Error fetching admin orders:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch orders",
      });
    }
  }

  static async getOrderById(req: Request, res: Response) {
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

      const orderId = req.params.orderId as string;

      if (!orderId) {
        return res.status(400).json({
          success: false,
          message: "Order ID is required",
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
                  farmerProfileId: true,
                  farmerProfile: {
                    select: {
                      id: true,
                      farmName: true,
                      location: true,
                      region: true,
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
              productReview: true,
            },
          },
          farmerSegments: {
            include: {
              farmerProfile: {
                select: {
                  id: true,
                  farmName: true,
                  location: true,
                  region: true,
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
              rider: {
                include: {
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
              riderAssignments: {
                include: {
                  rider: {
                    include: {
                      user: {
                        select: {
                          fullName: true,
                          avatar: true,
                          phone: true,
                        },
                      },
                    },
                  },
                },
                orderBy: { createdAt: "desc" },
              },
            },
          },
          farmerPayments: {
            include: {
              farmerProfile: {
                select: {
                  id: true,
                  farmName: true,
                  location: true,
                  user: {
                    select: {
                      fullName: true,
                      avatar: true,
                      phone: true,
                    },
                  },
                },
              },
            },
          },
          productReviews: true,
          riderReviews: true,
        },
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      const transformedOrder = transformOrder(order);

      return res.status(200).json({
        success: true,
        data: transformedOrder,
      });
    } catch (error) {
      console.error("Error fetching order:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch order",
      });
    }
  }

  static async updateOrderStatus(req: Request, res: Response) {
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

      const orderId = req.params.orderId as string;

      if (!orderId) {
        return res.status(400).json({
          success: false,
          message: "Order ID is required",
        });
      }

      const { status, segmentId } = req.body;

      const validStatuses: OrderStatus[] = [
        "PENDING",
        "CONFIRMED",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
      ];

      const upperStatus = status?.toUpperCase() as OrderStatus;

      if (!upperStatus || !validStatuses.includes(upperStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
        });
      }

      const existingOrder = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          farmerSegments: true,
        },
      });

      if (!existingOrder) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      if (segmentId) {
        const segmentIdStr = segmentId as string;
        const segment = existingOrder.farmerSegments.find(
          (s) => s.id === segmentIdStr,
        );
        if (!segment) {
          return res.status(404).json({
            success: false,
            message: "Segment not found",
          });
        }

        await prisma.$transaction(async (tx) => {
          await tx.farmerOrderSegment.update({
            where: { id: segmentIdStr },
            data: { status: upperStatus },
          });

          const allSegments = await tx.farmerOrderSegment.findMany({
            where: { orderId },
            select: { status: true },
          });

          const overallStatus = computeOverallOrderStatus(
            allSegments.map((s) => s.status),
          );

          await tx.order.update({
            where: { id: orderId },
            data: { overallStatus },
          });
        });

        return res.status(200).json({
          success: true,
          message: `Segment status updated to ${upperStatus}`,
        });
      }

      await prisma.$transaction(async (tx) => {
        await tx.farmerOrderSegment.updateMany({
          where: { orderId },
          data: { status: upperStatus },
        });

        await tx.order.update({
          where: { id: orderId },
          data: { overallStatus: upperStatus },
        });
      });

      return res.status(200).json({
        success: true,
        message: `Order status updated to ${upperStatus}`,
      });
    } catch (error) {
      console.error("Error updating order status:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update order status",
      });
    }
  }

  static async getOrderSegments(req: Request, res: Response) {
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

      const orderId = req.params.orderId as string;

      if (!orderId) {
        return res.status(400).json({
          success: false,
          message: "Order ID is required",
        });
      }

      const segments = await prisma.farmerOrderSegment.findMany({
        where: { orderId },
        include: {
          farmerProfile: {
            select: {
              id: true,
              farmName: true,
              location: true,
              region: true,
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
          rider: {
            include: {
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
          riderAssignments: {
            include: {
              rider: {
                include: {
                  user: {
                    select: {
                      fullName: true,
                      avatar: true,
                      phone: true,
                    },
                  },
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "asc" },
      });

      const transformedSegments = segments.map((segment) => ({
        id: segment.id,
        orderId: segment.orderId,
        status: segment.status.toLowerCase(),
        deliveryStatus: segment.deliveryStatus?.toLowerCase() || null,
        totalAmount: segment.totalAmount,
        riderType: segment.riderType?.toLowerCase() || null,
        externalRiderName: segment.externalRiderName,
        externalCompany: segment.externalCompany,
        externalPhone: segment.externalPhone,
        assignedAt: segment.assignedAt?.toISOString() || null,
        pickedUpAt: segment.pickedUpAt?.toISOString() || null,
        deliveredAt: segment.deliveredAt?.toISOString() || null,
        farmer: {
          id: segment.farmerProfile.id,
          name: segment.farmerProfile.user.fullName,
          avatar: segment.farmerProfile.user.avatar || "",
          farm: segment.farmerProfile.farmName,
          phone: segment.farmerProfile.user.phone,
          location: `${segment.farmerProfile.location}, ${formatRegion(segment.farmerProfile.region)}`,
        },
        rider: segment.rider
          ? {
              id: segment.rider.id,
              name: segment.rider.user.fullName,
              avatar: segment.rider.user.avatar || "",
              phone: segment.rider.user.phone,
            }
          : null,
        delivery: segment.delivery
          ? {
              id: segment.delivery.id,
              status: segment.delivery.status.toLowerCase(),
              riderType: segment.delivery.riderType.toLowerCase(),
              externalRiderName: segment.delivery.externalRiderName,
              externalCompany: segment.delivery.externalCompany,
              externalPhone: segment.delivery.externalPhone,
              assignedAt: segment.delivery.assignedAt?.toISOString() || null,
              pickedUpAt: segment.delivery.pickedUpAt?.toISOString() || null,
              deliveredAt: segment.delivery.deliveredAt?.toISOString() || null,
            }
          : null,
        riderAssignments: segment.riderAssignments.map((ra) => ({
          id: ra.id,
          status: ra.status.toLowerCase(),
          rejectionReason: ra.rejectionReason,
          rider: {
            name: ra.rider.user.fullName,
            avatar: ra.rider.user.avatar || "",
            phone: ra.rider.user.phone,
          },
          createdAt: ra.createdAt.toISOString(),
        })),
        createdAt: segment.createdAt.toISOString(),
        updatedAt: segment.updatedAt.toISOString(),
      }));

      return res.status(200).json({
        success: true,
        data: transformedSegments,
      });
    } catch (error) {
      console.error("Error fetching order segments:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch order segments",
      });
    }
  }

  static async updateSegmentStatus(req: Request, res: Response) {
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

      const orderId = req.params.orderId as string;
      const segmentId = req.params.segmentId as string;

      if (!orderId || !segmentId) {
        return res.status(400).json({
          success: false,
          message: "Order ID and Segment ID are required",
        });
      }

      const { status } = req.body;

      const validStatuses: OrderStatus[] = [
        "PENDING",
        "CONFIRMED",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
      ];

      const upperStatus = status?.toUpperCase() as OrderStatus;

      if (!upperStatus || !validStatuses.includes(upperStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
        });
      }

      const segment = await prisma.farmerOrderSegment.findFirst({
        where: {
          id: segmentId,
          orderId: orderId,
        },
      });

      if (!segment) {
        return res.status(404).json({
          success: false,
          message: "Segment not found",
        });
      }

      await prisma.$transaction(async (tx) => {
        await tx.farmerOrderSegment.update({
          where: { id: segmentId },
          data: { status: upperStatus },
        });

        const allSegments = await tx.farmerOrderSegment.findMany({
          where: { orderId: orderId },
          select: { status: true },
        });

        const overallStatus = computeOverallOrderStatus(
          allSegments.map((s) => s.status),
        );

        await tx.order.update({
          where: { id: orderId },
          data: { overallStatus },
        });
      });

      return res.status(200).json({
        success: true,
        message: `Segment status updated to ${upperStatus}`,
      });
    } catch (error) {
      console.error("Error updating segment status:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to update segment status",
      });
    }
  }
}

function computeOverallOrderStatus(statuses: OrderStatus[]): OrderStatus {
  if (statuses.length === 0) return OrderStatus.PENDING;
  if (statuses.every((s) => s === OrderStatus.DELIVERED))
    return OrderStatus.DELIVERED;
  if (statuses.every((s) => s === OrderStatus.CANCELLED))
    return OrderStatus.CANCELLED;
  if (
    statuses.some((s) => s === OrderStatus.CANCELLED) &&
    statuses.every(
      (s) => s === OrderStatus.CANCELLED || s === OrderStatus.DELIVERED,
    )
  ) {
    return OrderStatus.DELIVERED;
  }
  if (
    statuses.some(
      (s) => s === OrderStatus.SHIPPED || s === OrderStatus.DELIVERED,
    )
  )
    return OrderStatus.SHIPPED;
  if (statuses.some((s) => s === OrderStatus.CONFIRMED))
    return OrderStatus.CONFIRMED;
  return OrderStatus.PENDING;
}

function transformOrder(order: any) {
  const farmersMap = new Map();

  if (order.farmerSegments && order.farmerSegments.length > 0) {
    order.farmerSegments.forEach((segment: any) => {
      const fp = segment.farmerProfile;
      if (fp && !farmersMap.has(fp.id)) {
        farmersMap.set(fp.id, {
          id: fp.id,
          name: fp.user.fullName,
          avatar: fp.user.avatar || "",
          farm: fp.farmName,
          phone: fp.user.phone,
          location: `${fp.location}, ${formatRegion(fp.region)}`,
        });
      }
    });
  } else {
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
        });
      }
    });
  }

  const farmers = Array.from(farmersMap.values());
  const primaryFarmer = farmers[0] || {
    id: "",
    name: "Unknown",
    avatar: "",
    farm: "Unknown",
    phone: "",
    location: "",
  };

  const farmerGroups = (order.farmerSegments || []).map((segment: any) => {
    const fp = segment.farmerProfile;
    const segmentItems = order.items.filter(
      (item: any) => item.product.farmerProfileId === segment.farmerProfileId,
    );

    const payment = order.farmerPayments?.find(
      (p: any) => p.farmerProfileId === segment.farmerProfileId,
    );

    let rider = null;
    if (segment.rider) {
      rider = {
        id: segment.rider.id,
        name: segment.rider.user.fullName,
        avatar: segment.rider.user.avatar || "",
        phone: segment.rider.user.phone,
      };
    } else if (segment.delivery?.rider) {
      const r = segment.delivery.rider;
      rider = {
        id: r.id,
        name: r.user.fullName,
        avatar: r.user.avatar || "",
        phone: r.user.phone,
        vehicle: `${formatVehicleType(r.vehicleType)}${r.vehiclePlateNumber ? ` - ${r.vehiclePlateNumber}` : ""}`,
      };
    }

    return {
      segment: {
        id: segment.id,
        status: segment.status.toLowerCase(),
        deliveryStatus: segment.deliveryStatus?.toLowerCase() || null,
        totalAmount: segment.totalAmount,
        riderType: segment.riderType?.toLowerCase() || null,
        externalRiderName: segment.externalRiderName,
        externalCompany: segment.externalCompany,
        externalPhone: segment.externalPhone,
        assignedAt: segment.assignedAt?.toISOString() || null,
        pickedUpAt: segment.pickedUpAt?.toISOString() || null,
        deliveredAt: segment.deliveredAt?.toISOString() || null,
      },
      farmer: {
        id: fp.id,
        name: fp.user.fullName,
        avatar: fp.user.avatar || "",
        farm: fp.farmName,
        phone: fp.user.phone,
        location: `${fp.location}, ${formatRegion(fp.region)}`,
      },
      items: segmentItems.map((item: any) => ({
        id: item.id,
        productId: item.product.id,
        name: item.product.name,
        image: item.product.images?.[0] || "",
        quantity: item.quantity,
        unit: item.product.unit.toLowerCase(),
        priceAtPurchase: item.priceAtPurchase,
      })),
      subtotal: segmentItems.reduce(
        (sum: number, item: any) => sum + item.priceAtPurchase * item.quantity,
        0,
      ),
      rider,
      delivery: segment.delivery
        ? {
            id: segment.delivery.id,
            status: segment.delivery.status.toLowerCase(),
            riderType: segment.delivery.riderType.toLowerCase(),
            externalRiderName: segment.delivery.externalRiderName,
            externalCompany: segment.delivery.externalCompany,
            externalPhone: segment.delivery.externalPhone,
            assignedAt: segment.delivery.assignedAt?.toISOString() || null,
            pickedUpAt: segment.delivery.pickedUpAt?.toISOString() || null,
            deliveredAt: segment.delivery.deliveredAt?.toISOString() || null,
          }
        : null,
      payment: payment
        ? {
            id: payment.id,
            amount: payment.amount,
            paymentStatus: payment.paymentStatus.toLowerCase(),
            paidAt: payment.paidAt?.toISOString() || null,
          }
        : null,
      riderAssignments: (segment.riderAssignments || []).map((ra: any) => ({
        id: ra.id,
        status: ra.status.toLowerCase(),
        rejectionReason: ra.rejectionReason,
        rider: {
          name: ra.rider.user.fullName,
          avatar: ra.rider.user.avatar || "",
          phone: ra.rider.user.phone,
        },
        createdAt: ra.createdAt.toISOString(),
      })),
      timeline: buildSegmentTimeline(segment, order, payment),
    };
  });

  const subtotal = order.items.reduce(
    (sum: number, item: any) => sum + item.priceAtPurchase * item.quantity,
    0,
  );
  
  const timeline = buildOrderTimeline(order);

  return {
    id: order.id,
    orderNumber: order.id,
    buyer: {
      id: order.buyer.user.id,
      name: order.buyer.user.fullName,
      avatar: order.buyer.user.avatar || "",
      email: order.buyer.user.email || "",
      phone: order.buyer.user.phone,
    },
    farmer: primaryFarmer,
    farmers,
    farmerGroups,
    items: order.items.map((item: any) => ({
      id: item.id,
      productId: item.product.id,
      name: item.product.name,
      image: item.product.images?.[0] || "",
      quantity: item.quantity,
      unit: item.product.unit.toLowerCase(),
      priceAtPurchase: item.priceAtPurchase,
      farmerId: item.product.farmerProfileId,
      farmerName: item.product.farmerProfile?.user?.fullName || "Unknown",
      farmName: item.product.farmerProfile?.farmName || "Unknown",
    })),
    subtotal,
    total: order.totalAmount,
    status: (order.overallStatus || "pending").toLowerCase(),
    payment: order.paymentStatus.toLowerCase(),
    paymentMethod: "Mobile Money (MoMo)",
    paymentReference: order.id,
    paidAt: order.paidAt?.toISOString() || null,
    deliveryAddress: {
      label: order.fulfillmentType === "PICKUP" ? "Pickup" : "Delivery",
      address: order.deliveryAddress || "N/A",
      region: order.deliveryRegion ? formatRegion(order.deliveryRegion) : "N/A",
      city: order.deliveryCity || "N/A",
    },
    fulfillmentType: order.fulfillmentType.toLowerCase(),
    timeline,
    note: order.notes || "",
    contactName: order.contactName,
    contactPhone: order.contactPhone,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    farmerPayments: (order.farmerPayments || []).map((fp: any) => ({
      id: fp.id,
      farmerId: fp.farmerProfileId,
      farmerName: fp.farmerProfile?.user?.fullName || "Unknown",
      farmName: fp.farmerProfile?.farmName || "Unknown",
      amount: fp.amount,
      paymentStatus: fp.paymentStatus.toLowerCase(),
      paidAt: fp.paidAt?.toISOString() || null,
    })),
  };
}

function buildOrderTimeline(order: any) {
  const timeline: { label: string; date: string; completed: boolean }[] = [];

  timeline.push({
    label: "Order Placed",
    date: order.createdAt.toISOString(),
    completed: true,
  });

  const overallStatus = order.overallStatus || "PENDING";

  if (overallStatus === "CANCELLED") {
    if (order.paymentStatus === "PAID" || order.paymentStatus === "REFUNDED") {
      timeline.push({
        label: "Payment Confirmed",
        date: order.paidAt?.toISOString() || order.createdAt.toISOString(),
        completed: true,
      });
    }
    timeline.push({
      label: "Cancelled",
      date: order.updatedAt.toISOString(),
      completed: true,
    });
    if (order.paymentStatus === "REFUNDED") {
      timeline.push({
        label: "Refund Issued",
        date: order.updatedAt.toISOString(),
        completed: true,
      });
    }
    return timeline;
  }

  const paymentDone =
    order.paymentStatus === "PAID" || order.paymentStatus === "REFUNDED";
  timeline.push({
    label: "Payment Confirmed",
    date: paymentDone
      ? order.paidAt?.toISOString() || order.createdAt.toISOString()
      : "",
    completed: paymentDone,
  });

  const isConfirmed = ["CONFIRMED", "SHIPPED", "DELIVERED"].includes(
    overallStatus,
  );
  timeline.push({
    label: "Order Confirmed",
    date: isConfirmed ? order.updatedAt.toISOString() : "",
    completed: isConfirmed,
  });

  const isShipped = ["SHIPPED", "DELIVERED"].includes(overallStatus);
  const earliestPickup = order.farmerSegments
    ?.map((s: any) => s.pickedUpAt || s.delivery?.pickedUpAt)
    .filter(Boolean)
    .sort()[0];

  timeline.push({
    label: "Shipped",
    date: isShipped
      ? earliestPickup?.toISOString() || order.updatedAt.toISOString()
      : "",
    completed: isShipped,
  });

  const isDelivered = overallStatus === "DELIVERED";
  const latestDelivery = order.farmerSegments
    ?.filter((s: any) => s.status === "DELIVERED")
    .map((s: any) => s.deliveredAt || s.delivery?.deliveredAt)
    .filter(Boolean)
    .sort()
    .reverse()[0];

  timeline.push({
    label: "Delivered",
    date: isDelivered
      ? latestDelivery?.toISOString() || order.updatedAt.toISOString()
      : "",
    completed: isDelivered,
  });

  return timeline;
}

function buildSegmentTimeline(segment: any, order: any, payment: any) {
  const steps: { label: string; done: boolean; date?: string }[] = [];

  steps.push({
    label: "Order Placed",
    done: true,
    date: order.createdAt.toISOString(),
  });

  if (order.paymentStatus === "PAID" && order.paidAt) {
    steps.push({
      label: "Payment Received",
      done: true,
      date: order.paidAt.toISOString(),
    });
  } else if (order.paymentStatus === "PENDING") {
    steps.push({ label: "Payment Pending", done: false });
  } else if (order.paymentStatus === "FAILED") {
    steps.push({ label: "Payment Failed", done: true });
  }

  if (["CONFIRMED", "SHIPPED", "DELIVERED"].includes(segment.status)) {
    steps.push({
      label: "Order Confirmed",
      done: true,
      date: segment.updatedAt?.toISOString(),
    });
  }

  if (payment) {
    const paymentStatus = payment.paymentStatus.toLowerCase();
    if (paymentStatus === "paid") {
      steps.push({
        label: "Farmer Paid",
        done: true,
        date: payment.paidAt?.toISOString(),
      });
    } else if (paymentStatus === "pending") {
      steps.push({ label: "Farmer Payment Processing", done: false });
    } else if (paymentStatus === "failed") {
      steps.push({ label: "Farmer Payment Failed", done: true });
    }
  }

  if (order.fulfillmentType === "DELIVERY") {
    if (segment.assignedAt || segment.delivery?.assignedAt) {
      steps.push({
        label: "Rider Assigned",
        done: true,
        date: (
          segment.assignedAt || segment.delivery?.assignedAt
        )?.toISOString(),
      });
    }

    if (segment.pickedUpAt || segment.delivery?.pickedUpAt) {
      steps.push({
        label: "Picked Up",
        done: true,
        date: (
          segment.pickedUpAt || segment.delivery?.pickedUpAt
        )?.toISOString(),
      });
    }

    if (segment.status === "SHIPPED") {
      steps.push({ label: "In Transit", done: true });
    }

    if (segment.status === "DELIVERED") {
      steps.push({
        label: "Delivered",
        done: true,
        date: (
          segment.deliveredAt || segment.delivery?.deliveredAt
        )?.toISOString(),
      });
    }
  }

  if (order.fulfillmentType === "PICKUP") {
    if (["CONFIRMED", "DELIVERED"].includes(segment.status)) {
      steps.push({
        label: "Ready for Pickup",
        done: true,
      });
    }
    if (segment.status === "DELIVERED") {
      steps.push({
        label: "Picked Up",
        done: true,
        date: segment.updatedAt?.toISOString(),
      });
    }
  }

  if (segment.status === "CANCELLED") {
    steps.push({
      label: "Cancelled",
      done: true,
      date: segment.updatedAt?.toISOString(),
    });
  }

  return steps;
}

function formatRegion(region: string): string {
  return region
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatVehicleType(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
}
