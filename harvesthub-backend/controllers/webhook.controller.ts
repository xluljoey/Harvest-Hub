import { Request, Response } from "express";
import crypto from "crypto";
import { OrderService } from "../services/order.service";

export class WebhookController {
  static async handleMoMoWebhook(req: Request, res: Response): Promise<void> {
    try {
      const { externalId, status, financialTransactionId } = req.body;

      if (!externalId) {
        console.error("No externalId in MoMo webhook");
        res.status(400).json({ message: "Missing externalId" });
        return;
      }

      const match = externalId.match(/^(ORD-\d+-\d+)/);
      const orderId = match ? match[1] : null;

      if (!orderId) {
        console.error("Could not extract orderId from externalId:", externalId);
        res.status(400).json({ message: "Invalid externalId format" });
        return;
      }

      try {
        const result = await OrderService.verifyPayment(externalId, orderId);
      } catch (err) {
        console.error("Error processing MoMo webhook payment:", err);
      }

      res.status(200).json({ received: true });
    } catch (err) {
      console.error("MoMo webhook error:", err);

      res.status(200).json({ received: true });
    }
  }

  static async handlePaystackWebhook(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const secret = process.env.PAYSTACK_SECRET_KEY;

      if (!secret) {
        res.status(200).json({ received: true });
        return;
      }

      const hash = crypto
        .createHmac("sha512", secret)
        .update(JSON.stringify(req.body))
        .digest("hex");

      if (hash !== req.headers["x-paystack-signature"]) {
        console.error("Invalid Paystack webhook signature");
        res.status(401).json({ message: "Invalid signature" });
        return;
      }

      const event = req.body;

      if (event.event === "charge.success") {
        const reference = event.data.reference as string;

        const match = reference.match(/^(ORD-\d+-\d+)/);
        const orderId = match ? match[1] : null;

        if (orderId) {
          try {
            const result = await OrderService.verifyPayment(reference, orderId);
          } catch (err) {
            console.error("Error processing webhook payment:", err);
          }
        } else {
          console.error("Could not extract orderId from reference:", reference);
        }
      }

      res.status(200).json({ received: true });
    } catch (err) {
      console.error("Webhook error:", err);
      res.status(200).json({ received: true });
    }
  }
}
