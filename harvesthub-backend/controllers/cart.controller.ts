import { Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { ApiResponse } from "../utils/api-response";
import { CartService } from "../services/cart.service";
import {
  addToCartSchema,
  updateCartItemSchema,
} from "../validators/cart.validator";

export class CartController {
  static async getCart(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await CartService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const cart = await CartService.getCart(buyerProfile.id);

      ApiResponse.success(res, cart, "Cart retrieved successfully");
    } catch (error) {
      console.error("Get cart error:", error);
      ApiResponse.error(res, "Failed to fetch cart", 500);
    }
  }

  static async addItem(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await CartService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const validation = addToCartSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const { productId, quantity } = validation.data;

      const result = await CartService.addItem(
        buyerProfile.id,
        productId,
        quantity,
      );

      ApiResponse.success(
        res,
        result.item,
        result.message,
        result.action === "added" ? 201 : 200,
      );
    } catch (error: any) {
      console.error("Add to cart error:", error);

      if (
        error.message.includes("not found") ||
        error.message.includes("not available") ||
        error.message.includes("not approved") ||
        error.message.includes("out of stock") ||
        error.message.includes("exceeds") ||
        error.message.includes("Cannot add")
      ) {
        ApiResponse.error(res, error.message, 400);
        return;
      }

      ApiResponse.error(res, "Failed to add item to cart", 500);
    }
  }

  static async updateItemQuantity(
    req: AuthRequest,
    res: Response,
  ): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await CartService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const productId = req.params.productId as string;

      if (!productId) {
        ApiResponse.error(res, "Product ID is required", 400);
        return;
      }

      const validation = updateCartItemSchema.safeParse(req.body);
      if (!validation.success) {
        ApiResponse.error(res, "Validation failed", 400, {
          errors: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const { quantity } = validation.data;

      const result = await CartService.updateItemQuantity(
        buyerProfile.id,
        productId,
        quantity,
      );

      ApiResponse.success(
        res,
        result.action === "updated" ? result.item : null,
        result.message,
      );
    } catch (error: any) {
      console.error("Update cart item error:", error);

      if (
        error.message.includes("not found") ||
        error.message.includes("exceeds")
      ) {
        ApiResponse.error(res, error.message, 400);
        return;
      }

      ApiResponse.error(res, "Failed to update cart item", 500);
    }
  }

  static async removeItem(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await CartService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const productId = req.params.productId as string;

      if (!productId) {
        ApiResponse.error(res, "Product ID is required", 400);
        return;
      }

      const result = await CartService.removeItem(buyerProfile.id, productId);

      ApiResponse.success(res, null, result.message);
    } catch (error: any) {
      console.error("Remove cart item error:", error);

      if (error.message.includes("not found")) {
        ApiResponse.error(res, error.message, 404);
        return;
      }

      ApiResponse.error(res, "Failed to remove cart item", 500);
    }
  }

  static async clearCart(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await CartService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.error(res, "Buyer profile not found", 404);
        return;
      }

      const result = await CartService.clearCart(buyerProfile.id);

      ApiResponse.success(res, null, result.message);
    } catch (error) {
      console.error("Clear cart error:", error);
      ApiResponse.error(res, "Failed to clear cart", 500);
    }
  }

  static async getCartCount(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const buyerProfile = await CartService.getBuyerProfileByUserId(userId);

      if (!buyerProfile) {
        ApiResponse.success(res, { count: 0 }, "Cart count retrieved");
        return;
      }

      const count = await CartService.getCartCount(buyerProfile.id);

      ApiResponse.success(res, { count }, "Cart count retrieved");
    } catch (error) {
      console.error("Get cart count error:", error);
      ApiResponse.error(res, "Failed to get cart count", 500);
    }
  }
}
