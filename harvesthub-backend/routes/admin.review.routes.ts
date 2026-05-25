import { Router } from "express";
import { ReviewController } from "../controllers/review.controller";
import { adminAuth } from "../middleware/adminAuth";

const router = Router();

router.get(
  "/reviews/products",
  adminAuth,
  ReviewController.adminGetAllProductReviews
);

router.get(
  "/reviews/riders",
  adminAuth,
  ReviewController.adminGetAllRiderReviews
);

router.delete(
  "/reviews/products/:reviewId",
  adminAuth,
  ReviewController.adminDeleteProductReview
);

router.delete(
  "/reviews/riders/:reviewId",
  adminAuth,
  ReviewController.adminDeleteRiderReview
);

export default router;
