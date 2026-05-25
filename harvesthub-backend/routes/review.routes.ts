import { Router } from "express";
import { ReviewController } from "../controllers/review.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.post(
  "/orders/:orderId/items/:orderItemId/review",
  authenticate,
  authorize("BUYER"),
  ReviewController.createProductReview
);

router.get(
  "/riders/me/reviews",
  authenticate,
  authorize("RIDER"),
  ReviewController.getMyRiderReviews
);

router.get(
  "/farmers/me/reviews",
  authenticate,
  authorize("FARMER"),
  ReviewController.getMyFarmerReviews
);

router.get(
  "/orders/:orderId/reviewable",
  authenticate,
  authorize("BUYER", "FARMER"),
  ReviewController.getReviewableItems
);

router.get(
  "/products/:productId/reviews",
  authenticate,
  ReviewController.getProductReviews
);

router.put(
  "/reviews/product/:reviewId",
  authenticate,
  authorize("BUYER"),
  ReviewController.updateProductReview
);

router.delete(
  "/reviews/product/:reviewId",
  authenticate,
  authorize("BUYER"),
  ReviewController.deleteProductReview
);

router.post(
  "/orders/:orderId/rider-review",
  authenticate,
  authorize("BUYER", "FARMER"),
  ReviewController.createRiderReview
);

router.get(
  "/riders/:riderId/reviews",
  authenticate,
  ReviewController.getRiderReviews
);

router.put(
  "/reviews/rider/:reviewId",
  authenticate,
  authorize("BUYER", "FARMER"),
  ReviewController.updateRiderReview
);

router.delete(
  "/reviews/rider/:reviewId",
  authenticate,
  authorize("BUYER", "FARMER"),
  ReviewController.deleteRiderReview
);

export default router;
