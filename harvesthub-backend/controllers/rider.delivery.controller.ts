import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";
import { RiderOrderService } from "../services/rider.order.service";
import prisma from "../prisma";
import { z } from "zod";

const riderResponseSchema = z.object({
  accept: z.boolean(),
  rejectionReason: z.string().optional(),
});

export class RiderDeliveryController {
  static async respondToAssignment(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const assignmentId = req.params.assignmentId as string;

      const riderProfile = await prisma.riderProfile.findUnique({
        where: { userId },
        select: { id: true },
      });

      if (!riderProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const validation = riderResponseSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const result = await RiderOrderService.handleRiderResponse(
        assignmentId,
        riderProfile.id,
        validation.data.accept,
        validation.data.rejectionReason,
      );

      ApiResponse.success(res, result, result.message);
      return;
    } catch (err: unknown) {
      console.error("Rider response error:", err);
      const message = err instanceof Error ? err.message : "Failed to respond";
      const statusCode = message.includes("not found") ? 404 : 400;
      ApiResponse.error(res, message, statusCode);
      return;
    }
  }

  static async getPendingAssignments(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const riderProfile = await prisma.riderProfile.findUnique({
        where: { userId },
        select: { id: true },
      });

      if (!riderProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const assignments = await prisma.riderAssignment.findMany({
        where: {
          riderId: riderProfile.id,
          status: "PENDING",
        },
        include: {
          segment: {
            include: {
              farmerProfile: {
                include: {
                  user: {
                    select: {
                      fullName: true,
                      phone: true,
                    },
                  },
                },
              },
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
                          images: true,
                          unit: true,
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
              delivery: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const formattedAssignments = assignments.map((assignment) => {
        const segment = assignment.segment;
        const order = segment.order;
        const farmer = segment.farmerProfile;

        return {
          id: assignment.id,
          segmentId: assignment.segmentId,
          riderId: assignment.riderId,
          status: assignment.status,
          rejectionReason: assignment.rejectionReason,
          createdAt: assignment.createdAt.toISOString(),
          updatedAt: assignment.updatedAt.toISOString(),

          order: {
            id: order.id,
            status: order.overallStatus,
            paymentStatus: order.paymentStatus,
            totalAmount: segment.totalAmount,
            fulfillmentType: order.fulfillmentType,
            contactName: order.contactName,
            contactPhone: order.contactPhone,
            deliveryAddress: order.deliveryAddress,
            deliveryCity: order.deliveryCity,
            deliveryRegion: order.deliveryRegion,
            deliveryPhone: order.deliveryPhone,
            notes: order.notes,
            createdAt: order.createdAt.toISOString(),

            items: order.items.map((item) => ({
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
                farmerProfile: item.product.farmerProfile
                  ? {
                      id: item.product.farmerProfile.id,
                      farmName: item.product.farmerProfile.farmName,
                      location: item.product.farmerProfile.location,
                      region: item.product.farmerProfile.region,
                      user: {
                        fullName: item.product.farmerProfile.user.fullName,
                        phone: item.product.farmerProfile.user.phone,
                      },
                    }
                  : undefined,
              },
            })),

            buyer: {
              id: order.buyer.id,
              user: {
                id: order.buyer.user.id,
                fullName: order.buyer.user.fullName,
                phone: order.buyer.user.phone,
                avatar: order.buyer.user.avatar,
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
              : undefined,
          },

          pickupLocation: farmer.location,
          pickupPhone: farmer.user.phone,
          farmName: farmer.farmName,
          dropoffAddress: order.deliveryAddress || "",
          dropoffPhone: order.deliveryPhone || order.contactPhone,
          buyerName: order.buyer.user.fullName,
          totalItems: order.items.length,
          estimatedDistance: null,
        };
      });

      ApiResponse.success(
        res,
        formattedAssignments,
        "Pending assignments retrieved",
      );
      return;
    } catch (err) {
      console.error("Get pending assignments error:", err);
      ApiResponse.error(res, "Failed to get assignments", 500);
      return;
    }
  }
}
