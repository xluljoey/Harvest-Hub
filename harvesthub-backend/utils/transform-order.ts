interface TransformedFarmer {
  id: string;
  name: string;
  avatar: string | null;
  farm: string;
  phone: string;
  location: string;
  region: string;
}

interface TransformedFarmerPayment {
  id: string;
  farmerId: string;
  farmerName: string;
  farmName: string;
  farmerAvatar: string | null;
  farmerPhone: string;
  farmerLocation: string;
  amount: number;
  paymentStatus: string;
  paymentReference: string;
  transactionId: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface TransformedOrderItem {
  id: string;
  productId: string;
  name: string;
  image: string;
  quantity: number;
  unit: string;
  priceAtPurchase: number;
  farmerId: string;
  farmerName: string;
  farmName: string;
}

interface FarmerTimeline {
  farmerId: string;
  farmerName: string;
  farmName: string;
  steps: {
    label: string;
    done: boolean;
    date?: string;
  }[];
}

interface FarmerGroup {
  farmer: TransformedFarmer;
  items: TransformedOrderItem[];
  subtotal: number;
  payment: TransformedFarmerPayment | null;
  timeline: FarmerTimeline | null;
  segment: {
    id: string;
    status: string;
    deliveryStatus: string | null;
    riderType: string | null;
    externalRiderName: string | null;
    externalCompany: string | null;
    externalPhone: string | null;
    assignedAt: string | null;
    pickedUpAt: string | null;
    deliveredAt: string | null;
  } | null;
  delivery: {
    id: string;
    status: string;
    riderType: string;
    externalRiderName: string | null;
    externalCompany: string | null;
    externalPhone: string | null;
    assignedAt: string | null;
    pickedUpAt: string | null;
    deliveredAt: string | null;
    rider: {
      id: string;
      name: string;
      avatar: string | null;
      phone: string;
      vehicle: string;
      vehiclePlate: string;
    } | null;
  } | null;
  rider: {
    id: string;
    name: string;
    avatar: string | null;
    phone: string;
  } | null;
}

export function transformOrder(order: any) {
  const buyerUser = order.buyer?.user;

  const farmerMap = new Map<string, TransformedFarmer>();

  const transformedItems: TransformedOrderItem[] = order.items.map((item: any) => {
    const farmer = item.product.farmerProfile;
    const farmerUser = farmer?.user;

    if (farmer && !farmerMap.has(farmer.id)) {
      farmerMap.set(farmer.id, {
        id: farmer.id,
        name: farmerUser?.fullName || "Unknown",
        avatar: farmerUser?.avatar || null,
        farm: farmer.farmName || "Unknown Farm",
        phone: farmerUser?.phone || "",
        location: farmer.location || "",
        region: farmer.region || "",
      });
    }

    return {
      id: item.id,
      productId: item.product.id,
      name: item.product.name,
      image: item.product.images?.[0] || "",
      quantity: item.quantity,
      unit: item.product.unit,
      priceAtPurchase: item.priceAtPurchase,
      farmerId: farmer?.id || "",
      farmerName: farmerUser?.fullName || "Unknown",
      farmName: farmer?.farmName || "Unknown Farm",
    };
  });

  const farmerPayments: TransformedFarmerPayment[] = (order.farmerPayments || []).map((fp: any) => ({
    id: fp.id,
    farmerId: fp.farmerProfileId,
    farmerName: fp.farmerProfile?.user?.fullName || "Unknown",
    farmName: fp.farmerProfile?.farmName || "Unknown Farm",
    farmerAvatar: fp.farmerProfile?.user?.avatar || null,
    farmerPhone: fp.farmerProfile?.user?.phone || "",
    farmerLocation: fp.farmerProfile?.location || "",
    amount: fp.amount,
    paymentStatus: fp.paymentStatus.toLowerCase(),
    paymentReference: fp.paymentReference,
    transactionId: fp.transactionId || null,
    paidAt: fp.paidAt ? fp.paidAt.toISOString() : null,
    createdAt: fp.createdAt.toISOString(),
  }));

  const buildFarmerTimeline = (
    segment: any,
    payment: TransformedFarmerPayment | null,
    farmerId: string,
    farmerName: string,
    farmName: string
  ): FarmerTimeline => {
    const paymentStatus = payment?.paymentStatus || "unpaid";
    const steps: { label: string; done: boolean; date?: string }[] = [];

    steps.push({
      label: "Order Placed",
      done: true,
      date: order.createdAt.toISOString(),
    });

    if (order.paymentStatus === "PAID" && order.paidAt) {
      steps.push({
        label: "Payment Received",
        done: true,
        date: order.paidAt.toISOString(),
      });
    } else if (order.paymentStatus === "PENDING") {
      steps.push({
        label: "Payment Pending",
        done: false,
      });
    } else if (order.paymentStatus === "FAILED") {
      steps.push({
        label: "Payment Failed",
        done: true,
      });
    }

    if (segment) {
      if (segment.status === "CONFIRMED" || segment.status === "SHIPPED" || segment.status === "DELIVERED") {
        steps.push({
          label: "Order Confirmed",
          done: true,
          date: segment.updatedAt?.toISOString(),
        });
      }

      if (payment) {
        if (paymentStatus === "paid") {
          steps.push({
            label: "Farmer Paid",
            done: true,
            date: payment.paidAt || undefined,
          });
        } else if (paymentStatus === "pending") {
          steps.push({
            label: "Farmer Payment Processing",
            done: false,
          });
        } else if (paymentStatus === "failed") {
          steps.push({
            label: "Farmer Payment Failed",
            done: true,
          });
        }
      }

      if (order.fulfillmentType === "DELIVERY" && segment.delivery) {
        if (segment.assignedAt || segment.delivery.assignedAt) {
          steps.push({
            label: "Rider Assigned",
            done: true,
            date: (segment.assignedAt || segment.delivery.assignedAt)?.toISOString(),
          });
        }

        if (segment.pickedUpAt || segment.delivery.pickedUpAt) {
          steps.push({
            label: "Picked Up",
            done: true,
            date: (segment.pickedUpAt || segment.delivery.pickedUpAt)?.toISOString(),
          });
        }

        if (segment.status === "SHIPPED") {
          steps.push({
            label: "In Transit",
            done: true,
          });
        }

        if (segment.status === "DELIVERED" && (segment.deliveredAt || segment.delivery?.deliveredAt)) {
          steps.push({
            label: "Delivered",
            done: true,
            date: (segment.deliveredAt || segment.delivery.deliveredAt)?.toISOString(),
          });
        }
      }

      if (order.fulfillmentType === "PICKUP") {
        if (segment.status === "CONFIRMED" || segment.status === "DELIVERED") {
          steps.push({
            label: "Ready for Pickup",
            done: segment.status === "CONFIRMED" || segment.status === "DELIVERED",
          });
        }
        if (segment.status === "DELIVERED") {
          steps.push({
            label: "Picked Up",
            done: true,
            date: segment.updatedAt?.toISOString(),
          });
        }
      }

      if (segment.status === "CANCELLED") {
        steps.push({
          label: "Cancelled",
          done: true,
          date: segment.updatedAt?.toISOString(),
        });
      }
    }

    return {
      farmerId,
      farmerName,
      farmName,
      steps,
    };
  };

  const farmerGroups: FarmerGroup[] = [];
  
  if (order.farmerSegments && order.farmerSegments.length > 0) {
    for (const segment of order.farmerSegments) {
      const farmer = farmerMap.get(segment.farmerProfileId);
      if (!farmer) continue;

      const farmerItems = transformedItems.filter(item => item.farmerId === segment.farmerProfileId);
      const subtotal = farmerItems.reduce((sum, item) => sum + (item.priceAtPurchase * item.quantity), 0);
      const payment = farmerPayments.find(fp => fp.farmerId === segment.farmerProfileId) || null;
      const timeline = buildFarmerTimeline(segment, payment, farmer.id, farmer.name, farmer.farm);

      const deliveryRider = segment.delivery?.rider?.user;

      farmerGroups.push({
        farmer,
        items: farmerItems,
        subtotal,
        payment,
        timeline,
        segment: {
          id: segment.id,
          status: segment.status.toLowerCase(),
          deliveryStatus: segment.deliveryStatus?.toLowerCase() || null,
          riderType: segment.riderType?.toLowerCase() || null,
          externalRiderName: segment.externalRiderName || null,
          externalCompany: segment.externalCompany || null,
          externalPhone: segment.externalPhone || null,
          assignedAt: segment.assignedAt?.toISOString() || null,
          pickedUpAt: segment.pickedUpAt?.toISOString() || null,
          deliveredAt: segment.deliveredAt?.toISOString() || null,
        },
        delivery: segment.delivery ? {
          id: segment.delivery.id,
          status: segment.delivery.status.toLowerCase(),
          riderType: segment.delivery.riderType.toLowerCase(),
          externalRiderName: segment.delivery.externalRiderName || null,
          externalCompany: segment.delivery.externalCompany || null,
          externalPhone: segment.delivery.externalPhone || null,
          assignedAt: segment.delivery.assignedAt?.toISOString() || null,
          pickedUpAt: segment.delivery.pickedUpAt?.toISOString() || null,
          deliveredAt: segment.delivery.deliveredAt?.toISOString() || null,
          rider: deliveryRider ? {
            id: segment.delivery.rider?.id || "",
            name: deliveryRider.fullName || "Unknown",
            avatar: deliveryRider.avatar || null,
            phone: deliveryRider.phone || "",
            vehicle: segment.delivery.rider?.vehicleType || "",
            vehiclePlate: segment.delivery.rider?.vehiclePlateNumber || "",
          } : null,
        } : null,
        rider: segment.rider?.user ? {
          id: segment.rider.id,
          name: segment.rider.user.fullName || "Unknown",
          avatar: segment.rider.user.avatar || null,
          phone: segment.rider.user.phone || "",
        } : null,
      });
    }
  } else {
    farmerMap.forEach((farmer, farmerId) => {
      const farmerItems = transformedItems.filter(item => item.farmerId === farmerId);
      const subtotal = farmerItems.reduce((sum, item) => sum + (item.priceAtPurchase * item.quantity), 0);
      const payment = farmerPayments.find(fp => fp.farmerId === farmerId) || null;
      const timeline = buildFarmerTimeline(null, payment, farmerId, farmer.name, farmer.farm);

      farmerGroups.push({
        farmer,
        items: farmerItems,
        subtotal,
        payment,
        timeline,
        segment: null,
        delivery: null,
        rider: null,
      });
    });
  }

  const primaryFarmer = farmerGroups.length > 0
    ? farmerGroups.reduce((max, fg) => fg.items.length > max.items.length ? fg : max).farmer
    : {
        id: "",
        name: "Unknown",
        avatar: null,
        farm: "Unknown Farm",
        phone: "",
        location: "",
        region: "",
      };

  const subtotal = transformedItems.reduce(
    (sum, item) => sum + item.priceAtPurchase * item.quantity,
    0
  );
  const deliveryFee = order.totalAmount - subtotal;

  const timeline = buildOrderTimeline(order);

  return {
    id: order.id,
    orderNumber: order.id,
    buyer: {
      id: buyerUser?.id || "",
      name: order.contactName || buyerUser?.fullName || "Unknown",
      avatar: buyerUser?.avatar || null,
      email: buyerUser?.email || "",
      phone: order.contactPhone || buyerUser?.phone || "",
    },
    farmer: primaryFarmer,
    farmers: Array.from(farmerMap.values()),
    farmerGroups,
    farmerPayments,
    items: transformedItems,
    subtotal,
    deliveryFee: deliveryFee > 0 ? deliveryFee : 0,
    total: order.totalAmount,
    status: order.overallStatus?.toLowerCase() || order.status?.toLowerCase() || "pending",
    payment: order.paymentStatus.toLowerCase(),
    paymentMethod: "Mobile Money (MoMo)",
    paymentReference: order.id,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    fulfillmentType: order.fulfillmentType.toLowerCase(),
    deliveryAddress: {
      label: order.fulfillmentType === "DELIVERY" ? "Delivery" : "Pickup",
      address: order.deliveryAddress || "",
      region: order.deliveryRegion || "",
      city: order.deliveryCity || "",
    },
    note: order.notes || "",
    timeline,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

function buildOrderTimeline(order: any) {
  const timeline = [];

  timeline.push({
    label: "Order Placed",
    date: order.createdAt.toISOString(),
    completed: true,
  });

  if (order.paymentStatus === "PAID" && order.paidAt) {
    timeline.push({
      label: "Payment Confirmed",
      date: order.paidAt.toISOString(),
      completed: true,
    });
  } else if (order.paymentStatus === "PENDING") {
    timeline.push({
      label: "Payment Pending",
      date: "",
      completed: false,
    });
  } else if (order.paymentStatus === "FAILED") {
    timeline.push({
      label: "Payment Failed",
      date: "",
      completed: true,
    });
  }

  const overallStatus = order.overallStatus || order.status;

  if (overallStatus === "CONFIRMED" || overallStatus === "SHIPPED" || overallStatus === "DELIVERED") {
    timeline.push({
      label: "Order Confirmed",
      date: order.updatedAt.toISOString(),
      completed: true,
    });
  }

  const anySegmentWithRider = order.farmerSegments?.some((s: any) => s.assignedAt || s.delivery?.assignedAt);
  if (anySegmentWithRider) {
    const earliestAssignment = order.farmerSegments
      .map((s: any) => s.assignedAt || s.delivery?.assignedAt)
      .filter(Boolean)
      .sort()[0];
    
    timeline.push({
      label: "Rider Assigned",
      date: earliestAssignment?.toISOString() || "",
      completed: true,
    });
  }

  const anySegmentPickedUp = order.farmerSegments?.some((s: any) => s.pickedUpAt || s.delivery?.pickedUpAt);
  if (anySegmentPickedUp) {
    const earliestPickup = order.farmerSegments
      .map((s: any) => s.pickedUpAt || s.delivery?.pickedUpAt)
      .filter(Boolean)
      .sort()[0];

    timeline.push({
      label: "Picked Up",
      date: earliestPickup?.toISOString() || "",
      completed: true,
    });
  }

  if (overallStatus === "SHIPPED") {
    timeline.push({
      label: "In Transit",
      date: order.updatedAt.toISOString(),
      completed: true,
    });
  }

  const anySegmentDelivered = order.farmerSegments?.some((s: any) => 
    s.status === "DELIVERED" && (s.deliveredAt || s.delivery?.deliveredAt)
  );
  
  if (overallStatus === "DELIVERED" && anySegmentDelivered) {
    const latestDelivery = order.farmerSegments
      .filter((s: any) => s.status === "DELIVERED")
      .map((s: any) => s.deliveredAt || s.delivery?.deliveredAt)
      .filter(Boolean)
      .sort()
      .reverse()[0];

    timeline.push({
      label: "Delivered",
      date: latestDelivery?.toISOString() || order.updatedAt.toISOString(),
      completed: true,
    });
  }

  if (overallStatus === "CANCELLED") {
    timeline.push({
      label: "Cancelled",
      date: order.updatedAt.toISOString(),
      completed: true,
    });
  }

  return timeline;
}