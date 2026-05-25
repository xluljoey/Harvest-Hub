import { Router } from "express";
import { OrderController } from "../controllers/order.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);
router.use(authorize("BUYER"));

router.post("/checkout", OrderController.checkout);

router.post("/verify-payment", OrderController.verifyPayment);

router.get("/", OrderController.getOrders);
router.get("/payment/callback", OrderController.paymentCallback);

router.get("/:orderId", OrderController.getOrder);

export default router;
