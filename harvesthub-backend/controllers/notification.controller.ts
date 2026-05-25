
import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { NotificationService } from "../services/notification.service";
import { ApiResponse } from "../utils/api-response";
import { NotificationType } from "@prisma/client";

export class NotificationController {
  static async getMyNotifications(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const {
        page = "1",
        limit = "50",
        type,
        unreadOnly,
      } = req.query;

      const typeMap: Record<string, NotificationType> = {
        order: "ORDER",
        delivery: "DELIVERY",
        rating: "RATING",
        reminder: "REMINDER",
        message: "MESSAGE",
        payout: "PAYOUT",
        system: "SYSTEM",
        verification: "VERIFICATION",
        Product: "PRODUCT"
      };

      const result = await NotificationService.getByUserId(userId, {
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
        type: type ? typeMap[type as string] : undefined,
        unreadOnly: unreadOnly === "true",
      });

      ApiResponse.success(res, result, "Notifications retrieved");
    } catch (error) {
      console.error("Get notifications error:", error);
      ApiResponse.error(res, "Failed to fetch notifications", 500);
    }
  }

  static async getUnreadCount(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const count = await NotificationService.getUnreadCount(userId);

      ApiResponse.success(res, { unreadCount: count }, "Unread count retrieved");
    } catch (error) {
      console.error("Get unread count error:", error);
      ApiResponse.error(res, "Failed to get unread count", 500);
    }
  }

  static async markAsRead(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = req.params.id as string;

    await NotificationService.markAsRead(id, userId);

    ApiResponse.success(res, null, "Notification marked as read");
  } catch (error) {
    console.error("Mark as read error:", error);
    ApiResponse.error(res, "Failed to mark notification as read", 500);
  }
}



  static async markAllAsRead(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      await NotificationService.markAllAsRead(userId);

      ApiResponse.success(res, null, "All notifications marked as read");
    } catch (error) {
      console.error("Mark all as read error:", error);
      ApiResponse.error(res, "Failed to mark all as read", 500);
    }
  }
static async deleteNotification(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.user!.id;
    const id = req.params.id as string;

    await NotificationService.delete(id, userId);

    ApiResponse.success(res, null, "Notification deleted");
  } catch (error) {
    console.error("Delete notification error:", error);
    ApiResponse.error(res, "Failed to delete notification", 500);
  }
}
  
}