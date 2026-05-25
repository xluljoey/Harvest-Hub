
import { Router } from "express";
import { NotificationController } from "../controllers/notification.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.get("/", authenticate, NotificationController.getMyNotifications);
router.get(
  "/unread-count",
  authenticate,
  NotificationController.getUnreadCount,
);
router.put("/read-all", authenticate, NotificationController.markAllAsRead);
router.put("/:id/read", authenticate, NotificationController.markAsRead);
router.delete("/:id", authenticate, NotificationController.deleteNotification);

export default router;
