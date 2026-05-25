
import { Router } from "express";
import multer from "multer";
import {
  authenticate,
  authorize,
  requireVerified,
} from "../middleware/auth.middleware";

import { validate } from "../middleware/validate.middleware";
import {
  createProductSchema,
  updateProductSchema,
  resubmitProductSchema,
} from "../validators/product.validator";
import {
  uploadProductImages,
  createProduct,
  updateProduct,
  resubmitProduct,
  deleteProduct,
  getMyProducts,
  getMyProductById,
  toggleProductAvailability,
  getApprovedProducts,
  getApprovedProductById,
  adminGetAllProducts,
  adminGetProductById,
  adminApproveProduct,
  adminRejectProduct,
  adminDeleteProduct,
} from "../controllers/product.controller";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, 
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

router.get("/marketplace", getApprovedProducts);
router.get("/marketplace/:productId", getApprovedProductById);

router.post(
  "/upload-images",
  authenticate,
  authorize("FARMER"),
  upload.array("images", 6),
  uploadProductImages
);

router.get(
  "/my-products",
  authenticate,
  authorize("FARMER"),
  getMyProducts
);

router.get(
  "/my-products/:productId",
  authenticate,
  authorize("FARMER"),
  getMyProductById
);

router.post(
  "/",
  authenticate,
  authorize("FARMER"),
  requireVerified("farmer"),
  validate(createProductSchema),
  createProduct
);

router.put(
  "/:productId",
  authenticate,
  authorize("FARMER"),
  validate(updateProductSchema),
  updateProduct
);

router.patch(
  "/:productId/resubmit",
  authenticate,
  authorize("FARMER"),
  validate(resubmitProductSchema),
  resubmitProduct
);

router.patch(
  "/:productId/toggle-availability",
  authenticate,
  authorize("FARMER"),
  toggleProductAvailability
);

router.delete(
  "/:productId",
  authenticate,
  authorize("FARMER"),
  deleteProduct
);

export default router;