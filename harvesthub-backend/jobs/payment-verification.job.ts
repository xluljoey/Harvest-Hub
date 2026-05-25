import cron from "node-cron";
import { OrderService } from "../services/order.service";

cron.schedule("*/3 * * * *", async () => {
  try {
    const result = await OrderService.processAllPendingDisbursements();
  } catch (error) {
    console.error("Auto-verification failed:", error);
  }
});
