import { Router } from "express";
import { RiderDeliveryController } from "../controllers/rider.delivery.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);
router.use(authorize("RIDER"));

router.get(
  "/assignments/pending",
  RiderDeliveryController.getPendingAssignments
);

router.post(
  "/assignments/:assignmentId/respond",
  RiderDeliveryController.respondToAssignment
);

export default router;
