import { OrderStatus, DeliveryStatus } from "@prisma/client";
import prisma from "../prisma";

interface GetOrdersParams {
  status?: OrderStatus;
  page: number;
  limit: number;
}

interface AssignInAppRiderData {
  riderId: string;
}

interface AssignExternalRiderData {
  externalRiderName: string;
  externalCompany?: string;
  externalPhone: string;
}

function computeOverallOrderStatus(statuses: OrderStatus[]): OrderStatus {
  if (statuses.length === 0) return "PENDING";
  if (statuses.every((s) => s === "DELIVERED")) return "DELIVERED";
  if (statuses.every((s) => s === "CANCELLED")) return "CANCELLED";
  if (
    statuses.some((s) => s === "CANCELLED") &&
    statuses.every((s) => s === "CANCELLED" || s === "DELIVERED")
  ) {
    return "DELIVERED";
  }
  if (statuses.some((s) => s === "SHIPPED" || s === "DELIVERED"))
    return "SHIPPED";
  if (statuses.some((s) => s === "CONFIRMED")) return "CONFIRMED";
  return "PENDING";
}

function getValidFarmerTransitions(
  currentStatus: OrderStatus,
  fulfillmentType: string,
  hasAcceptedInAppRider: boolean,
  hasAcceptedExternalRider: boolean,
  hasAcceptedRider: boolean
): OrderStatus[] {
 

  if (fulfillmentType !== "DELIVERY") {
    const PICKUP_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
      PENDING: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["DELIVERED", "CANCELLED"],
      SHIPPED: ["DELIVERED"],
      DELIVERED: [],
      CANCELLED: [],
    };
    return PICKUP_TRANSITIONS[currentStatus] || [];
  }

  switch (currentStatus) {
    case "PENDING":
      return ["CONFIRMED", "CANCELLED"];
    case "CONFIRMED":
      if (!hasAcceptedRider) {
        return ["CANCELLED"];
      }
      return ["SHIPPED", "CANCELLED"];
    case "SHIPPED":
      if (hasAcceptedInAppRider) {
        return [];
      }
      if (hasAcceptedExternalRider) {
        return ["DELIVERED"];
      }
      return ["DELIVERED"];
    case "DELIVERED":
    case "CANCELLED":
      return [];
    default:
      return [];
  }
}

function getStatusNotificationBody(
  status: OrderStatus,
  orderId: string,
  farmName: string
): string {
  const shortId = orderId.slice(-8).toUpperCase();

  switch (status) {
    case "CONFIRMED":
      return `Your order from ${farmName} (#${shortId}) has been confirmed and is being prepared.`;
    case "SHIPPED":
      return `Your order from ${farmName} (#${shortId}) has been shipped!`;
    case "DELIVERED":
      return `Your order from ${farmName} (#${shortId}) has been delivered. Enjoy!`;
    case "CANCELLED":
      return `Your order from ${farmName} (#${shortId}) has been cancelled.`;
    default:
      return `Your order from ${farmName} (#${shortId}) status has been updated to ${status}.`;
  }
}

function getStatusTitle(status: OrderStatus): string {
  switch (status) {
    case "CONFIRMED":
      return "Order Confirmed";
    case "SHIPPED":
      return "Order Shipped";
    case "DELIVERED":
      return "Order Delivered";
    case "CANCELLED":
      return "Order Cancelled";
    default:
      return "Order Updated";
  }
}

export class FarmerOrderService {
  static async getFarmerProfileByUserId(userId: string) {
    return prisma.farmerProfile.findUnique({
      where: { userId },
      select: { id: true, region: true, userId: true, farmName: true },
    });
  }

  static async getOrderStats(farmerProfileId: string) {
    const baseWhere = {
      farmerProfileId,
      order: {
        paymentStatus: "PAID" as const,
      },
    };

    const [total, pending, confirmed, shipped, delivered, cancelled] =
      await Promise.all([
        prisma.farmerOrderSegment.count({ where: baseWhere }),
        prisma.farmerOrderSegment.count({
          where: { ...baseWhere, status: "PENDING" },
        }),
        prisma.farmerOrderSegment.count({
          where: { ...baseWhere, status: "CONFIRMED" },
        }),
        prisma.farmerOrderSegment.count({
          where: { ...baseWhere, status: "SHIPPED" },
        }),
        prisma.farmerOrderSegment.count({
          where: { ...baseWhere, status: "DELIVERED" },
        }),
        prisma.farmerOrderSegment.count({
          where: { ...baseWhere, status: "CANCELLED" },
        }),
      ]);

    return { total, pending, confirmed, shipped, delivered, cancelled };
  }

  static async getFarmerOrders(
    farmerProfileId: string,
    params: GetOrdersParams
  ) {
    const { status, page, limit } = params;
    const skip = (page - 1) * limit;

    const where: any = {
      farmerProfileId,
      order: {
        paymentStatus: "PAID",
      },
    };

    if (status) {
      where.status = status;
    }

    const [segments, total] = await Promise.all([
      prisma.farmerOrderSegment.findMany({
        where,
        include: {
          order: {
            include: {
              buyer: {
                include: {
                  user: { select: { fullName: true, phone: true } },
                },
              },
              items: {
                where: {
                  product: { farmerProfileId },
                },
                include: {
                  product: {
                    select: { name: true, unit: true, images: true },
                  },
                },
              },
            },
          },
          delivery: {
            include: {
              rider: {
                include: {
                  user: { select: { fullName: true, phone: true } },
                },
              },
            },
          },
          rider: {
            include: {
              user: { select: { fullName: true, phone: true } },
            },
          },
          riderAssignments: {
            include: {
              rider: {
                select: {
                  id: true,
                  userId: true,
                  user: {
                    select: { fullName: true, phone: true },
                  },
                },
              },
            },
            orderBy: { createdAt: "desc" as const },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.farmerOrderSegment.count({ where }),
    ]);

    const enriched = segments.map((segment) => {
      const farmerItems = segment.order.items;
      const farmerTotal = farmerItems.reduce(
        (sum, item) => sum + item.priceAtPurchase * item.quantity,
        0
      );
      const farmerUnitCount = farmerItems.reduce(
        (sum, item) => sum + item.quantity,
        0
      );
      return {
        segmentId: segment.id,
        orderId: segment.orderId,
        status: segment.status,
        deliveryStatus: segment.deliveryStatus,
        totalAmount: segment.totalAmount,
        riderType: segment.riderType,
        externalRiderName: segment.externalRiderName,
        externalCompany: segment.externalCompany,
        externalPhone: segment.externalPhone,
        assignedAt: segment.assignedAt,
        pickedUpAt: segment.pickedUpAt,
        deliveredAt: segment.deliveredAt,
        order: {
          id: segment.order.id,
          fulfillmentType: segment.order.fulfillmentType,
          deliveryAddress: segment.order.deliveryAddress,
          deliveryCity: segment.order.deliveryCity,
          deliveryRegion: segment.order.deliveryRegion,
          deliveryPhone: segment.order.deliveryPhone,
          contactName: segment.order.contactName,
          contactPhone: segment.order.contactPhone,
          notes: segment.order.notes,
          pickupNote: segment.order.pickupNote,
          buyer: segment.order.buyer,
          createdAt: segment.order.createdAt,
        },
        items: farmerItems,
        delivery: segment.delivery,
        rider: segment.rider,
        riderAssignments: segment.riderAssignments,
        farmerTotal,
        farmerItemCount: farmerItems.length,
        farmerUnitCount,
        createdAt: segment.createdAt,
      };
    });

    return { orders: enriched, total, page, limit };
  }

  static async getFarmerOrder(orderId: string, farmerProfileId: string) {
    const segment = await prisma.farmerOrderSegment.findUnique({
      where: {
        orderId_farmerProfileId: {
          orderId,
          farmerProfileId,
        },
      },
      include: {
        order: {
          include: {
            buyer: {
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
            items: {
              where: {
                product: { farmerProfileId },
              },
              include: {
                product: {
                  select: {
                    id: true,
                    name: true,
                    unit: true,
                    images: true,
                    category: true,
                  },
                },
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
        riderAssignments: {
          include: {
            rider: {
              select: {
                id: true,
                userId: true,
                user: {
                  select: { fullName: true, phone: true },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" as const },
        },
        farmerProfile: {
          select: {
            farmName: true,
            location: true,
          },
        },
      },
    });

    if (!segment) {
      throw new Error("Order not found");
    }

    if (segment.order.paymentStatus !== "PAID") {
      throw new Error("Order not found");
    }

    const farmerItems = segment.order.items;
    const farmerTotal = farmerItems.reduce(
      (sum, item) => sum + item.priceAtPurchase * item.quantity,
      0
    );
    const farmerUnitCount = farmerItems.reduce(
      (sum, item) => sum + item.quantity,
      0
    );

    return {
      segmentId: segment.id,
      orderId: segment.orderId,
      status: segment.status,
      deliveryStatus: segment.deliveryStatus,
      totalAmount: segment.totalAmount,
      riderType: segment.riderType,
      externalRiderName: segment.externalRiderName,
      externalCompany: segment.externalCompany,
      externalPhone: segment.externalPhone,
      assignedAt: segment.assignedAt,
      pickedUpAt: segment.pickedUpAt,
      deliveredAt: segment.deliveredAt,
      order: {
        id: segment.order.id,
        fulfillmentType: segment.order.fulfillmentType,
        deliveryAddress: segment.order.deliveryAddress,
        deliveryCity: segment.order.deliveryCity,
        deliveryRegion: segment.order.deliveryRegion,
        deliveryPhone: segment.order.deliveryPhone,
        contactName: segment.order.contactName,
        contactPhone: segment.order.contactPhone,
        notes: segment.order.notes,
        pickupNote: segment.order.pickupNote,
        buyer: segment.order.buyer,
        createdAt: segment.order.createdAt,
      },
      items: farmerItems,
      delivery: segment.delivery,
      rider: segment.rider,
      riderAssignments: segment.riderAssignments,
      farmerProfile: segment.farmerProfile,
      farmerTotal,
      farmerItemCount: farmerItems.length,
      farmerUnitCount,
      createdAt: segment.createdAt,
    };
  }

  static async updateOrderStatus(
    orderId: string,
    farmerProfileId: string,
    newStatus: OrderStatus
  ) {
    const segment = await prisma.farmerOrderSegment.findUnique({
      where: {
        orderId_farmerProfileId: {
          orderId,
          farmerProfileId,
        },
      },
      include: {
        order: {
          include: {
            buyer: {
              include: {
                user: { select: { id: true, fullName: true } },
              },
            },
            farmerSegments: {
              select: { status: true },
            },
            items: {
              where: { product: { farmerProfileId } },
            },
          },
        },
        delivery: true,
        riderAssignments: {
          where: { status: "ACCEPTED" },
        },
        farmerProfile: {
          select: { farmName: true },
        },
      },
    });

    if (!segment) {
      throw new Error("Order not found");
    }

    if (segment.order.paymentStatus !== "PAID") {
      throw new Error("Order not found");
    }

    const hasAcceptedInAppRider =
      segment.riderType === "IN_APP" &&
      segment.riderId !== null &&
      segment.deliveryStatus === "ACCEPTED";

    const hasAcceptedExternalRider =
      segment.riderType === "EXTERNAL" &&
      segment.externalRiderName !== null &&
      ["ACCEPTED", "PENDING"].includes(segment.deliveryStatus || "");

    const hasAcceptedRider = hasAcceptedInAppRider || hasAcceptedExternalRider;

    const validTransitions = getValidFarmerTransitions(
      segment.status,
      segment.order.fulfillmentType,
      hasAcceptedInAppRider,
      hasAcceptedExternalRider,
      hasAcceptedRider
    );

    if (!validTransitions.includes(newStatus)) {
      if (
        newStatus === "SHIPPED" &&
        segment.order.fulfillmentType === "DELIVERY" &&
        !hasAcceptedRider
      ) {
        throw new Error(
          "Cannot ship a delivery order without an accepted rider. Please assign a rider first."
        );
      }

      if (
        newStatus === "DELIVERED" &&
        segment.order.fulfillmentType === "DELIVERY" &&
        hasAcceptedInAppRider
      ) {
        throw new Error(
          "For in-app riders, the rider will mark the order as delivered."
        );
      }

      throw new Error(
        `Cannot transition from ${segment.status} to ${newStatus}`
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedSegment = await tx.farmerOrderSegment.update({
        where: { id: segment.id },
        data: {
          status: newStatus,
          deliveryStatus:
            newStatus === "SHIPPED" && hasAcceptedInAppRider
              ? "PICKED_UP"
              : newStatus === "SHIPPED" && hasAcceptedExternalRider
                ? "IN_TRANSIT"
                : newStatus === "DELIVERED"
                  ? "DELIVERED"
                  : segment.deliveryStatus,
          pickedUpAt: newStatus === "SHIPPED" ? new Date() : segment.pickedUpAt,
          deliveredAt:
            newStatus === "DELIVERED" ? new Date() : segment.deliveredAt,
        },
      });

      if (segment.delivery) {
        if (newStatus === "SHIPPED" && hasAcceptedInAppRider) {
          await tx.delivery.update({
            where: { id: segment.delivery.id },
            data: {
              status: "PICKED_UP",
              pickedUpAt: new Date(),
            },
          });

          if (segment.riderId) {
            const riderProfile = await tx.riderProfile.findUnique({
              where: { id: segment.riderId },
              select: { userId: true },
            });

            if (riderProfile) {
              await tx.notification.create({
                data: {
                  userId: riderProfile.userId,
                  type: "ORDER",
                  title: "Order Picked Up",
                  body: `The farmer has handed over order #${orderId.slice(-8).toUpperCase()}. Please deliver to the buyer.`,
                  data: {
                    orderId,
                    segmentId: segment.id,
                    type: "DELIVERY_PICKUP",
                  },
                  actionHref: `/rider/deliveries/${segment.id}`,
                },
              });
            }
          }
        }

        if (newStatus === "SHIPPED" && hasAcceptedExternalRider) {
          await tx.delivery.update({
            where: { id: segment.delivery.id },
            data: {
              status: "IN_TRANSIT",
              pickedUpAt: new Date(),
            },
          });
        }

        if (newStatus === "DELIVERED") {
          await tx.delivery.update({
            where: { id: segment.delivery.id },
            data: {
              status: "DELIVERED",
              deliveredAt: new Date(),
            },
          });
        }
      }

      if (newStatus === "CANCELLED") {
        await tx.riderAssignment.updateMany({
          where: {
            segmentId: segment.id,
            status: "PENDING",
          },
          data: {
            status: "REJECTED",
            rejectionReason: "Order cancelled by farmer",
          },
        });

        if (segment.delivery && segment.delivery.status !== "DELIVERED") {
          await tx.delivery.update({
            where: { id: segment.delivery.id },
            data: { status: "CANCELLED" },
          });
        }

        for (const item of segment.order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { quantity: { increment: item.quantity } },
          });
        }
      }

      const allSegments = await tx.farmerOrderSegment.findMany({
        where: { orderId },
        select: { status: true },
      });

      const overallStatus = computeOverallOrderStatus(
        allSegments.map((s) => s.status)
      );

      await tx.order.update({
        where: { id: orderId },
        data: { overallStatus },
      });

      await tx.notification.create({
        data: {
          userId: segment.order.buyer.user.id,
          type: "ORDER",
          title: getStatusTitle(newStatus),
          body: getStatusNotificationBody(
            newStatus,
            orderId,
            segment.farmerProfile.farmName
          ),
          data: {
            orderId,
            segmentId: segment.id,
            status: newStatus,
            farmName: segment.farmerProfile.farmName,
          },
          actionHref: `/orders/${orderId}`,
        },
      });

      return updatedSegment;
    });

    return result;
  }

  static async getAvailableRiders(farmerProfileId: string, orderId: string) {
    const farmer = await prisma.farmerProfile.findUnique({
      where: { id: farmerProfileId },
      select: { region: true },
    });

    if (!farmer) {
      throw new Error("Farmer profile not found");
    }

    const segment = await prisma.farmerOrderSegment.findUnique({
      where: {
        orderId_farmerProfileId: {
          orderId,
          farmerProfileId,
        },
      },
      include: {
        order: {
          select: { fulfillmentType: true },
        },
        riderAssignments: {
          select: { riderId: true, status: true },
        },
      },
    });

    if (!segment) {
      throw new Error("Order not found");
    }

    if (segment.order.fulfillmentType !== "DELIVERY") {
      throw new Error("This is not a delivery order");
    }

    const excludeRiderIds = segment.riderAssignments
      .filter((a) => a.status === "PENDING" || a.status === "REJECTED")
      .map((a) => a.riderId);

    const riders = await prisma.riderProfile.findMany({
      where: {
        region: farmer.region,
        verificationStatus: "VERIFIED",
        isAvailable: true,
        availability: "ONLINE",
        id: { notIn: excludeRiderIds },
        user: { accountStatus: "ACTIVE" },
      },
      include: {
        user: {
          select: {
            fullName: true,
            phone: true,
            avatar: true,
          },
        },
      },
      orderBy: [{ rating: "desc" }, { totalDeliveries: "desc" }],
      take: 20,
    });

    return riders;
  }

  static async assignInAppRider(
    orderId: string,
    farmerProfileId: string,
    data: AssignInAppRiderData
  ) {
    const { riderId } = data;

    const segment = await prisma.farmerOrderSegment.findUnique({
      where: {
        orderId_farmerProfileId: {
          orderId,
          farmerProfileId,
        },
      },
      include: {
        order: {
          select: {
            fulfillmentType: true,
            deliveryAddress: true,
          },
        },
        delivery: true,
        riderAssignments: {
          where: { status: "PENDING" },
        },
        farmerProfile: {
          select: { location: true, farmName: true },
        },
      },
    });

    if (!segment) {
      throw new Error("Order not found");
    }

    if (segment.order.fulfillmentType !== "DELIVERY") {
      throw new Error("This is not a delivery order");
    }

    if (!["CONFIRMED", "SHIPPED"].includes(segment.status)) {
      throw new Error("Order is not eligible for rider assignment");
    }

    if (segment.riderAssignments.length > 0) {
      throw new Error(
        "There is already a pending rider assignment. Wait for the rider to respond."
      );
    }

    if (
      segment.riderId &&
      segment.deliveryStatus === "ACCEPTED" &&
      segment.riderType === "IN_APP"
    ) {
      throw new Error("A rider has already been accepted for this delivery.");
    }

    if (segment.riderType === "EXTERNAL" && segment.externalRiderName) {
      throw new Error("An external rider has already been assigned.");
    }

    const rider = await prisma.riderProfile.findFirst({
      where: {
        id: riderId,
        verificationStatus: "VERIFIED",
        isAvailable: true,
        user: { accountStatus: "ACTIVE" },
      },
      include: {
        user: { select: { id: true, fullName: true } },
      },
    });

    if (!rider) {
      throw new Error("Rider not found or not available");
    }

    const result = await prisma.$transaction(async (tx) => {
      const assignment = await tx.riderAssignment.create({
        data: {
          segmentId: segment.id,
          riderId,
          status: "PENDING",
        },
        include: {
          rider: {
            include: {
              user: { select: { fullName: true, phone: true } },
            },
          },
        },
      });

      await tx.farmerOrderSegment.update({
        where: { id: segment.id },
        data: {
          riderId,
          riderType: "IN_APP",
          deliveryStatus: "PENDING",
          assignedAt: new Date(),
          externalRiderName: null,
          externalCompany: null,
          externalPhone: null,
        },
      });

      let delivery;
      if (segment.delivery) {
        delivery = await tx.delivery.update({
          where: { id: segment.delivery.id },
          data: {
            riderId,
            riderType: "IN_APP",
            status: "PENDING",
            assignedAt: new Date(),
            externalRiderName: null,
            externalCompany: null,
            externalPhone: null,
          },
        });
      } else {
        delivery = await tx.delivery.create({
          data: {
            segmentId: segment.id,
            riderId,
            riderType: "IN_APP",
            status: "PENDING",
            assignedAt: new Date(),
          },
        });
      }

      const pickupLocation = segment.farmerProfile.location || "Farm location";
      const farmName = segment.farmerProfile.farmName || "Farm";

      await tx.notification.create({
        data: {
          userId: rider.user.id,
          type: "DELIVERY",
          title: "New Delivery Request",
          body: `New delivery request from ${farmName}! Order #${orderId.slice(-8).toUpperCase()}. Tap to view details.`,
          data: {
            orderId,
            segmentId: segment.id,
            deliveryId: delivery.id,
            assignmentId: assignment.id,
            pickupLocation,
            deliveryAddress:
              segment.order.deliveryAddress || "Delivery address",
            status: "PENDING",
            type: "RIDER_ASSIGNMENT",
            action: "new_delivery",
          },
        },
      });

      return {
        assignment,
        message: "Rider has been notified. Waiting for their response.",
      };
    });

    return result;
  }

  static async assignExternalRider(
    orderId: string,
    farmerProfileId: string,
    data: AssignExternalRiderData
  ) {
    const { externalRiderName, externalCompany, externalPhone } = data;

    const segment = await prisma.farmerOrderSegment.findUnique({
      where: {
        orderId_farmerProfileId: {
          orderId,
          farmerProfileId,
        },
      },
      include: {
        order: {
          include: {
            buyer: {
              include: {
                user: { select: { id: true, fullName: true } },
              },
            },
          },
        },
        delivery: true,
        farmerProfile: {
          select: { farmName: true },
        },
      },
    });

    if (!segment) {
      throw new Error("Order not found");
    }

    if (segment.order.fulfillmentType !== "DELIVERY") {
      throw new Error("This is not a delivery order");
    }

    if (!["CONFIRMED", "SHIPPED"].includes(segment.status)) {
      throw new Error("Order is not eligible for rider assignment");
    }

    if (
      segment.riderId &&
      segment.deliveryStatus === "ACCEPTED" &&
      segment.riderType === "IN_APP"
    ) {
      throw new Error("An in-app rider has already been accepted.");
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.farmerOrderSegment.update({
        where: { id: segment.id },
        data: {
          riderType: "EXTERNAL",
          externalRiderName,
          externalCompany: externalCompany || null,
          externalPhone,
          deliveryStatus: "ACCEPTED",
          riderId: null,
          assignedAt: new Date(),
        },
      });

      let delivery;
      if (segment.delivery) {
        delivery = await tx.delivery.update({
          where: { id: segment.delivery.id },
          data: {
            riderType: "EXTERNAL",
            externalRiderName,
            externalCompany: externalCompany || null,
            externalPhone,
            status: "ACCEPTED",
            riderId: null,
            assignedAt: new Date(),
          },
        });
      } else {
        delivery = await tx.delivery.create({
          data: {
            segmentId: segment.id,
            riderType: "EXTERNAL",
            externalRiderName,
            externalCompany: externalCompany || null,
            externalPhone,
            status: "ACCEPTED",
            assignedAt: new Date(),
          },
        });
      }

      await tx.riderAssignment.updateMany({
        where: {
          segmentId: segment.id,
          status: "PENDING",
        },
        data: {
          status: "REJECTED",
          rejectionReason: "External rider assigned instead",
        },
      });

      await tx.notification.create({
        data: {
          userId: segment.order.buyer.user.id,
          type: "ORDER",
          title: "Delivery Rider Assigned",
          body: `A delivery rider (${externalRiderName}) has been assigned to your order from ${segment.farmerProfile.farmName}.`,
          data: {
            orderId,
            segmentId: segment.id,
            type: "EXTERNAL_RIDER_ASSIGNED",
          },
          actionHref: `/orders/${orderId}`,
        },
      });

      return {
        delivery,
        message:
          "External rider assigned successfully. Buyer has been notified.",
      };
    });

    return result;
  }
}