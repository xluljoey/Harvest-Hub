import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";
import { RiderOrderService } from "../services/rider.order.service";
import { DeliveryStatus } from "@prisma/client";
import { z } from "zod";

const rejectSchema = z.object({
  reason: z.string().optional(),
});

const updateDeliveryStatusSchema = z.object({
  status: z.enum(["PICKING_UP", "PICKED_UP", "IN_TRANSIT", "DELIVERED"]),
});

export class RiderOrderController {
  static async getDeliveries(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const riderProfile = await RiderOrderService.getRiderProfileByUserId(
        userId
      );

      if (!riderProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const { status, page = "1", limit = "10" } = req.query;
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);

      const result = await RiderOrderService.getDeliveries(riderProfile.id, {
        status: status as string | undefined,
        page: isNaN(pageNum) ? 1 : pageNum,
        limit: isNaN(limitNum) ? 10 : limitNum,
      });

      ApiResponse.paginated(
        res,
        result.segments,
        result.total,
        result.page,
        result.limit,
        "Deliveries retrieved"
      );
    } catch (err) {
      console.error("Get rider deliveries error:", err);
      ApiResponse.error(res, "Failed to get deliveries", 500);
    }
  }

  static async getDelivery(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const segmentId = req.params.segmentId as string;

      const riderProfile = await RiderOrderService.getRiderProfileByUserId(
        userId
      );

      if (!riderProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const segment = await RiderOrderService.getDelivery(
        segmentId,
        riderProfile.id
      );

      ApiResponse.success(res, segment, "Delivery retrieved");
    } catch (err: unknown) {
      console.error("Get rider delivery error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get delivery";

      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }
      ApiResponse.error(res, message, 500);
    }
  }

  static async acceptAssignment(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const segmentId = req.params.segmentId as string;

      const riderProfile = await RiderOrderService.getRiderProfileByUserId(
        userId
      );

      if (!riderProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const result = await RiderOrderService.acceptAssignment(
        segmentId,
        riderProfile.id
      );

      ApiResponse.success(
        res,
        result,
        "Delivery accepted. Head to the farmer for pickup!"
      );
    } catch (err: unknown) {
      console.error("Accept assignment error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to accept assignment";

      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }
      ApiResponse.error(res, message, 400);
    }
  }

  static async rejectAssignment(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const segmentId = req.params.segmentId as string;

      const riderProfile = await RiderOrderService.getRiderProfileByUserId(
        userId
      );

      if (!riderProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const validation = rejectSchema.safeParse(req.body);
      const reason = validation.success ? validation.data.reason : undefined;

      const result = await RiderOrderService.rejectAssignment(
        segmentId,
        riderProfile.id,
        reason
      );

      ApiResponse.success(res, result, "Assignment declined");
    } catch (err: unknown) {
      console.error("Reject assignment error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to reject assignment";

      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }
      ApiResponse.error(res, message, 400);
    }
  }

  static async updateDeliveryStatus(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const segmentId = req.params.segmentId as string;

      const riderProfile = await RiderOrderService.getRiderProfileByUserId(
        userId
      );

      if (!riderProfile) {
        ApiResponse.error(res, "Rider profile not found", 404);
        return;
      }

      const validation = updateDeliveryStatusSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Invalid delivery status", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const result = await RiderOrderService.updateDeliveryStatus(
        segmentId,
        riderProfile.id,
        validation.data.status as DeliveryStatus
      );

      ApiResponse.success(
        res,
        result,
        `Delivery status updated to ${validation.data.status}`
      );
    } catch (err: unknown) {
      console.error("Update delivery status error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to update delivery status";

      if (message.includes("Cannot transition")) {
        ApiResponse.error(res, message, 400);
        return;
      }

      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }
}