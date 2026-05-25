
import { Router } from "express";
import { CartController } from "../controllers/cart.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);
router.use(authorize("BUYER"));

router.get("/", CartController.getCart);

router.get("/count", CartController.getCartCount);

router.post("/items", CartController.addItem);

router.patch("/items/:productId", CartController.updateItemQuantity);

router.delete("/items/:productId", CartController.removeItem);

router.delete("/", CartController.clearCart);

export default router;