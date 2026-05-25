import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";
import { FarmerOrderService } from "../services/farmer.order.service";
import { OrderStatus } from "@prisma/client";
import { z } from "zod";

const updateStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]),
});

const assignInAppRiderSchema = z.object({
  riderId: z.string().uuid(),
});

const assignExternalRiderSchema = z.object({
  externalRiderName: z.string().min(2, "Rider name is required"),
  externalCompany: z.string().optional(),
  externalPhone: z.string().min(10, "Valid phone number is required").max(15),
});

export class FarmerOrderController {
  static async getStats(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const farmerProfile =
        await FarmerOrderService.getFarmerProfileByUserId(userId);

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const stats = await FarmerOrderService.getOrderStats(farmerProfile.id);

      ApiResponse.success(res, stats, "Order stats retrieved");
    } catch (err) {
      console.error("Get order stats error:", err);
      ApiResponse.error(res, "Failed to get stats", 500);
    }
  }

  static async getOrders(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const farmerProfile =
        await FarmerOrderService.getFarmerProfileByUserId(userId);

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const { status, page = "1", limit = "10" } = req.query;

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);

      const result = await FarmerOrderService.getFarmerOrders(
        farmerProfile.id,
        {
          status: status as OrderStatus | undefined,
          page: isNaN(pageNum) ? 1 : pageNum,
          limit: isNaN(limitNum) ? 10 : limitNum,
        }
      );

      ApiResponse.paginated(
        res,
        result.orders,
        result.total,
        result.page,
        result.limit,
        "Farmer orders retrieved"
      );
    } catch (err) {
      console.error("Get farmer orders error:", err);
      ApiResponse.error(res, "Failed to get orders", 500);
    }
  }

  static async getOrder(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;

      const farmerProfile =
        await FarmerOrderService.getFarmerProfileByUserId(userId);

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const order = await FarmerOrderService.getFarmerOrder(
        orderId,
        farmerProfile.id
      );

      ApiResponse.success(res, order, "Order retrieved successfully");
    } catch (err: unknown) {
      console.error("Get farmer order error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get order";

      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async updateStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;

      const farmerProfile =
        await FarmerOrderService.getFarmerProfileByUserId(userId);

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const validation = updateStatusSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Invalid status", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const updated = await FarmerOrderService.updateOrderStatus(
        orderId,
        farmerProfile.id,
        validation.data.status
      );

      ApiResponse.success(res, updated, "Order status updated successfully");
    } catch (err: unknown) {
      console.error("Update order status error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to update status";

      if (
        message.includes("not found") ||
        message.includes("Cannot") ||
        message.includes("cannot") ||
        message.includes("rider")
      ) {
        ApiResponse.error(res, message, 400);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async assignInAppRider(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;

      const farmerProfile =
        await FarmerOrderService.getFarmerProfileByUserId(userId);

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const validation = assignInAppRiderSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const result = await FarmerOrderService.assignInAppRider(
        orderId,
        farmerProfile.id,
        validation.data
      );

      ApiResponse.success(res, result, result.message);
    } catch (err: unknown) {
      console.error("Assign rider error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to assign rider";
      const statusCode = message.includes("not found") ? 404 : 400;
      ApiResponse.error(res, message, statusCode);
    }
  }

  static async assignExternalRider(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;

      const farmerProfile =
        await FarmerOrderService.getFarmerProfileByUserId(userId);

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const validation = assignExternalRiderSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const result = await FarmerOrderService.assignExternalRider(
        orderId,
        farmerProfile.id,
        validation.data
      );

      ApiResponse.success(res, result, result.message);
    } catch (err: unknown) {
      console.error("Assign external rider error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to assign rider";
      const statusCode = message.includes("not found") ? 404 : 400;
      ApiResponse.error(res, message, statusCode);
    }
  }

  static async getAvailableRiders(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;

      const farmerProfile =
        await FarmerOrderService.getFarmerProfileByUserId(userId);

      if (!farmerProfile) {
        ApiResponse.error(res, "Farmer profile not found", 404);
        return;
      }

      const riders = await FarmerOrderService.getAvailableRiders(
        farmerProfile.id,
        orderId
      );

      ApiResponse.success(res, riders, "Available riders retrieved");
    } catch (err: unknown) {
      console.error("Get available riders error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get riders";
      ApiResponse.error(res, message, 500);
    }
  }
}