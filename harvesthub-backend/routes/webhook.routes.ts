import { Router } from "express";
import { WebhookController } from "../controllers/webhook.controller";

const router = Router();

router.post("/paystack", WebhookController.handlePaystackWebhook);

export default router;
