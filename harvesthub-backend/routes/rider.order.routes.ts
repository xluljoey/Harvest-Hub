import { Router } from "express";
import { RiderOrderController } from "../controllers/rider.order.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);
router.use(authorize("RIDER"));

router.get("/", RiderOrderController.getDeliveries);

router.get("/:orderId", RiderOrderController.getDelivery);

router.post("/:orderId/accept", RiderOrderController.acceptAssignment);

router.post("/:orderId/reject", RiderOrderController.rejectAssignment);

router.patch(
  "/:orderId/delivery-status",
  RiderOrderController.updateDeliveryStatus
);

export default router;
