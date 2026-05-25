import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";
import { AdminNotificationService } from "../services/admin.notification.service";

export class AdminNotificationController {
  static async getNotifications(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const { page = "1", limit = "20", unreadOnly } = req.query;

      const data = await AdminNotificationService.getNotifications({
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
        unreadOnly: unreadOnly === "true",
      });

      ApiResponse.success(res, data, "Admin notifications retrieved");
    } catch (error) {
      console.error("Get admin notifications error:", error);
      ApiResponse.error(res, "Failed to retrieve notifications", 500);
    }
  }

  static async getUnreadCount(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = await AdminNotificationService.getUnreadCount();
      ApiResponse.success(res, data, "Unread count retrieved");
    } catch (error) {
      console.error("Get unread count error:", error);
      ApiResponse.error(res, "Failed to retrieve unread count", 500);
    }
  }
}
