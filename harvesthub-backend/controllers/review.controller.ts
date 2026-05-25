import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";
import { ReviewService } from "../services/review.service";
import {
  productReviewSchema,
  riderReviewSchema,
} from "../validators/review.validator";

export class ReviewController {
  static async createProductReview(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;
      const orderItemId = req.params.orderItemId as string;

      const validation = productReviewSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const review = await ReviewService.createProductReview(
        userId,
        orderId,
        orderItemId,
        validation.data
      );

      ApiResponse.success(
        res,
        review,
        "Product review submitted successfully",
        201
      );
    } catch (err: unknown) {
      console.error("Create product review error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to submit review";

      if (
        message.includes("not found") ||
        message.includes("do not own") ||
        message.includes("already reviewed") ||
        message.includes("only review")
      ) {
        ApiResponse.error(res, message, 400);
        return;
      }

      ApiResponse.error(res, "Failed to submit review", 500);
    }
  }

  static async getReviewableItems(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;

      const result = await ReviewService.getReviewableItems(userId, orderId);

      ApiResponse.success(res, result, "Reviewable items retrieved");
    } catch (err: unknown) {
      console.error("Get reviewable items error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get reviewable items";

      if (
        message.includes("not found") ||
        message.includes("do not own") ||
        message.includes("does not contain") ||
        message.includes("Unauthorized")
      ) {
        ApiResponse.error(res, message, 403);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async getProductReviews(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const productId = req.params.productId as string;
      const { page = "1", limit = "10" } = req.query;

      const result = await ReviewService.getProductReviews(
        productId,
        parseInt(page as string, 10),
        parseInt(limit as string, 10)
      );

      ApiResponse.success(res, result, "Product reviews retrieved");
    } catch (err: unknown) {
      console.error("Get product reviews error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get reviews";

      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async updateProductReview(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const reviewId = req.params.reviewId as string;

      const validation = productReviewSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const review = await ReviewService.updateProductReview(
        userId,
        reviewId,
        validation.data
      );

      ApiResponse.success(res, review, "Review updated successfully");
    } catch (err: unknown) {
      console.error("Update product review error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to update review";

      if (message.includes("not found") || message.includes("only edit")) {
        ApiResponse.error(res, message, 400);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async deleteProductReview(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const reviewId = req.params.reviewId as string;

      const result = await ReviewService.deleteProductReview(userId, reviewId);

      ApiResponse.success(res, result, "Review deleted successfully");
    } catch (err: unknown) {
      console.error("Delete product review error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to delete review";

      if (message.includes("not found") || message.includes("only delete")) {
        ApiResponse.error(res, message, 400);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async getMyRiderReviews(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { page = "1", limit = "10" } = req.query;

      const result = await ReviewService.getMyRiderReviews(
        userId,
        parseInt(page as string, 10),
        parseInt(limit as string, 10)
      );

      ApiResponse.success(res, result, "Rider reviews retrieved");
    } catch (err: unknown) {
      console.error("Get my rider reviews error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get reviews";
      ApiResponse.error(
        res,
        message,
        message.includes("not found") ? 404 : 500
      );
    }
  }

  static async getMyFarmerReviews(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const { page = "1", limit = "10" } = req.query;

      const result = await ReviewService.getMyFarmerReviews(
        userId,
        parseInt(page as string, 10),
        parseInt(limit as string, 10)
      );

      ApiResponse.success(res, result, "Farmer reviews retrieved");
    } catch (err: unknown) {
      console.error("Get my farmer reviews error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get reviews";
      ApiResponse.error(
        res,
        message,
        message.includes("not found") ? 404 : 500
      );
    }
  }

  static async createRiderReview(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const orderId = req.params.orderId as string;

      const validation = riderReviewSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const review = await ReviewService.createRiderReview(
        userId,
        orderId,
        validation.data
      );

      ApiResponse.success(
        res,
        review,
        "Rider review submitted successfully",
        201
      );
    } catch (err: unknown) {
      console.error("Create rider review error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to submit review";

      if (
        message.includes("not found") ||
        message.includes("do not own") ||
        message.includes("already reviewed") ||
        message.includes("only review") ||
        message.includes("No rider") ||
        message.includes("Only buyers")
      ) {
        ApiResponse.error(res, message, 400);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async getRiderReviews(req: AuthRequest, res: Response): Promise<void> {
    try {
      const riderId = req.params.riderId as string;
      const { page = "1", limit = "10" } = req.query;

      const result = await ReviewService.getRiderReviews(
        riderId,
        parseInt(page as string, 10),
        parseInt(limit as string, 10)
      );

      ApiResponse.success(res, result, "Rider reviews retrieved");
    } catch (err: unknown) {
      console.error("Get rider reviews error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get reviews";

      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async updateRiderReview(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const reviewId = req.params.reviewId as string;

      const validation = riderReviewSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const review = await ReviewService.updateRiderReview(
        userId,
        reviewId,
        validation.data
      );

      ApiResponse.success(res, review, "Rider review updated successfully");
    } catch (err: unknown) {
      console.error("Update rider review error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to update review";

      if (message.includes("not found") || message.includes("only edit")) {
        ApiResponse.error(res, message, 400);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async deleteRiderReview(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const userId = req.user!.id;
      const reviewId = req.params.reviewId as string;

      const result = await ReviewService.deleteRiderReview(userId, reviewId);

      ApiResponse.success(res, result, "Rider review deleted successfully");
    } catch (err: unknown) {
      console.error("Delete rider review error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to delete review";

      if (message.includes("not found") || message.includes("only delete")) {
        ApiResponse.error(res, message, 400);
        return;
      }

      ApiResponse.error(res, message, 500);
    }
  }

  static async adminGetAllProductReviews(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const {
        page = "1",
        limit = "10",
        search,
        rating,
        sortBy,
        sortOrder,
      } = req.query;

      const result = await ReviewService.getAllProductReviewsAdmin({
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
        search: search as string | undefined,
        rating: rating ? parseInt(rating as string, 10) : undefined,
        sortBy: sortBy as string | undefined,
        sortOrder: sortOrder as "asc" | "desc" | undefined,
      });

      ApiResponse.success(res, result, "Product reviews retrieved");
    } catch (err: unknown) {
      console.error("Admin get product reviews error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get reviews";
      ApiResponse.error(res, message, 500);
    }
  }

  static async adminGetAllRiderReviews(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const {
        page = "1",
        limit = "10",
        search,
        rating,
        sortBy,
        sortOrder,
      } = req.query;

      const result = await ReviewService.getAllRiderReviewsAdmin({
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
        search: search as string | undefined,
        rating: rating ? parseInt(rating as string, 10) : undefined,
        sortBy: sortBy as string | undefined,
        sortOrder: sortOrder as "asc" | "desc" | undefined,
      });

      ApiResponse.success(res, result, "Rider reviews retrieved");
    } catch (err: unknown) {
      console.error("Admin get rider reviews error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to get reviews";
      ApiResponse.error(res, message, 500);
    }
  }

  static async adminDeleteProductReview(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const reviewId = req.params.reviewId as string;
      const result = await ReviewService.adminDeleteProductReview(reviewId);
      ApiResponse.success(res, result, "Review deleted successfully");
    } catch (err: unknown) {
      console.error("Admin delete product review error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to delete review";
      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }
      ApiResponse.error(res, message, 500);
    }
  }

  static async adminDeleteRiderReview(
    req: AuthRequest,
    res: Response
  ): Promise<void> {
    try {
      const reviewId = req.params.reviewId as string;
      const result = await ReviewService.adminDeleteRiderReview(reviewId);
      ApiResponse.success(res, result, "Rider review deleted successfully");
    } catch (err: unknown) {
      console.error("Admin delete rider review error:", err);
      const message =
        err instanceof Error ? err.message : "Failed to delete review";
      if (message.includes("not found")) {
        ApiResponse.error(res, message, 404);
        return;
      }
      ApiResponse.error(res, message, 500);
    }
  }
}
