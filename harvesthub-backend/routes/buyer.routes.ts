
import { Router } from "express";
import { BuyerController } from "../controllers/buyer.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { uploadBuyerAvatar } from "../middleware/upload.middleware";

const router = Router();

router.get(
  "/profile",
  authenticate,
  authorize("BUYER"),
  BuyerController.getMyProfile,
);

router.put(
  "/profile",
  authenticate,
  authorize("BUYER"),
  uploadBuyerAvatar,
  BuyerController.updateProfile,
);

router.post(
  "/addresses",
  authenticate,
  authorize("BUYER"),
  BuyerController.addAddress,
);

router.get(
  "/addresses",
  authenticate,
  authorize("BUYER"),
  BuyerController.getAddresses,
);

router.put(
  "/addresses/:id",
  authenticate,
  authorize("BUYER"),
  BuyerController.updateAddress,
);
router.delete(
  "/addresses/:id",
  authenticate,
  authorize("BUYER"),
  BuyerController.deleteAddress,
);
router.patch(
  "/addresses/:id/default",
  authenticate,
  authorize("BUYER"),
  BuyerController.setDefaultAddress,
);

export default router;
