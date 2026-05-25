import { Router } from "express";
import { adminLogin, getAdminProfile } from "../controllers/admin.controller";
import { adminAuth } from "../middleware/adminAuth";
import { AdminFarmerController } from "../controllers/admin.farmer.controller";
import { AdminBuyerController } from "../controllers/admin.buyer.controller";
import { AdminRiderController } from "../controllers/admin.rider.controller";
import {
  adminApproveProduct,
  adminDeleteProduct,
  adminGetAllProducts,
  adminGetProductById,
  adminRejectProduct,
} from "../controllers/product.controller";
import { AdminTransactionController } from "../controllers/admin.transaction.controller";

const router = Router();

router.post("/login", adminLogin);
router.get("/me", adminAuth, getAdminProfile);

router.get("/farmers", adminAuth, AdminFarmerController.getAllFarmers);
router.get("/farmers/:id", adminAuth, AdminFarmerController.getFarmerById);
router.put(
  "/farmers/:id/approve",
  adminAuth,
  AdminFarmerController.approveFarmer,
);
router.put(
  "/farmers/:id/reject",
  adminAuth,
  AdminFarmerController.rejectFarmer,
);
router.put(
  "/farmers/:id/suspend",
  adminAuth,
  AdminFarmerController.suspendFarmer,
);
router.put(
  "/farmers/:id/reactivate",
  adminAuth,
  AdminFarmerController.reactivateFarmer,
);

router.get(
  "/transactions",
  adminAuth,
  AdminTransactionController.getAllTransactions,
);
router.get(
  "/transactions/:transactionId",
  adminAuth,
  AdminTransactionController.getTransactionById,
);



router.post(
  "/payments/verify-all",
  adminAuth,
  AdminTransactionController.verifyPendingFarmerPayments
);

router.post(
  "/payments/:paymentId/verify",
  adminAuth,
  AdminTransactionController.verifySingleFarmerPayment
);

router.get(
  "/payments/pending",
  adminAuth,
  AdminTransactionController.getPendingFarmerPayments
);


router.get("/buyers", adminAuth, AdminBuyerController.getAllBuyers);
router.get("/buyers/:id", adminAuth, AdminBuyerController.getBuyerById);
router.put("/buyers/:id/suspend", adminAuth, AdminBuyerController.suspendBuyer);
router.put(
  "/buyers/:id/reactivate",
  adminAuth,
  AdminBuyerController.reactivateBuyer,
);

router.get("/riders/stats", adminAuth, AdminRiderController.getRiderStats);
router.get("/riders", adminAuth, AdminRiderController.getAllRiders);
router.get("/riders/:id", adminAuth, AdminRiderController.getRiderById);
router.put("/riders/:id/approve", adminAuth, AdminRiderController.approveRider);
router.put("/riders/:id/reject", adminAuth, AdminRiderController.rejectRider);
router.put("/riders/:id/suspend", adminAuth, AdminRiderController.suspendRider);
router.put(
  "/riders/:id/reactivate",
  adminAuth,
  AdminRiderController.reactivateRider,
);
router.put(
  "/riders/:id/reset-verification",
  adminAuth,
  AdminRiderController.resetVerification,
);
router.delete("/riders/:id", adminAuth, AdminRiderController.deleteRider);

router.get("/all", adminAuth, adminGetAllProducts);
router.get("/:productId", adminAuth, adminGetProductById);
router.patch("/:productId/approve", adminAuth, adminApproveProduct);
router.patch("/:productId/reject", adminAuth, adminRejectProduct);
router.delete("/:productId", adminAuth, adminDeleteProduct);

export default router;
