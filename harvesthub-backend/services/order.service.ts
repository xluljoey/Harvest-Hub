import prisma from "../prisma";
import { generateOrderId } from "../utils/order-id";
import { MoMoService } from "./momo.service";
import { NotificationService } from "./notification.service";
import { CheckoutInput } from "../validators/checkout.validator";
import {
  FulfillmentType,
  GhanaRegion,
  OrderStatus,
  DeliveryStatus,
} from "@prisma/client";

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


export class OrderService {
  static async getBuyerProfileByUserId(userId: string) {
    return prisma.buyerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
  }

  static async createOrder(
  userId: string,
  buyerProfileId: string,
  input: CheckoutInput
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, phone: true, fullName: true },
  });

  if (!user) throw new Error("User not found");

  const cart = await prisma.cart.findUnique({
    where: { buyerId: buyerProfileId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              price: true,
              quantity: true,
              isAvailable: true,
              approvalStatus: true,
              farmerProfileId: true,
            },
          },
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) throw new Error("Cart is empty");

  const unavailableItems: string[] = [];
  const insufficientStock: {
    name: string;
    available: number;
    requested: number;
  }[] = [];

  for (const item of cart.items) {
    if (
      !item.product.isAvailable ||
      item.product.approvalStatus !== "APPROVED"
    ) {
      unavailableItems.push(item.product.name);
      continue;
    }
    if (item.product.quantity < item.quantity) {
      insufficientStock.push({
        name: item.product.name,
        available: item.product.quantity,
        requested: item.quantity,
      });
    }
  }

  if (unavailableItems.length > 0) {
    throw new Error(
      `The following items are no longer available: ${unavailableItems.join(", ")}`
    );
  }

  if (insufficientStock.length > 0) {
    const details = insufficientStock
      .map(
        (i) =>
          `${i.name} (only ${i.available} available, you requested ${i.requested})`
      )
      .join("; ");
    throw new Error(`Insufficient stock: ${details}`);
  }

  const totalAmount = cart.items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const orderId = await generateOrderId();

  if (totalAmount <= 0) {
    throw new Error("Order total must be greater than zero");
  }

  const farmerGroups = new Map<
    string,
    { items: typeof cart.items; total: number }
  >();

  for (const item of cart.items) {
    const farmerId = item.product.farmerProfileId;
    if (!farmerGroups.has(farmerId)) {
      farmerGroups.set(farmerId, { items: [], total: 0 });
    }
    const group = farmerGroups.get(farmerId)!;
    group.items.push(item);
    group.total += item.product.price * item.quantity;
  }

  const farmerIds = Array.from(farmerGroups.keys());
  const farmers = await prisma.farmerProfile.findMany({
    where: { id: { in: farmerIds } },
    select: {
      id: true,
      momoNumber: true,
      momoProvider: true,
      farmName: true,
    },
  });

  const farmersWithoutMomo = farmers.filter(
    (f) => !f.momoNumber || !f.momoProvider
  );

  if (farmersWithoutMomo.length > 0) {
    throw new Error(
      `Some farmers haven't set up their MoMo account yet. Please try again later.`
    );
  }

  const order = await prisma.$transaction(async (tx) => {
    const newOrder = await tx.order.create({
      data: {
        id: orderId,
        buyerId: buyerProfileId,
        totalAmount,
        overallStatus: "PENDING",
        fulfillmentType: input.fulfillmentType as FulfillmentType,
        contactName: input.contactName,
        contactPhone: input.contactPhone,
        notes: input.notes,
        deliveryAddress: input.deliveryAddress,
        deliveryCity: input.deliveryCity,
        deliveryRegion: input.deliveryRegion as GhanaRegion | undefined,
        deliveryPhone: input.deliveryPhone || input.contactPhone,
        pickupNote: input.pickupNote,
        paymentStatus: "UNPAID",
      },
    });

    await tx.orderItem.createMany({
      data: cart.items.map((item) => ({
        orderId: newOrder.id,
        productId: item.product.id,
        quantity: item.quantity,
        priceAtPurchase: item.product.price,
      })),
    });

    for (const [farmerId, group] of farmerGroups) {
      const segment = await tx.farmerOrderSegment.create({
        data: {
          orderId: newOrder.id,
          farmerProfileId: farmerId,
          status: "PENDING",
          totalAmount: group.total,
          deliveryStatus:
            input.fulfillmentType === "DELIVERY" ? "PENDING" : null,
        },
      });

      await tx.farmerPayment.create({
        data: {
          orderId: newOrder.id,
          farmerProfileId: farmerId,
          amount: group.total,
          paymentReference: `${orderId}-${farmerId}-${Date.now()}`,
          paymentStatus: "UNPAID",
        },
      });

      if (input.fulfillmentType === "DELIVERY") {
        await tx.delivery.create({
          data: {
            segmentId: segment.id,
            status: "PENDING",
          },
        });
      }
    }

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

    return newOrder;
  });

  const momoService = new MoMoService();
  const paymentReference = `${orderId}-BUYER-${Date.now()}`;
  const buyerMomoNumber = input.momoNumber || user.phone;

  try {
    const { referenceId } = await momoService.requestToPay(
      totalAmount,
      buyerMomoNumber,
      paymentReference,
      `Payment for order ${orderId}`,
      `HarvestHub - ${cart.items.length} items`
    );

    await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "PENDING",
      },
    });

    return {
      order: {
        id: order.id,
        totalAmount,
        overallStatus: order.overallStatus,
        fulfillmentType: order.fulfillmentType,
      },
      payment: {
        reference: referenceId,
        status: "PENDING",
        message: "Please check your phone to approve the payment",
      },
    };
  } catch (paymentError: any) {
    console.error("Error message:", paymentError?.message);

    await prisma.$transaction(async (tx) => {
      await tx.cartItem.createMany({
        data: cart.items.map((item) => ({
          cartId: cart.id,
          productId: item.productId,
          quantity: item.quantity,
        })),
      });

      const segments = await tx.farmerOrderSegment.findMany({
        where: { orderId: order.id },
        select: { id: true },
      });

      for (const segment of segments) {
        await tx.delivery.deleteMany({ where: { segmentId: segment.id } });
        await tx.riderAssignment.deleteMany({
          where: { segmentId: segment.id },
        });
      }

      await tx.farmerOrderSegment.deleteMany({ where: { orderId: order.id } });
      await tx.farmerPayment.deleteMany({ where: { orderId: order.id } });
      await tx.orderItem.deleteMany({ where: { orderId: order.id } });
      await tx.order.delete({ where: { id: order.id } });
    });

    throw new Error(`Payment initialization failed: ${paymentError.message}`);
  }
}

  static async verifyPayment(
    reference: string,
    orderId: string
  ): Promise<{
    success: boolean;
    order: {
      id: string;
      overallStatus: string | null;
      paymentStatus: string;
      totalAmount: number;
    };
    payment: {
      status: "PENDING" | "PAID" | "FAILED";
      reference: string;
    };
  }> {
    const momoService = new MoMoService();

    try {
      const paymentStatus = await momoService.getTransactionStatus(reference);

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  farmerProfile: {
                    select: {
                      id: true,
                      userId: true,
                      farmName: true,
                      momoNumber: true,
                      momoProvider: true,
                    },
                  },
                },
              },
            },
          },
          buyer: {
            include: {
              user: {
                select: { id: true, fullName: true },
              },
            },
          },
          farmerPayments: true,
          farmerSegments: true,
        },
      });

      if (!order) {
        throw new Error("Order not found");
      }

      if (order.paymentStatus === "PAID") {
        return {
          success: true,
          order: {
            id: order.id,
            overallStatus: order.overallStatus,
            paymentStatus: "PAID",
            totalAmount: order.totalAmount,
          },
          payment: {
            status: "PAID",
            reference,
          },
        };
      }

      if (paymentStatus.status === "SUCCESSFUL") {
        await prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: "PAID",
              overallStatus: "CONFIRMED",
              paidAt: new Date(),
            },
          });

          await tx.farmerOrderSegment.updateMany({
            where: { orderId },
            data: { status: "CONFIRMED" },
          });

          for (const item of order.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: {
                quantity: {
                  decrement: item.quantity,
                },
              },
            });
          }

          const farmerSalesMap = new Map<string, number>();
          for (const item of order.items) {
            const farmerId = item.product.farmerProfile.id;
            const current = farmerSalesMap.get(farmerId) || 0;
            farmerSalesMap.set(farmerId, current + item.quantity);
          }

          for (const [farmerId, salesCount] of farmerSalesMap) {
            await tx.farmerProfile.update({
              where: { id: farmerId },
              data: { totalSales: { increment: salesCount } },
            });
          }
        });

        try {
          await OrderService.disburseFarmerPayments(orderId);
        } catch (disbursementError) {
          console.error(
            `Farmer disbursement failed for order ${orderId}:`,
            disbursementError
          );
        }

        try {
          await NotificationService.notifyBuyerPaymentSuccess(
            order.buyer.user.id,
            orderId,
            order.totalAmount,
            order.fulfillmentType
          );

          const notifiedFarmers = new Set<string>();
          for (const item of order.items) {
            const farmerUserId = item.product.farmerProfile.userId;
            if (!notifiedFarmers.has(farmerUserId)) {
              notifiedFarmers.add(farmerUserId);

              const farmerItems = order.items.filter(
                (i) => i.product.farmerProfile.userId === farmerUserId
              );
              const farmerTotal = farmerItems.reduce(
                (sum, i) => sum + i.priceAtPurchase * i.quantity,
                0
              );

              await NotificationService.notifyFarmerNewOrder(
                farmerUserId,
                orderId,
                order.buyer.user.fullName,
                farmerItems.reduce((sum, i) => sum + i.quantity, 0),
                farmerTotal
              );
            }
          }
        } catch (notifError) {
          console.error("Notification error (non-critical):", notifError);
        }

        return {
          success: true,
          order: {
            id: order.id,
            overallStatus: "CONFIRMED",
            paymentStatus: "PAID",
            totalAmount: order.totalAmount,
          },
          payment: {
            status: "PAID",
            reference,
          },
        };
      } else if (paymentStatus.status === "FAILED") {
        await prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: "FAILED",
              overallStatus: "CANCELLED",
            },
          });

          await tx.farmerOrderSegment.updateMany({
            where: { orderId },
            data: { status: "CANCELLED" },
          });
        });

        await NotificationService.notifyBuyerPaymentFailed(
          order.buyer.user.id,
          orderId,
          order.totalAmount
        );

        return {
          success: false,
          order: {
            id: order.id,
            overallStatus: "CANCELLED",
            paymentStatus: "FAILED",
            totalAmount: order.totalAmount,
          },
          payment: {
            status: "FAILED",
            reference,
          },
        };
      } else {
        return {
          success: true,
          order: {
            id: order.id,
            overallStatus: order.overallStatus,
            paymentStatus: order.paymentStatus,
            totalAmount: order.totalAmount,
          },
          payment: {
            status: "PENDING",
            reference,
          },
        };
      }
    } catch (error: any) {
      console.error("Payment verification error:", error);
      throw new Error(`Payment verification failed: ${error.message}`);
    }
  }

  public static async disburseFarmerPayments(orderId: string) {
    const momoService = new MoMoService();

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        farmerPayments: {
          include: {
            farmerProfile: {
              select: {
                id: true,
                farmName: true,
                momoNumber: true,
                momoProvider: true,
                userId: true,
              },
            },
          },
        },
      },
    });

    if (!order) throw new Error("Order not found");

    for (const payment of order.farmerPayments) {
      if (payment.paymentStatus === "PAID") {
        continue;
      }

      if (!payment.farmerProfile.momoNumber) {
        console.error(
          `Farmer ${payment.farmerProfile.farmName} has no MoMo number`
        );
        continue;
      }

      try {
        const { referenceId } = await momoService.transferToFarmer(
          payment.amount,
          payment.farmerProfile.momoNumber,
          payment.paymentReference,
          `Payment for order ${orderId}`,
          `HarvestHub - Order payment`
        );

        await prisma.farmerPayment.update({
          where: { id: payment.id },
          data: {
            transactionId: referenceId,
            momoProvider: payment.farmerProfile.momoProvider,
            momoNumber: payment.farmerProfile.momoNumber,
            paymentStatus: "PENDING",
          },
        });
      } catch (error: any) {
        console.error(
          `Failed to disburse to farmer ${payment.farmerProfile.farmName}:`,
          error.message
        );

        await prisma.farmerPayment.update({
          where: { id: payment.id },
          data: {
            paymentStatus: "FAILED",
          },
        });
      }
    }
  }

  public static async verifyFarmerPayment(farmerPaymentId: string) {
    const momoService = new MoMoService();

    const payment = await prisma.farmerPayment.findUnique({
      where: { id: farmerPaymentId },
      include: {
        farmerProfile: {
          select: { userId: true, farmName: true },
        },
      },
    });

    if (!payment) throw new Error("Payment not found");
    if (payment.paymentStatus === "PAID") {
      return payment;
    }
    if (!payment.transactionId) {
      throw new Error("No transaction ID - disbursement not initiated");
    }

    const status = await momoService.getDisbursementStatus(
      payment.transactionId
    );

    if (status.status === "SUCCESSFUL") {
      const updated = await prisma.farmerPayment.update({
        where: { id: payment.id },
        data: {
          paymentStatus: "PAID",
          paidAt: new Date(),
        },
      });

      await NotificationService.notifyFarmerPaymentReceived(
        payment.farmerProfile.userId,
        payment.orderId,
        payment.amount
      );

      return updated;
    } else if (status.status === "FAILED") {
      return prisma.farmerPayment.update({
        where: { id: payment.id },
        data: { paymentStatus: "FAILED" },
      });
    }

    return payment;
  }

  public static async processAllPendingDisbursements() {
    const pendingPayments = await prisma.farmerPayment.findMany({
      where: {
        paymentStatus: "PENDING",
        transactionId: { not: null },
      },
      include: {
        farmerProfile: {
          select: { farmName: true },
        },
      },
    });

    let successCount = 0;
    let failCount = 0;
    let stillPendingCount = 0;

    for (const payment of pendingPayments) {
      try {
        const result = await OrderService.verifyFarmerPayment(payment.id);

        if (result.paymentStatus === "PAID") {
          successCount++;
        } else if (result.paymentStatus === "FAILED") {
          failCount++;
        } else {
          stillPendingCount++;
        }
      } catch (error) {
        console.error(`Failed to verify farmer payment ${payment.id}:`, error);
        failCount++;
      }
    }

    return {
      total: pendingPayments.length,
      successful: successCount,
      failed: failCount,
      stillPending: stillPendingCount,
    };
  }

  static async getOrder(orderId: string, buyerProfileId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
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
                    userId: true,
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
            rider: {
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
            riderAssignments: {
              orderBy: { createdAt: "desc" },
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
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.buyerId !== buyerProfileId) {
      throw new Error("Order not found");
    }

    const farmerGroups = order.farmerSegments.map((segment) => {
      const segmentItems = order.items.filter(
        (item) => item.product.farmerProfileId === segment.farmerProfileId
      );

      const payment = order.farmerPayments.find(
        (fp) => fp.farmerProfileId === segment.farmerProfileId
      );

      return {
        segment: {
          id: segment.id,
          status: segment.status,
          totalAmount: segment.totalAmount,
          deliveryStatus: segment.deliveryStatus,
          riderType: segment.riderType,
          externalRiderName: segment.externalRiderName,
          externalCompany: segment.externalCompany,
          externalPhone: segment.externalPhone,
          assignedAt: segment.assignedAt?.toISOString(),
          pickedUpAt: segment.pickedUpAt?.toISOString(),
          deliveredAt: segment.deliveredAt?.toISOString(),
        },
        farmer: segment.farmerProfile,
        items: segmentItems,
        subtotal: segmentItems.reduce(
          (sum, item) => sum + item.priceAtPurchase * item.quantity,
          0
        ),
        delivery: segment.delivery
          ? {
              id: segment.delivery.id,
              status: segment.delivery.status,
              riderType: segment.delivery.riderType,
              externalRiderName: segment.delivery.externalRiderName,
              externalCompany: segment.delivery.externalCompany,
              externalPhone: segment.delivery.externalPhone,
              assignedAt: segment.delivery.assignedAt?.toISOString(),
              pickedUpAt: segment.delivery.pickedUpAt?.toISOString(),
              deliveredAt: segment.delivery.deliveredAt?.toISOString(),
              rider: segment.delivery.rider,
            }
          : null,
        rider: segment.rider,
        payment: payment
          ? {
              id: payment.id,
              amount: payment.amount,
              paymentStatus: payment.paymentStatus,
              paidAt: payment.paidAt?.toISOString(),
            }
          : null,
      };
    });

    return {
      id: order.id,
      buyerId: order.buyerId,
      totalAmount: order.totalAmount,
      overallStatus: order.overallStatus,
      fulfillmentType: order.fulfillmentType,
      deliveryAddress: order.deliveryAddress,
      deliveryCity: order.deliveryCity,
      deliveryRegion: order.deliveryRegion,
      deliveryPhone: order.deliveryPhone,
      pickupNote: order.pickupNote,
      paymentStatus: order.paymentStatus,
      contactName: order.contactName,
      contactPhone: order.contactPhone,
      notes: order.notes,
      farmerGroups,
      farmerPayments: order.farmerPayments.map((fp) => ({
        id: fp.id,
        farmerId: fp.farmerProfileId,
        farmerName: fp.farmerProfile.user.fullName,
        farmName: fp.farmerProfile.farmName,
        amount: fp.amount,
        paymentStatus: fp.paymentStatus,
        paidAt: fp.paidAt?.toISOString(),
      })),
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      paidAt: order.paidAt?.toISOString(),
    };
  }

  static async getOrders(
  buyerProfileId: string,
  params: { 
    status?: string; 
    paymentStatus?: string;
    page?: number; 
    limit?: number 
  }
) {
  const { status, paymentStatus, page = 1, limit = 10 } = params;

  const where: any = { buyerId: buyerProfileId };
  
  if (status) {
    where.overallStatus = status;
  }
  
  if (paymentStatus) {
    where.paymentStatus = paymentStatus;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: true,
                unit: true,
                farmerProfileId: true,
              },
            },
          },
        },
        farmerSegments: {
          select: {
            id: true,
            farmerProfileId: true,
            status: true,
            deliveryStatus: true,
            totalAmount: true,
            riderType: true,
            externalRiderName: true,
            rider: {
              select: {
                user: {
                  select: {
                    fullName: true,
                    phone: true,
                  },
                },
              },
            },
            farmerProfile: {
              select: {
                farmName: true,
              },
            },
          },
        },
      },
    }),
    prisma.order.count({ where }),
  ]);

  const ordersWithDetails = orders.map((order) => {
    const farmerIds = new Set(
      order.items.map((item) => item.product.farmerProfileId)
    );

    return {
      id: order.id,
      totalAmount: order.totalAmount,
      overallStatus: order.overallStatus,
      paymentStatus: order.paymentStatus,
      fulfillmentType: order.fulfillmentType,
      deliveryAddress: order.deliveryAddress,
      deliveryCity: order.deliveryCity,
      deliveryRegion: order.deliveryRegion,
      contactName: order.contactName,
      contactPhone: order.contactPhone,
      farmerCount: farmerIds.size,
      itemCount: order.items.length,
      segments: order.farmerSegments,
      items: order.items,
      paidAt: order.paidAt?.toISOString(),
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    };
  });

  return {
    orders: ordersWithDetails,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}
}