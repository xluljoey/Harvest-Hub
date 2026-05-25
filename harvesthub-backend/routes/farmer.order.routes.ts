import { Router } from "express";
import { FarmerOrderController } from "../controllers/farmer.order.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);
router.use(authorize("FARMER"));

router.get("/stats", FarmerOrderController.getStats);

router.get("/", FarmerOrderController.getOrders);

router.get("/:orderId", FarmerOrderController.getOrder);

router.patch("/:orderId/status", FarmerOrderController.updateStatus);

router.get(
  "/:orderId/available-riders",
  FarmerOrderController.getAvailableRiders
);

router.post("/:orderId/assign-rider", FarmerOrderController.assignInAppRider);

router.post(
  "/:orderId/assign-external-rider",
  FarmerOrderController.assignExternalRider
);

export default router;
