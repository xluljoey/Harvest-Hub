import { DeliveryStatus, OrderStatus } from "@prisma/client";
import prisma from "../prisma";

interface SegmentWithRelations {
  id: string;
  orderId: string;
  status: OrderStatus;
  deliveryStatus: DeliveryStatus | null;
  order: {
    id: string;
    overallStatus: OrderStatus | null;
    fulfillmentType: string;
    buyer: {
      user: {
        id: string;
        fullName?: string;
      };
    };
  };
  farmerProfile: {
    user: {
      id: string;
      fullName?: string;
    };
    userId: string;
  };
  delivery: {
    id: string;
    riderId: string | null;
    riderType: string;
    status: DeliveryStatus;
  } | null;
}

interface AssignmentWithSegment {
  id: string;
  segmentId: string;
  riderId: string;
  status: string;
  segment: SegmentWithRelations;
}

const RIDER_DELIVERY_TRANSITIONS: Record<DeliveryStatus, DeliveryStatus[]> = {
  PENDING: [],
  ACCEPTED: ["PICKING_UP"],
  PICKING_UP: ["PICKED_UP"],
  PICKED_UP: ["IN_TRANSIT"],
  IN_TRANSIT: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

function getDeliveryNotification(
  status: DeliveryStatus,
  orderId: string,
  farmName?: string,
): { title: string; body: string } | null {
  const shortId = orderId.slice(-8).toUpperCase();
  const from = farmName ? ` from ${farmName}` : "";

  switch (status) {
    case "PICKING_UP":
      return {
        title: "Rider On The Way",
        body: `The delivery rider is heading to pick up your order${from} #${shortId}.`,
      };
    case "PICKED_UP":
      return {
        title: "Order Picked Up",
        body: `Your order${from} #${shortId} has been picked up by the rider.`,
      };
    case "IN_TRANSIT":
      return {
        title: "Order In Transit",
        body: `Your order${from} #${shortId} is on its way to you!`,
      };
    case "DELIVERED":
      return {
        title: "Order Delivered! 🎉",
        body: `Your order${from} #${shortId} has been delivered. Enjoy!`,
      };
    default:
      return null;
  }
}

function computeOverallOrderStatus(statuses: OrderStatus[]): OrderStatus {
  if (statuses.length === 0) return OrderStatus.PENDING;
  if (statuses.every((s) => s === OrderStatus.DELIVERED))
    return OrderStatus.DELIVERED;
  if (statuses.every((s) => s === OrderStatus.CANCELLED))
    return OrderStatus.CANCELLED;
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

const segmentIncludeForAssignment = {
  order: {
    include: {
      buyer: {
        include: {
          user: {
            select: { id: true, fullName: true },
          },
        },
      },
    },
  },
  farmerProfile: {
    include: {
      user: {
        select: { id: true, fullName: true },
      },
    },
  },
  delivery: true,
} as const;

export class RiderOrderService {
  static async getRiderProfileByUserId(userId: string) {
    return prisma.riderProfile.findUnique({
      where: { userId },
      select: { id: true, region: true, userId: true },
    });
  }

  static async getDeliveries(
    riderId: string,
    params: {
      status?: string;
      page: number;
      limit: number;
    },
  ) {
    const { page, limit } = params;
    const skip = (page - 1) * limit;

    const where = {
      OR: [
        {
          riderAssignments: {
            some: {
              riderId,
              status: "PENDING" as const,
            },
          },
        },
        {
          riderId,
        },
        {
          delivery: {
            riderId,
          },
        },
      ],
      order: {
        paymentStatus: "PAID" as const,
      },
    };

    const [segments, total] = await Promise.all([
      prisma.farmerOrderSegment.findMany({
        where,
        include: {
          order: {
            include: {
              buyer: {
                include: {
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

              items: {
                include: {
                  product: {
                    select: {
                      id: true,
                      name: true,
                      unit: true,
                      images: true,
                      price: true,
                      farmerProfileId: true,
                      farmerProfile: {
                        select: {
                          id: true,
                          farmName: true,
                          location: true,
                          region: true,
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
            },
          },
          farmerProfile: {
            select: {
              id: true,
              farmName: true,
              location: true,
              region: true,
              user: {
                select: {
                  fullName: true,
                  phone: true,
                },
              },
            },
          },
          delivery: true,
          riderAssignments: {
            where: { riderId },
            orderBy: { createdAt: "desc" as const },
            take: 1,
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.farmerOrderSegment.count({ where }),
    ]);

    const formattedOrders = segments.map((segment) => ({
      id: segment.order.id,
      segmentId: segment.id,
      status: segment.status,
      paymentStatus: segment.order.paymentStatus,
      totalAmount: segment.totalAmount,
      fulfillmentType: segment.order.fulfillmentType,
      contactName: segment.order.contactName,
      contactPhone: segment.order.contactPhone,
      deliveryAddress: segment.order.deliveryAddress,
      deliveryCity: segment.order.deliveryCity,
      deliveryRegion: segment.order.deliveryRegion,
      deliveryPhone: segment.order.deliveryPhone,
      notes: segment.order.notes,
      createdAt: segment.createdAt.toISOString(),
      updatedAt: segment.updatedAt.toISOString(),

      items: segment.order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        priceAtPurchase: item.priceAtPurchase,
        product: {
          id: item.product.id,
          name: item.product.name,
          images: item.product.images,
          unit: item.product.unit,
          price: item.product.price,
          farmerProfileId: item.product.farmerProfileId,
          farmerProfile: item.product.farmerProfile,
        },
      })),

      buyer: {
        id: segment.order.buyer.id,
        user: {
          id: segment.order.buyer.user.id,
          fullName: segment.order.buyer.user.fullName,
          phone: segment.order.buyer.user.phone,
          avatar: segment.order.buyer.user.avatar,
        },
      },

      delivery: segment.delivery
        ? {
            id: segment.delivery.id,
            status: segment.delivery.status,
            riderId: segment.delivery.riderId,
            riderType: segment.delivery.riderType,
            assignedAt: segment.delivery.assignedAt?.toISOString(),
            pickedUpAt: segment.delivery.pickedUpAt?.toISOString(),
            deliveredAt: segment.delivery.deliveredAt?.toISOString(),
          }
        : null,

      totalItems: segment.order.items.length,
      pickupLocation: segment.farmerProfile.location,
      pickupPhone: segment.farmerProfile.user.phone,
      farmName: segment.farmerProfile.farmName,

      assignmentStatus: segment.riderAssignments[0]?.status || null,
    }));

    return { segments: formattedOrders, total, page, limit };
  }

  static async getDelivery(segmentId: string, riderId: string) {
    const segment = await prisma.farmerOrderSegment.findFirst({
      where: {
        id: segmentId,
        OR: [
          {
            riderAssignments: {
              some: { riderId },
            },
          },
          {
            riderId,
          },
        ],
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
              include: {
                product: {
                  select: {
                    name: true,
                    unit: true,
                    images: true,
                  },
                },
              },
            },
          },
        },
        farmerProfile: {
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
        riderAssignments: {
          where: { riderId },
          orderBy: { createdAt: "desc" as const },
        },
      },
    });

    if (!segment) {
      throw new Error("Delivery not found");
    }

    return segment;
  }

  static async handleRiderResponse(
    assignmentId: string,
    riderId: string,
    accept: boolean,
    rejectionReason?: string,
  ) {
    const assignment = await prisma.riderAssignment.findFirst({
      where: {
        id: assignmentId,
        riderId,
        status: "PENDING",
      },
      include: {
        segment: {
          include: segmentIncludeForAssignment,
        },
      },
    });

    if (!assignment) {
      throw new Error("Assignment not found or already responded to");
    }

    const typedAssignment: AssignmentWithSegment = {
      id: assignment.id,
      segmentId: assignment.segmentId,
      riderId: assignment.riderId,
      status: assignment.status,
      segment: assignment.segment as unknown as SegmentWithRelations,
    };

    if (accept) {
      return RiderOrderService._acceptAssignment(typedAssignment, riderId);
    } else {
      return RiderOrderService._rejectAssignment(
        typedAssignment,
        riderId,
        rejectionReason,
      );
    }
  }

  static async acceptAssignment(segmentId: string, riderId: string) {
    const assignment = await prisma.riderAssignment.findFirst({
      where: {
        segmentId,
        riderId,
        status: "PENDING",
      },
      include: {
        segment: {
          include: segmentIncludeForAssignment,
        },
      },
    });

    if (!assignment) {
      throw new Error("No pending assignment found for this delivery");
    }

    const typedAssignment: AssignmentWithSegment = {
      id: assignment.id,
      segmentId: assignment.segmentId,
      riderId: assignment.riderId,
      status: assignment.status,
      segment: assignment.segment as unknown as SegmentWithRelations,
    };

    return RiderOrderService._acceptAssignment(typedAssignment, riderId);
  }

  static async rejectAssignment(
    segmentId: string,
    riderId: string,
    reason?: string,
  ) {
    const assignment = await prisma.riderAssignment.findFirst({
      where: {
        segmentId,
        riderId,
        status: "PENDING",
      },
      include: {
        segment: {
          include: segmentIncludeForAssignment,
        },
      },
    });

    if (!assignment) {
      throw new Error("No pending assignment found for this delivery");
    }

    const typedAssignment: AssignmentWithSegment = {
      id: assignment.id,
      segmentId: assignment.segmentId,
      riderId: assignment.riderId,
      status: assignment.status,
      segment: assignment.segment as unknown as SegmentWithRelations,
    };

    return RiderOrderService._rejectAssignment(
      typedAssignment,
      riderId,
      reason,
    );
  }

  private static async _acceptAssignment(
    assignment: AssignmentWithSegment,
    riderId: string,
  ) {
    const segment = assignment.segment;
    const orderId = segment.order.id;
    const shortId = orderId.slice(-8).toUpperCase();

    const result = await prisma.$transaction(async (tx) => {
      const updatedAssignment = await tx.riderAssignment.update({
        where: { id: assignment.id },
        data: { status: "ACCEPTED" },
      });

      await tx.farmerOrderSegment.update({
        where: { id: segment.id },
        data: {
          riderId,
          deliveryStatus: "ACCEPTED",
          assignedAt: new Date(),
        },
      });

      if (segment.delivery) {
        await tx.delivery.update({
          where: { id: segment.delivery.id },
          data: {
            riderId,
            status: "ACCEPTED",
            assignedAt: new Date(),
          },
        });
      }

      await tx.riderAssignment.updateMany({
        where: {
          segmentId: segment.id,
          status: "PENDING",
          id: { not: assignment.id },
        },
        data: {
          status: "REJECTED",
          rejectionReason: "Another rider accepted the delivery",
        },
      });

      await tx.riderProfile.update({
        where: { id: riderId },
        data: { availability: "BUSY" },
      });

      const farmerUserId = segment.farmerProfile.user.id;

      await tx.notification.create({
        data: {
          userId: farmerUserId,
          type: "ORDER",
          title: "Rider Accepted! 🎉",
          body: `A rider has accepted the delivery for order #${shortId}. Prepare the order for pickup.`,
          data: {
            orderId,
            segmentId: segment.id,
            type: "RIDER_ACCEPTED",
          },
          actionHref: `/farmer/orders/${orderId}`,
        },
      });

      const buyerUserId: string = segment.order.buyer.user.id;
      await tx.notification.create({
        data: {
          userId: buyerUserId,
          type: "ORDER",
          title: "Rider Assigned",
          body: `A delivery rider has been assigned to your order #${shortId}.`,
          data: {
            orderId,
            segmentId: segment.id,
            type: "RIDER_ACCEPTED",
          },
          actionHref: `/orders/${orderId}`,
        },
      });

      return updatedAssignment;
    });

    return {
      assignment: result,
      message: "Delivery accepted! Head to the farmer for pickup.",
    };
  }

  private static async _rejectAssignment(
    assignment: AssignmentWithSegment,
    riderId: string,
    rejectionReason?: string,
  ) {
    const segment = assignment.segment;
    const orderId = segment.order.id;
    const shortId = orderId.slice(-8).toUpperCase();

    const result = await prisma.$transaction(async (tx) => {
      const updatedAssignment = await tx.riderAssignment.update({
        where: { id: assignment.id },
        data: {
          status: "REJECTED",
          rejectionReason: rejectionReason || null,
        },
      });

      await tx.farmerOrderSegment.update({
        where: { id: segment.id },
        data: {
          riderId: null,
          deliveryStatus: "PENDING",
          assignedAt: null,
        },
      });

      if (segment.delivery) {
        await tx.delivery.update({
          where: { id: segment.delivery.id },
          data: {
            riderId: null,
            status: "PENDING",
            assignedAt: null,
          },
        });
      }

      const farmerUserId = segment.farmerProfile.user.id;

      await tx.notification.create({
        data: {
          userId: farmerUserId,
          type: "ORDER",
          title: "Rider Declined",
          body: `The rider declined the delivery for order #${shortId}.${
            rejectionReason ? ` Reason: ${rejectionReason}` : ""
          } Please assign another rider.`,
          data: {
            orderId,
            segmentId: segment.id,
            type: "RIDER_REJECTED",
          },
          actionHref: `/farmer/orders/${orderId}`,
        },
      });

      return updatedAssignment;
    });

    return {
      assignment: result,
      message: "Assignment declined.",
    };
  }

  static async updateDeliveryStatus(
    orderOrSegmentId: string,
    riderId: string,
    newStatus: DeliveryStatus,
  ) {
    let segment = await prisma.farmerOrderSegment.findFirst({
      where: {
        id: orderOrSegmentId,
        riderId,
        riderType: "IN_APP",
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
          },
        },
        farmerProfile: {
          select: {
            userId: true,
            farmName: true,
          },
        },
        delivery: true,
      },
    });
    if (!segment) {
      segment = await prisma.farmerOrderSegment.findFirst({
        where: {
          orderId: orderOrSegmentId,
          riderId,
          riderType: "IN_APP",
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
            },
          },
          farmerProfile: {
            select: {
              userId: true,
              farmName: true,
            },
          },
          delivery: true,
        },
      });
    }

    if (!segment || !segment.delivery) {
      throw new Error("Delivery not found");
    }

    const validTransitions =
      RIDER_DELIVERY_TRANSITIONS[segment.deliveryStatus || "PENDING"] || [];

    if (!validTransitions.includes(newStatus)) {
      throw new Error(
        `Cannot transition delivery from ${segment.deliveryStatus} to ${newStatus}`,
      );
    }

    const segmentId = segment.id;
    const shortId = segment.orderId.slice(-8).toUpperCase();
    const deliveryId = segment.delivery.id;
    const buyerUserId: string = segment.order.buyer.user.id;

    const result = await prisma.$transaction(async (tx) => {
      const updateData: any = { deliveryStatus: newStatus };

      if (newStatus === DeliveryStatus.PICKED_UP)
        updateData.pickedUpAt = new Date();
      if (newStatus === DeliveryStatus.DELIVERED) {
        updateData.deliveredAt = new Date();
        updateData.status = OrderStatus.DELIVERED;
      }

      await tx.farmerOrderSegment.update({
        where: { id: segmentId },
        data: updateData,
      });

      const deliveryUpdateData: {
        status: DeliveryStatus;
        pickedUpAt?: Date;
        deliveredAt?: Date;
      } = { status: newStatus };

      if (newStatus === DeliveryStatus.PICKED_UP)
        deliveryUpdateData.pickedUpAt = new Date();
      if (newStatus === DeliveryStatus.DELIVERED)
        deliveryUpdateData.deliveredAt = new Date();

      const delivery = await tx.delivery.update({
        where: { id: deliveryId },
        data: deliveryUpdateData,
      });

      if (newStatus === DeliveryStatus.DELIVERED) {
        const allSegments = await tx.farmerOrderSegment.findMany({
          where: { orderId: segment.orderId },
          select: { status: true },
        });

        const overallStatus = computeOverallOrderStatus(
          allSegments.map((s) => s.status as OrderStatus),
        );

        await tx.order.update({
          where: { id: segment.orderId },
          data: { overallStatus: overallStatus },
        });

        await tx.riderProfile.update({
          where: { id: riderId },
          data: {
            totalDeliveries: { increment: 1 },
            availability: "ONLINE",
          },
        });

        await tx.farmerProfile.update({
          where: { id: segment.farmerProfileId },
          data: { totalSales: { increment: 1 } },
        });

        const farmerUserId = segment.farmerProfile.userId;

        await tx.notification.create({
          data: {
            userId: farmerUserId,
            type: "ORDER",
            title: "Order Delivered!",
            body: `Order #${shortId} has been delivered to the buyer successfully.`,
            data: {
              orderId: segment.orderId,
              segmentId,
              type: "ORDER_DELIVERED",
            },
            actionHref: `/farmer/orders/${segment.orderId}`,
          },
        });
      }

      const notification = getDeliveryNotification(
        newStatus,
        segment.orderId,
        segment.farmerProfile.farmName,
      );

      if (notification) {
        await tx.notification.create({
          data: {
            userId: buyerUserId,
            type: "ORDER",
            title: notification.title,
            body: notification.body,
            data: {
              orderId: segment.orderId,
              segmentId,
              deliveryStatus: newStatus,
            },
            actionHref: `/orders/${segment.orderId}`,
          },
        });
      }

      return delivery;
    });

    return result;
  }
}
