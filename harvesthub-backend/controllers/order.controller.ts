import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";
import { OrderService } from "../services/order.service";
import { checkoutSchema } from "../validators/checkout.validator";

export class OrderController {
  static async checkout(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await OrderService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const validation = checkoutSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const result = await OrderService.createOrder(
        userId,
        buyerProfile.id,
        validation.data,
      );

      ApiResponse.success(res, result, "Order created successfully", 201);
    } catch (err: unknown) {
      console.error("Checkout error:", err);

      const message = err instanceof Error ? err.message : "Checkout failed";

      if (
        message.includes("empty") ||
        message.includes("available") ||
        message.includes("stock") ||
        message.includes("payment")
      ) {
        ApiResponse.error(res, message, 400);
        return;
      }

      ApiResponse.error(res, "Checkout failed. Please try again.", 500);
    }
  }

  static async verifyPayment(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { reference, orderId } = req.body;

      if (!reference) {
        ApiResponse.error(res, "Payment reference is required", 400);
        return;
      }

      if (!orderId) {
        ApiResponse.error(res, "Order ID is required", 400);
        return;
      }

      const result = await OrderService.verifyPayment(reference, orderId);

      if (result.success) {
        ApiResponse.success(res, result, "Payment verified successfully");
      } else {
        ApiResponse.success(res, result, "Payment pending or failed");
      }
    } catch (err: unknown) {
      console.error("Payment verification error:", err);
      const message =
        err instanceof Error ? err.message : "Payment verification failed";
      ApiResponse.error(res, message, 500);
    }
  }

  static async getOrder(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;

      const buyerProfile = await OrderService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const order = await OrderService.getOrder(orderId, buyerProfile.id);

      ApiResponse.success(res, order, "Order retrieved successfully");
    } catch (err: unknown) {
      console.error("Get order error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get order";

      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async getOrders(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await OrderService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const { status, paymentStatus, page = "1", limit = "10" } = req.query;

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);

      const result = await OrderService.getOrders(buyerProfile.id, {
        status: status as string | undefined,
        paymentStatus: paymentStatus as string | undefined,
        page: isNaN(pageNum) ? 1 : pageNum,
        limit: isNaN(limitNum) ? 10 : limitNum,
      });

      ApiResponse.paginated(
        res,
        result.orders,
        result.pagination.total,
        result.pagination.page,
        result.pagination.limit,
        "Orders retrieved",
      );
    } catch (err) {
      console.error("Get orders error:", err);
      ApiResponse.error(res, "Failed to get orders", 500);
    }
  }

  static async paymentCallback(req: AuthRequest, res: Response): Promise<void> {
    try {
      const reference =
        (req.query.reference as string) || (req.query.trxref as string);
      const orderId = req.query.orderId as string;

      if (!reference) {
        ApiResponse.error(res, "Payment reference is required", 400);
        return;
      }

      if (!orderId) {
        ApiResponse.error(res, "Order ID is required", 400);
        return;
      }

      const result = await OrderService.verifyPayment(reference, orderId);

      if (result.success) {
        ApiResponse.success(res, result, "Payment verified successfully");
      } else {
        ApiResponse.error(res, "Payment was not successful", 400, result);
      }
    } catch (err: unknown) {
      console.error("Payment callback error:", err);
      const message =
        err instanceof Error ? err.message : "Payment verification failed";
      ApiResponse.error(res, message, 500);
    }
  }
}
