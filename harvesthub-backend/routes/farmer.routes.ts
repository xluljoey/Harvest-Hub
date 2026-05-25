
import { Router } from "express";
import { FarmerController } from "../controllers/farmer.controller";
import {
  authenticate,
  authorize,
  requireVerified,
} from "../middleware/auth.middleware";
import { uploadFarmerDocs } from "../middleware/upload.middleware";

const router = Router();


router.get("/verified", FarmerController.getVerifiedFarmers);



router.get(
  "/profile",
  authenticate,
  authorize("FARMER"),
  FarmerController.getMyProfile,
);

router.put(
  "/profile",
  authenticate,
  authorize("FARMER"),
  uploadFarmerDocs,
  FarmerController.updateProfile,
);

router.get(
  "/verification-status",
  authenticate,
  authorize("FARMER"),
  FarmerController.getVerificationStatus,
);

router.get(
  "/payout",
  authenticate,
  authorize("FARMER"),
  FarmerController.getPayoutDetails
);

router.put(
  "/payout",
  authenticate,
  authorize("FARMER"),
  FarmerController.updatePayoutDetails
);


router.get("/:id", FarmerController.getFarmerById);

export default router;
