import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  uploadFarmerDocs,
  uploadRiderDocs,
  uploadBuyerAvatar,
} from "../middleware/upload.middleware";
import {
  buyerRegisterSchema,
  farmerRegisterSchema,
  riderRegisterSchema,
  loginSchema,
} from "../validators/auth.validator";

const router = Router();
router.get("/check-username/:username", AuthController.checkUsername);

router.post(
  "/register/buyer",
  uploadBuyerAvatar,
  validate(buyerRegisterSchema),
  AuthController.registerBuyer,
);

router.post(
  "/register/farmer",
  uploadFarmerDocs,
  validate(farmerRegisterSchema),
  AuthController.registerFarmer,
);

router.post(
  "/register/rider",
  uploadRiderDocs,
  validate(riderRegisterSchema),
  AuthController.registerRider,
);

router.post("/login", validate(loginSchema), AuthController.login);

router.get("/me", authenticate, AuthController.getProfile);

router.put("/change-password", authenticate, AuthController.changePassword);

export default router;
