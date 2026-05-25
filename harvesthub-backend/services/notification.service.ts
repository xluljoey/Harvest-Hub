import prisma from "../prisma";
import { NotificationType } from "@prisma/client";

interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, any>;
  actionHref?: string;
}

export class NotificationService {
  static async create(input: CreateNotificationInput) {
    const notification = await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        data: input.data || undefined,
        actionHref: input.actionHref,
      },
    });

    return notification;
  }

  static async createMany(
    userIds: string[],
    input: Omit<CreateNotificationInput, "userId">,
  ) {
    const notifications = await prisma.notification.createMany({
      data: userIds.map((userId) => ({
        userId,
        type: input.type,
        title: input.title,
        body: input.body,
        data: input.data || undefined,
        actionHref: input.actionHref,
      })),
    });

    return notifications;
  }

  static async getByUserId(
    userId: string,
    options?: {
      page?: number;
      limit?: number;
      type?: NotificationType;
      unreadOnly?: boolean;
    },
  ) {
    const page = options?.page || 1;
    const limit = options?.limit || 50;
    const skip = (page - 1) * limit;

    const where: any = { userId };

    if (options?.type) {
      where.type = options.type;
    }

    if (options?.unreadOnly) {
      where.read = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId, read: false },
      }),
    ]);

    return {
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async markAsRead(notificationId: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { read: true },
    });
  }

  static async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
  }

  static async delete(notificationId: string, userId: string) {
    return prisma.notification.deleteMany({
      where: { id: notificationId, userId },
    });
  }

  static async getUnreadCount(userId: string) {
    return prisma.notification.count({
      where: { userId, read: false },
    });
  }

  static async notifyAccountSuspended(userId: string, reason: string) {
    return this.create({
      userId,
      type: "SYSTEM",
      title: "Account Suspended",
      body: `Your account has been suspended. Reason: ${reason}. Contact support if you believe this is a mistake.`,
      data: { reason, action: "suspension" },
    });
  }

  static async notifyAccountReactivated(userId: string) {
    return this.create({
      userId,
      type: "SYSTEM",
      title: "Account Reactivated",
      body: "Your account has been reactivated. You can now access all features.",
      data: { action: "reactivation" },
    });
  }

  static async notifyFarmerApproved(userId: string) {
    return this.create({
      userId,
      type: "VERIFICATION",
      title: "Verification Approved!",
      body: "Congratulations! Your farm has been verified. You can now list products and start selling.",
      data: { action: "verification_approved" },
      actionHref: "/(farmer)/add-product",
    });
  }

  static async notifyFarmerRejected(userId: string, reason: string) {
    return this.create({
      userId,
      type: "VERIFICATION",
      title: "Verification Rejected",
      body: `Your verification was rejected. Reason: ${reason}. Please update your documents and try again.`,
      data: { reason, action: "verification_rejected" },
      actionHref: "/(farmer)/(tabs)/profile",
    });
  }

  static async notifyRiderApproved(userId: string) {
    return this.create({
      userId,
      type: "VERIFICATION",
      title: "Verification Approved! ",
      body: "Your rider account has been verified. You can now start accepting deliveries.",
      data: { action: "verification_approved" },
    });
  }

  static async notifyRiderRejected(userId: string, reason: string) {
    return this.create({
      userId,
      type: "VERIFICATION",
      title: "Verification Rejected",
      body: `Your rider verification was rejected. Reason: ${reason}. Please update your documents.`,
      data: { reason, action: "verification_rejected" },
    });
  }

  static async notifyProductApproved(
    userId: string,
    productId: string,
    productName: string,
  ) {
    return this.create({
      userId,
      type: "PRODUCT",
      title: "Product Approved!",
      body: `Your product "${productName}" has been approved and is now visible to buyers.`,
      data: { productId, productName, action: "product_approved" },
      actionHref: `/farmer/products/${productId}`,
    });
  }

  static async notifyProductRejected(
    userId: string,
    productId: string,
    productName: string,
    reason: string,
  ) {
    return this.create({
      userId,
      type: "PRODUCT",
      title: "Product Rejected",
      body: `Your product "${productName}" has been rejected. Reason: ${reason}`,
      data: { productId, productName, reason, action: "product_rejected" },
      actionHref: `/farmer/products/${productId}/edit`,
    });
  }

  static async notifyProductDeleted(userId: string, productName: string) {
    return this.create({
      userId,
      type: "PRODUCT",
      title: "Product Removed",
      body: `Your product "${productName}" has been removed by an administrator.`,
      data: { productName, action: "product_deleted" },
    });
  }

  static async notifyFarmerNewOrder(
    farmerUserId: string,
    orderId: string,
    buyerName: string,
    itemCount: number,
    totalAmount: number,
  ) {
    return this.create({
      userId: farmerUserId,
      type: "ORDER",
      title: "New Order Received!",
      body: `${buyerName} placed an order with ${itemCount} ${itemCount === 1 ? "item" : "items"} worth GH₵ ${totalAmount.toFixed(2)}. Payment has been received and is held securely. You will be paid once the order is delivered/picked up.`,
      data: { orderId, buyerName, itemCount, totalAmount, action: "new_order" },
      actionHref: `/(farmer)/orders/${orderId}`,
    });
  }

  static async notifyBuyerPaymentSuccess(
    buyerUserId: string,
    orderId: string,
    totalAmount: number,
    fulfillmentType: string,
  ) {
    const fulfillmentMsg =
      fulfillmentType === "DELIVERY"
        ? "Your order will be delivered soon."
        : "Your order will be ready for pickup soon.";

    return this.create({
      userId: buyerUserId,
      type: "ORDER",
      title: "Payment Successful! ✅",
      body: `Your payment of GH₵ ${totalAmount.toFixed(2)} for order #${orderId.slice(-8).toUpperCase()} was successful. ${fulfillmentMsg} Your payment is held securely and will only be released to the farmer once you receive your order.`,
      data: {
        orderId,
        totalAmount,
        fulfillmentType,
        action: "payment_success",
      },
      actionHref: `/(buyer)/order/${orderId}`,
    });
  }

  static async notifyBuyerPaymentFailed(
    buyerUserId: string,
    orderId: string,
    totalAmount: number,
  ) {
    return this.create({
      userId: buyerUserId,
      type: "ORDER",
      title: "Payment Failed",
      body: `Your payment of GH₵ ${totalAmount.toFixed(2)} for order ${orderId} could not be processed. Please try again.`,
      data: { orderId, totalAmount, action: "payment_failed" },
      actionHref: `/(buyer)/order/${orderId}`,
    });
  }

  static async notifyBuyerOrderStatusUpdate(
    buyerUserId: string,
    orderId: string,
    newStatus: string,
    fulfillmentType: string,
  ) {
    const statusMessages: Record<string, { title: string; body: string }> = {
      CONFIRMED: {
        title: "Order Confirmed",
        body: `Your order ${orderId} has been confirmed by the farmer and is being prepared.`,
      },
      SHIPPED: {
        title: "Order Shipped",
        body:
          fulfillmentType === "DELIVERY"
            ? `Your order ${orderId} is on its way! A rider will deliver it soon.`
            : `Your order ${orderId} is ready for pickup!`,
      },
      DELIVERED: {
        title: "Order Delivered",
        body: `Your order ${orderId} has been delivered. Enjoy your fresh produce!`,
      },
      CANCELLED: {
        title: "Order Cancelled",
        body: `Your order ${orderId} has been cancelled. If you were charged, a refund will be processed.`,
      },
    };

    const msg = statusMessages[newStatus];
    if (!msg) return;

    return this.create({
      userId: buyerUserId,
      type: "ORDER",
      title: msg.title,
      body: msg.body,
      data: {
        orderId,
        newStatus,
        fulfillmentType,
        action: "order_status_update",
      },
      actionHref: `/(buyer)/order/${orderId}`,
    });
  }

  static async notifyBuyerRiderAssigned(
    buyerUserId: string,
    orderId: string,
    riderName: string,
    riderPhone: string,
  ) {
    return this.create({
      userId: buyerUserId,
      type: "ORDER",
      title: "Rider Assigned",
      body: `${riderName} has been assigned to deliver your order ${orderId}. Contact: ${riderPhone}`,
      data: { orderId, riderName, riderPhone, action: "rider_assigned" },
      actionHref: `/(buyer)/order/${orderId}`,
    });
  }

  static async notifyBuyerRiderPickedUp(
    buyerUserId: string,
    orderId: string,
    riderName: string,
  ) {
    return this.create({
      userId: buyerUserId,
      type: "ORDER",
      title: "Order Picked Up",
      body: `${riderName} has picked up your order ${orderId} and is on the way to you.`,
      data: { orderId, riderName, action: "rider_picked_up" },
      actionHref: `/(buyer)/order/${orderId}`,
    });
  }

  static async notifyBuyerDeliveryUpdate(
    buyerUserId: string,
    orderId: string,
    deliveryStatus: string,
    riderName?: string,
  ) {
    const messages: Record<string, { title: string; body: string }> = {
      PICKING_UP: {
        title: "Rider En Route to Farmer",
        body: `${riderName || "Your rider"} is heading to pick up your order ${orderId}.`,
      },
      PICKED_UP: {
        title: "Order Picked Up",
        body: `${riderName || "Your rider"} has picked up your order ${orderId} and is on the way!`,
      },
      IN_TRANSIT: {
        title: "Order In Transit",
        body: `Your order ${orderId} is on its way to you!`,
      },
      DELIVERED: {
        title: "Order Delivered",
        body: `Your order ${orderId} has been delivered. Enjoy!`,
      },
    };

    const msg = messages[deliveryStatus];
    if (!msg) return;

    return this.create({
      userId: buyerUserId,
      type: "ORDER",
      title: msg.title,
      body: msg.body,
      data: { orderId, deliveryStatus, riderName, action: "delivery_update" },
      actionHref: `/(buyer)/order/${orderId}`,
    });
  }

  static async notifyRiderNewDelivery(
    riderUserId: string,
    deliveryId: string,
    orderId: string,
    pickupLocation: string,
    deliveryAddress: string,
  ) {
    return this.create({
      userId: riderUserId,
      type: "DELIVERY",
      title: "New Delivery Assignment",
      body: `New delivery for order ${orderId}. Pickup: ${pickupLocation}. Delivery: ${deliveryAddress}.`,
      data: {
        deliveryId,
        orderId,
        pickupLocation,
        deliveryAddress,
        action: "new_delivery",
      },
    });
  }

  static async notifyFarmerOrderCompleted(
    farmerUserId: string,
    orderId: string,
    totalAmount: number,
  ) {
    return this.create({
      userId: farmerUserId,
      type: "ORDER",
      title: "Order Completed",
      body: `Order ${orderId} has been delivered/picked up. Amount: GH₵ ${totalAmount.toFixed(2)}`,
      data: { orderId, totalAmount, action: "order_completed" },
      actionHref: `/(farmer)/orders/${orderId}`,
    });
  }


  static async notifyFarmerPaymentReceived(
    farmerUserId: string,
    orderId: string,
    amount: number
  ): Promise<void> {
    await prisma.notification.create({
      data: {
        userId: farmerUserId,
        type: "PAYOUT",
        title: "Payment Received",
        body: `You've received GH₵${amount.toFixed(2)} for order #${orderId}`,
        actionHref: `/farmer/orders/${orderId}`,
      },
    });
  }
}
