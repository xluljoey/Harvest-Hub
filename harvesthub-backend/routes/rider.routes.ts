import { Router } from "express";
import { RiderController } from "../controllers/rider.controller";
import {
  authenticate,
  authorize,
  requireVerified,
} from "../middleware/auth.middleware";
import { uploadRiderDocs } from "../middleware/upload.middleware";

const router = Router();

router.get(
  "/profile",
  authenticate,
  authorize("RIDER"),
  RiderController.getMyProfile,
);

router.get("/riders", authenticate, RiderController.getVerifiedRiders);


router.get("/riders/:id", authenticate, RiderController.getRiderById);



router.put(
  "/profile",
  authenticate,
  authorize("RIDER"),
  uploadRiderDocs,
  RiderController.updateProfile,
);

router.get(
  "/verification-status",
  authenticate,
  authorize("RIDER"),
  RiderController.getVerificationStatus,
);

router.patch(
  "/availability",
  authenticate,
  authorize("RIDER"),
  requireVerified("rider"),
  RiderController.toggleAvailability,
);

export default router;
