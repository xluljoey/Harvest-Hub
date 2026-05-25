import { Router } from "express";
import { AdminNotificationController } from "../controllers/admin.notification.controller";
import { adminAuth } from "../middleware/adminAuth";

const router = Router();

router.get(
  "/",
  adminAuth,
  AdminNotificationController.getNotifications,
);

router.get(
  "/unread-count",
  adminAuth,
  AdminNotificationController.getUnreadCount,
);

export default router;
