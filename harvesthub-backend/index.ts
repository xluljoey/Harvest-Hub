import dotenv from "dotenv";
dotenv.config();
import express from "express";
import cors from "cors";
import "./jobs/payment-verification.job"
import adminRoutes from "./routes/admin.routes";
import farmerRoutes from "./routes/farmer.routes";
import buyerRoutes from "./routes/buyer.routes";
import riderRoutes from "./routes/rider.routes";
import authRoutes from "./routes/auth.routes";
import notificationRoutes from "./routes/notification.routes";
import productRoutes from "./routes/product.routes";
import passwordResetRoutes from "./routes/password-reset.routes";
import messageRoutes from "./routes/message.routes";
import cartRoutes from "./routes/cart.routes";
import orderRoutes from "./routes/order.routes";

import farmerOrderRoutes from "./routes/farmer.order.routes";
import riderDeliveryRoutes from "./routes/rider.delivery.routes";
import webhookRoutes from "./routes/webhook.routes";
import rideOrderRoutes from "./routes/rider.order.routes";
import reviewRoutes from "./routes/review.routes";
import adminOrderRoutes from "./routes/admin.order.routes";
import adminReviewRoutes from "./routes/admin.review.routes";
import adminDashboardRoutes from "./routes/admin.dashboard.routes";
import adminNotificationRoutes from "./routes/admin.notification.routes";

const app = express();

app.use(express.json());

const FRONTEND_URL = process.env.FRONTEND_URL;

const allowedOrigins = [FRONTEND_URL];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);

app.use("/api/admin", adminRoutes);
app.use("/api/farmer", farmerRoutes);
app.use("/api/buyer", buyerRoutes);
app.use("/api/rider", riderRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/products", productRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/auth/forgot-password", passwordResetRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/farmers/orders", farmerOrderRoutes);
app.use("/api/riders/deliveries", riderDeliveryRoutes);
app.use("/api/riders/orders", rideOrderRoutes);
app.use("/api/review", reviewRoutes);
app.use("/api/admins", adminOrderRoutes);
app.use("/api/adminR", adminReviewRoutes);
app.use("/api/dashboard", adminDashboardRoutes);
app.use("/api/notification", adminNotificationRoutes);
app.use("/api/webhooks", express.json(), webhookRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Harvest Hub API running",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
