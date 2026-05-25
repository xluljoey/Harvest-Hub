import { Router } from "express";
import { AdminOrderController } from "../controllers/admin.order.controller";
import { adminAuth } from "../middleware/adminAuth";

const router = Router();

router.use(adminAuth);

router.get("/orders", AdminOrderController.getAllOrders);
router.get("/orders/:orderId", AdminOrderController.getOrderById);
router.patch("/orders/:orderId/status", AdminOrderController.updateOrderStatus);

export default router;
