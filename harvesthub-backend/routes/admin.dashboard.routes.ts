import { Router } from "express";
import { DashboardController } from "../controllers/dashboard.controller";
import { adminAuth } from "../middleware/adminAuth";

const router = Router();

router.get("/", adminAuth, DashboardController.getDashboard);

router.get("/stats", adminAuth, DashboardController.getStats);
router.get(
  "/revenue-chart",
  adminAuth,
  DashboardController.getRevenueChart,
);
router.get(
  "/orders-chart",
  adminAuth,
  DashboardController.getOrdersChart,
);
router.get(
  "/recent-orders",
  adminAuth,
  DashboardController.getRecentOrders,
);
router.get(
  "/top-products",
  adminAuth,
  DashboardController.getTopProducts,
);
router.get(
  "/activity-feed",
  adminAuth,
  DashboardController.getActivityFeed,
);

export default router;
