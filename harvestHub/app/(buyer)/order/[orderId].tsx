/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */

import { getOrder, TimelineStep } from "@/api/orders";
import {
  getReviewableItems,
  submitProductReview,
  submitRiderReview,
} from "@/api/review";
import ReviewModal from "@/components/common/ReviewModal";
import StarRating from "@/components/common/StarRating";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface OrderItem {
  id: string;
  quantity: number;
  priceAtPurchase: number;
  product: {
    id: string;
    name: string;
    images: string[];
    unit: string;
    farmerProfileId: string;
  };
}

interface FarmerPaymentInfo {
  id: string;
  farmerId: string;
  farmerName: string;
  farmName: string;
  amount: number;
  paymentStatus: string;
  paidAt?: string;
}

interface FarmerGroup {
  segment: {
    id: string;
    status: string;
    deliveryStatus: string | null;
    totalAmount: number;
  };
  farmer: {
    id: string;
    name: string;
    avatar: string | null;
    farm: string;
    phone: string;
    location: string;
    userId?: string;
  };
  items: {
    id: string;
    productId: string;
    name: string;
    image: string;
    quantity: number;
    unit: string;
    priceAtPurchase: number;
  }[];
  subtotal: number;
  rider: {
    id: string;
    name: string;
    avatar: string | null;
    phone: string;
  } | null;
  delivery: {
    id: string;
    status: string;
    riderType: "IN_APP" | "EXTERNAL" | "in_app" | "external" | string;
    externalRiderName: string | null;
    externalCompany: string | null;
    externalPhone: string | null;
    assignedAt: string | null;
    pickedUpAt: string | null;
    deliveredAt: string | null;
    rider: {
      id: string;
      userId: string;

      avatar: string | null;
      phone: string;

      vehicleType: string;
      vehiclePlateNumber: string;
      user: {
        id: string;
        fullName: string;
      };
    } | null;
  } | null;
  payment: {
    id: string;
    amount: number;
    paymentStatus: string;
    paidAt: string | null;
  } | null;
  timeline: TimelineStep[];
}

interface RiderUser {
  id: string;
  fullName: string;
  phone: string;
  avatar?: string;
}

interface RiderProfile {
  id: string;
  userId: string;
  user: RiderUser;
  vehicleType: string;
  vehiclePlateNumber?: string;
  rating: number;
  totalDeliveries: number;
}

interface DeliveryInfo {
  id: string;
  status: string;
  riderType?: "IN_APP" | "EXTERNAL";
  riderId?: string;
  externalRiderName?: string;
  externalCompany?: string;
  externalPhone?: string;
  assignedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  rider?: RiderProfile;
}

interface ReviewInfo {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

interface ReviewableItem {
  orderItemId: string;
  product: {
    id: string;
    name: string;
    images: string[];
    unit: string;
    farmerProfile: {
      farmName: string;
    };
  };
  quantity: number;
  priceAtPurchase: number;
  isReviewed: boolean;
  review: ReviewInfo | null;
}

interface ReviewableRider {
  riderId: string;
  riderName: string;
  riderAvatar?: string;
  isReviewed: boolean;
  review: ReviewInfo | null;
}

interface ReviewableData {
  orderId: string;
  canReview: boolean;
  orderStatus: string;
  items: ReviewableItem[];
  rider: ReviewableRider | null;
}

interface OrderDetail {
  id: string;
  totalAmount: number;
  overallStatus: string;
  fulfillmentType: string;
  contactName: string;
  contactPhone: string;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryRegion?: string;
  deliveryPhone?: string;
  pickupNote?: string;
  paymentStatus: string;
  paymentReference?: string;
  notes?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt?: string;
  items: OrderItem[];
  farmerGroups: FarmerGroup[];
  farmerPayments?: FarmerPaymentInfo[];
  delivery?: DeliveryInfo;
}

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    color: string;
    bg: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  PENDING: {
    label: "Pending",
    color: "#F59E0B",
    bg: "#FFFBEB",
    icon: "time-outline",
  },
  CONFIRMED: {
    label: "Confirmed",
    color: "#3B82F6",
    bg: "#EFF6FF",
    icon: "checkmark-circle-outline",
  },
  READY: {
    label: "Ready",
    color: "#8B5CF6",
    bg: "#F5F3FF",
    icon: "cube-outline",
  },
  SHIPPED: {
    label: "Shipped",
    color: "#6366F1",
    bg: "#EEF2FF",
    icon: "car-outline",
  },
  DELIVERED: {
    label: "Delivered",
    color: "#10B981",
    bg: "#ECFDF5",
    icon: "checkmark-done-circle-outline",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "#EF4444",
    bg: "#FEF2F2",
    icon: "close-circle-outline",
  },
};

const DELIVERY_STATUS_CONFIG: Record<
  string,
  {
    label: string;
    color: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  PENDING: {
    label: "Pending Assignment",
    color: "#F59E0B",
    icon: "time-outline",
  },
  ACCEPTED: {
    label: "Rider Assigned",
    color: "#3B82F6",
    icon: "person-outline",
  },
  PICKING_UP: {
    label: "Rider Picking Up",
    color: "#8B5CF6",
    icon: "walk-outline",
  },
  PICKED_UP: { label: "Picked Up", color: "#6366F1", icon: "cube-outline" },
  IN_TRANSIT: {
    label: "On the Way",
    color: "#3B82F6",
    icon: "bicycle-outline",
  },
  DELIVERED: {
    label: "Delivered",
    color: "#10B981",
    icon: "checkmark-done-circle-outline",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "#EF4444",
    icon: "close-circle-outline",
  },
};

const PAYMENT_STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bg: string }
> = {
  UNPAID: { label: "Unpaid", color: "#EF4444", bg: "#FEF2F2" },
  PENDING: { label: "Processing", color: "#F59E0B", bg: "#FFFBEB" },
  PAID: { label: "Paid", color: "#10B981", bg: "#ECFDF5" },
  FAILED: { label: "Failed", color: "#EF4444", bg: "#FEF2F2" },
  REFUNDED: { label: "Refunded", color: "#6366F1", bg: "#F5F3FF" },
};

const POLL_INTERVAL = 15_000;

function formatRegion(region: string): string {
  return region.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatUnit(unit: string | undefined | null): string {
  if (!unit) return "";
  const map: Record<string, string> = {
    KG: "kg",
    G: "g",
    BUNCH: "bunch",
    BUNDLE: "bundle",
    PIECE: "piece",
    DOZEN: "dozen",
    CRATE: "crate",
    BAG: "bag",
    BASKET: "basket",
    LITRE: "litre",
    BOTTLE: "bottle",
    TUBER: "tuber",
    BOWL: "bowl",
    OLONKA: "olonka",
  };
  return map[unit] ?? unit.toLowerCase();
}
function getOverallProgress(farmerGroups: FarmerGroup[]): {
  label: string;
  percentage: number;
} {
  if (!farmerGroups?.length) return { label: "Processing", percentage: 0 };

  const statusWeights: Record<string, number> = {
    pending: 0,
    confirmed: 25,
    ready: 50,
    shipped: 75,
    delivered: 100,
    cancelled: 0,
  };

  const totalProgress = farmerGroups.reduce((sum: number, fg: FarmerGroup) => {
    const status = (fg.segment?.status || "pending").toLowerCase();
    return sum + (statusWeights[status] || 0);
  }, 0);

  const avgProgress = totalProgress / farmerGroups.length;

  if (avgProgress === 100) return { label: "All Delivered", percentage: 100 };
  if (avgProgress >= 75) return { label: "Shipping", percentage: avgProgress };
  if (avgProgress >= 50)
    return { label: "Ready for Pickup", percentage: avgProgress };
  if (avgProgress >= 25) return { label: "Confirmed", percentage: avgProgress };
  return { label: "Processing", percentage: avgProgress };
}

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedFarmers, setExpandedFarmers] = useState<Set<string>>(
    new Set(),
  );

  const [reviewableData, setReviewableData] = useState<ReviewableData | null>(
    null,
  );
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [riderReviewModalVisible, setRiderReviewModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ReviewableItem | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef(AppState.currentState);

  const fetchOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      setError(null);
      const response = await getOrder(orderId);
      if (response.success) {
        const orderData = response.data as unknown as OrderDetail;

        setOrder(orderData);

        const farmerGroups = orderData.farmerGroups || [];
        setExpandedFarmers(
          new Set(
            farmerGroups
              .map((fg: FarmerGroup) => fg.farmer?.id)
              .filter((id): id is string => !!id),
          ),
        );
      } else {
        setError("Order not found");
      }
    } catch {
      setError("Failed to load order");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [orderId]);

  const fetchReviewableItems = useCallback(async () => {
    if (!orderId) return;
    try {
      setReviewsLoading(true);
      const response = await getReviewableItems(orderId);
      if (response.success) {
        setReviewableData(response.data);
      }
    } catch {
    } finally {
      setReviewsLoading(false);
    }
  }, [orderId]);

  const silentFetch = useCallback(async () => {
    if (!orderId) return;
    try {
      const response = await getOrder(orderId);
      if (response.success) {
        setOrder(response.data as unknown as OrderDetail);
      }
    } catch {}
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (order?.overallStatus === "DELIVERED") {
      fetchReviewableItems();
    }
  }, [order?.overallStatus, fetchReviewableItems]);

  useEffect(() => {
    if (!orderId) return;
    const shouldPoll =
      order && !["DELIVERED", "CANCELLED"].includes(order.overallStatus);
    if (shouldPoll) {
      pollRef.current = setInterval(() => silentFetch(), POLL_INTERVAL);
    }
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [orderId, order?.overallStatus, silentFetch]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        silentFetch();
        if (order?.overallStatus === "DELIVERED") {
          fetchReviewableItems();
        }
      }
      appStateRef.current = nextAppState;
    });
    return () => subscription.remove();
  }, [silentFetch, order?.overallStatus, fetchReviewableItems]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrder();
    if (order?.overallStatus === "DELIVERED") {
      fetchReviewableItems();
    }
  };

  const toggleFarmerExpanded = (farmerId: string) => {
    setExpandedFarmers((prev) => {
      const next = new Set(prev);
      if (next.has(farmerId)) {
        next.delete(farmerId);
      } else {
        next.add(farmerId);
      }
      return next;
    });
  };

  const handleProductReview = (item: ReviewableItem) => {
    setSelectedItem(item);
    setReviewModalVisible(true);
  };

  const handleSubmitProductReview = async (
    rating: number,
    comment?: string,
  ) => {
    if (!selectedItem || !orderId) return;
    await submitProductReview(orderId, selectedItem.orderItemId, {
      rating,
      comment,
    });
    await fetchReviewableItems();
    Alert.alert("Thank You!", "Your review has been submitted successfully.");
  };

  const handleSubmitRiderReview = async (rating: number, comment?: string) => {
    if (!orderId) return;
    await submitRiderReview(orderId, { rating, comment });
    await fetchReviewableItems();
    Alert.alert("Thank You!", "Your rider review has been submitted.");
  };

  const callPhone = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/\s/g, "")}`);
  };

  const messageFarmer = (farmerUserId: string) => {
    router.push(`/(buyer)/chat/${farmerUserId}` as any);
  };

  const messageRider = (riderUserId: string) => {
    router.push(`/(buyer)/chat/${riderUserId}` as any);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading order...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.errorContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={64}
            color={COLORS.gray[300]}
          />
          <Text style={styles.errorTitle}>{error ?? "Order not found"}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchOrder}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusConfig =
    STATUS_CONFIG[order.overallStatus || "PENDING"] ?? STATUS_CONFIG.PENDING;
  const paymentConfig =
    PAYMENT_STATUS_CONFIG[order.paymentStatus || "UNPAID"] ??
    PAYMENT_STATUS_CONFIG.UNPAID;

  const isDelivered = order.overallStatus === "DELIVERED";
  const farmerGroups = order.farmerGroups || [];
  const isMultiFarmer = farmerGroups.length > 1;

  const calculateProgress = () => {
    if (!farmerGroups.length) return { label: "Processing", percentage: 0 };

    const statusWeights: Record<string, number> = {
      pending: 0,
      confirmed: 25,
      shipped: 75,
      delivered: 100,
      cancelled: 0,
    };

    const totalProgress = farmerGroups.reduce(
      (sum: number, group: FarmerGroup) => {
        const status = (group.segment?.status || "pending").toLowerCase();
        return sum + (statusWeights[status] || 0);
      },
      0,
    );

    const avgProgress = totalProgress / farmerGroups.length;

    if (avgProgress === 100) return { label: "All Delivered", percentage: 100 };
    if (avgProgress >= 75)
      return { label: "Shipping", percentage: avgProgress };
    if (avgProgress >= 25)
      return { label: "Confirmed", percentage: avgProgress };
    return { label: "Processing", percentage: avgProgress };
  };

  const overallProgress = calculateProgress();

  const subtotal = farmerGroups.reduce((sum: number, group: FarmerGroup) => {
    return sum + (group.subtotal || 0);
  }, 0);

  const delivery = order.delivery;
  const hasMainDelivery = !!delivery;

  const unreviewedItems =
    reviewableData?.items?.filter((item) => !item.isReviewed) ?? [];
  const reviewedItems =
    reviewableData?.items?.filter((item) => item.isReviewed) ?? [];
  const canReviewRider =
    reviewableData?.rider &&
    !reviewableData.rider.isReviewed &&
    delivery?.riderType === "IN_APP";
  const hasRiderReview =
    reviewableData?.rider?.isReviewed && delivery?.riderType === "IN_APP";
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.statusCard}>
          <View style={styles.orderIdRow}>
            <View>
              <Text style={styles.orderIdLabel}>Order</Text>
              <Text style={styles.orderIdValue}>{order.id}</Text>
            </View>
            <View
              style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}
            >
              <Ionicons
                name={statusConfig.icon}
                size={16}
                color={statusConfig.color}
              />
              <Text
                style={[styles.statusBadgeText, { color: statusConfig.color }]}
              >
                {statusConfig.label}
              </Text>
            </View>
          </View>

          <View style={styles.statusDivider} />

          <View style={styles.statusMeta}>
            <View style={styles.statusMetaItem}>
              <Ionicons
                name="calendar-outline"
                size={14}
                color={COLORS.gray[400]}
              />
              <Text style={styles.statusMetaText}>
                {formatDate(order.createdAt)}
              </Text>
            </View>
            <View style={styles.statusMetaItem}>
              <Ionicons
                name="card-outline"
                size={14}
                color={paymentConfig.color}
              />
              <Text
                style={[
                  styles.statusMetaText,
                  { color: paymentConfig.color, fontWeight: "600" },
                ]}
              >
                {paymentConfig.label}
              </Text>
            </View>
          </View>

          {isMultiFarmer && (
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Ionicons
                  name="people-outline"
                  size={14}
                  color={COLORS.primary}
                />
                <Text style={styles.multiFarmerText}>
                  {farmerGroups.length} farmers • {overallProgress.label}
                </Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${overallProgress.percentage}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressLabel}>
                {Math.round(overallProgress.percentage)}% complete
              </Text>
            </View>
          )}
        </View>
        {farmerGroups.map((group: FarmerGroup) => {
          const farmerId = group.farmer?.id || `group-${Math.random()}`;
          const isExpanded = expandedFarmers.has(farmerId);
          const segmentStatus = (
            group.segment?.status || "PENDING"
          ).toUpperCase();
          const segmentConfig =
            STATUS_CONFIG[segmentStatus] ?? STATUS_CONFIG.PENDING;

          return (
            <View key={group.segment?.id || farmerId} style={styles.card}>
              <TouchableOpacity
                style={styles.farmerHeader}
                onPress={() => toggleFarmerExpanded(group.farmer.id)}
                activeOpacity={0.7}
              >
                <View style={styles.farmerAvatar}>
                  {group.farmer.avatar ? (
                    <Image
                      source={{ uri: group.farmer.avatar }}
                      style={styles.farmerAvatarImage}
                    />
                  ) : (
                    <Ionicons
                      name="storefront"
                      size={18}
                      color={COLORS.gray[400]}
                    />
                  )}
                </View>

                <View style={styles.farmerInfo}>
                  <Text style={styles.farmerName}>{group.farmer.farm}</Text>
                  <Text style={styles.farmerLocation}>
                    {group.farmer.location}
                  </Text>
                  <View style={styles.farmerMeta}>
                    <Text style={styles.farmerItemCount}>
                      {group.items.length} item
                      {group.items.length !== 1 ? "s" : ""} • GH₵{" "}
                      {group.subtotal.toFixed(2)}
                    </Text>
                  </View>
                </View>

                <View style={styles.farmerActions}>
                  <View
                    style={[
                      styles.farmerStatusBadge,
                      { backgroundColor: segmentConfig.bg },
                    ]}
                  >
                    <Ionicons
                      name={segmentConfig.icon}
                      size={12}
                      color={segmentConfig.color}
                    />
                    <Text
                      style={[
                        styles.farmerStatusText,
                        { color: segmentConfig.color },
                      ]}
                    >
                      {segmentConfig.label}
                    </Text>
                  </View>
                  <Ionicons
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={18}
                    color={COLORS.gray[400]}
                  />
                </View>
              </TouchableOpacity>

              {isExpanded && (
                <View style={styles.farmerExpandedContent}>
                  <View style={styles.farmerItems}>
                    {group.items.map((item: any, itemIdx: number) => {
                      const productName =
                        item.name || item.product?.name || "Product";
                      const productImage =
                        item.image ||
                        item.product?.images?.[0] ||
                        "https://via.placeholder.com/100";
                      const productUnit = item.unit || item.product?.unit;
                      const productId =
                        item.productId || item.product?.id || item.id;
                      const price = item.priceAtPurchase || 0;
                      const qty = item.quantity || 0;

                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={[
                            styles.orderItem,
                            itemIdx === group.items.length - 1 &&
                              styles.orderItemLast,
                          ]}
                          onPress={() =>
                            router.push(`/(buyer)/product/${productId}`)
                          }
                          activeOpacity={0.7}
                        >
                          <Image
                            source={{ uri: productImage }}
                            style={styles.orderItemImage}
                          />
                          <View style={styles.orderItemInfo}>
                            <Text
                              style={styles.orderItemName}
                              numberOfLines={2}
                            >
                              {productName}
                            </Text>
                            <Text style={styles.orderItemQty}>
                              {qty} × GH₵ {price.toFixed(2)}
                              {productUnit ? (
                                <Text style={styles.orderItemUnit}>
                                  {" "}
                                  / {formatUnit(productUnit)}
                                </Text>
                              ) : null}
                            </Text>
                          </View>
                          <Text style={styles.orderItemTotal}>
                            GH₵ {(price * qty).toFixed(2)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {group.payment && (
                    <View style={styles.farmerPaymentRow}>
                      <Ionicons
                        name="card-outline"
                        size={14}
                        color={COLORS.gray[400]}
                      />
                      <Text style={styles.farmerPaymentLabel}>
                        Farmer Payment:
                      </Text>
                      <View
                        style={[
                          styles.farmerPaymentBadge,
                          {
                            backgroundColor:
                              PAYMENT_STATUS_CONFIG[
                                group.payment.paymentStatus.toUpperCase()
                              ]?.bg || "#F3F4F6",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.farmerPaymentText,
                            {
                              color:
                                PAYMENT_STATUS_CONFIG[
                                  group.payment.paymentStatus.toUpperCase()
                                ]?.color || COLORS.gray[600],
                            },
                          ]}
                        >
                          {PAYMENT_STATUS_CONFIG[
                            group.payment.paymentStatus.toUpperCase()
                          ]?.label || group.payment.paymentStatus}
                        </Text>
                      </View>
                    </View>
                  )}

                  {group.delivery && (
                    <View style={styles.farmerDeliverySection}>
                      <View style={styles.farmerDeliveryHeader}>
                        <Ionicons
                          name="bicycle-outline"
                          size={16}
                          color={COLORS.primary}
                        />
                        <Text style={styles.farmerDeliveryTitle}>
                          Delivery Status
                        </Text>
                        <View
                          style={[
                            styles.deliveryStatusChip,
                            {
                              backgroundColor:
                                (DELIVERY_STATUS_CONFIG[
                                  group.delivery.status?.toUpperCase()
                                ]?.color || "#F59E0B") + "15",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.deliveryStatusChipText,
                              {
                                color:
                                  DELIVERY_STATUS_CONFIG[
                                    group.delivery.status?.toUpperCase()
                                  ]?.color || "#F59E0B",
                              },
                            ]}
                          >
                            {DELIVERY_STATUS_CONFIG[
                              group.delivery.status?.toUpperCase()
                            ]?.label || "Pending"}
                          </Text>
                        </View>
                      </View>

                      {group.delivery?.riderType?.toUpperCase() === "IN_APP" &&
                        group.delivery.rider && (
                          <View style={styles.riderCard}>
                            <View style={styles.riderAvatar}>
                              {group.delivery.rider.avatar ? (
                                <Image
                                  source={{ uri: group.delivery.rider.avatar }}
                                  style={styles.riderAvatarImage}
                                />
                              ) : (
                                <Ionicons
                                  name="person"
                                  size={18}
                                  color={COLORS.gray[400]}
                                />
                              )}
                            </View>
                            <View style={styles.riderInfo}>
                              <Text style={styles.riderName}>
                                {group.delivery.rider.user.fullName}
                              </Text>
                              {group.delivery.rider.vehicleType && (
                                <Text style={styles.riderStat}>
                                  {group.delivery.rider.vehicleType}
                                  {group.delivery.rider.vehiclePlateNumber &&
                                    ` • ${group.delivery.rider.vehiclePlateNumber}`}
                                </Text>
                              )}
                            </View>
                            {group.segment?.status.toLowerCase() !==
                              "delivered" && (
                              <View style={styles.riderContactActions}>
                                <TouchableOpacity
                                  style={styles.riderCallBtn}
                                  onPress={() =>
                                    callPhone(group.delivery!.rider!.phone)
                                  }
                                >
                                  <Ionicons
                                    name="call-outline"
                                    size={16}
                                    color={COLORS.primary}
                                  />
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={styles.riderMessageBtn}
                                  onPress={() => {
                                    const riderUserId =
                                      group.delivery?.rider?.userId;
                                    if (riderUserId) {
                                      messageRider(riderUserId);
                                    } else {
                                      Alert.alert(
                                        "Error",
                                        "Unable to message rider at this time",
                                      );
                                    }
                                  }}
                                >
                                  <Ionicons
                                    name="chatbubble-outline"
                                    size={16}
                                    color={COLORS.white}
                                  />
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        )}

                      {group.delivery &&
                        !group.delivery.rider &&
                        !group.delivery.externalRiderName &&
                        group.delivery.status?.toUpperCase() === "PENDING" &&
                        !["DELIVERED", "CANCELLED"].includes(
                          group.segment?.status?.toUpperCase() || "",
                        ) && (
                          <View style={styles.noRiderBox}>
                            <Ionicons
                              name="bicycle-outline"
                              size={24}
                              color={COLORS.gray[300]}
                            />
                            <Text style={styles.noRiderText}>
                              A delivery rider will be assigned soon
                            </Text>
                          </View>
                        )}

                      {group.delivery.riderType?.toUpperCase() === "EXTERNAL" &&
                        group.delivery.externalRiderName && (
                          <View style={styles.riderCard}>
                            <View
                              style={[
                                styles.riderAvatar,
                                styles.externalRiderAvatar,
                              ]}
                            >
                              <Ionicons
                                name="car-outline"
                                size={18}
                                color="#F59E0B"
                              />
                            </View>
                            <View style={styles.riderInfo}>
                              <Text style={styles.riderName}>
                                {group.delivery.externalRiderName}
                              </Text>
                              {group.delivery.externalCompany && (
                                <Text style={styles.riderStat}>
                                  {group.delivery.externalCompany}
                                </Text>
                              )}
                              <View style={styles.externalBadge}>
                                <Text style={styles.externalBadgeText}>
                                  External Rider
                                </Text>
                              </View>
                            </View>
                            {group.delivery.externalPhone &&
                              group.segment?.status?.toLowerCase() !==
                                "delivered" && (
                                <TouchableOpacity
                                  style={styles.riderCallBtn}
                                  onPress={() =>
                                    callPhone(group.delivery!.externalPhone!)
                                  }
                                >
                                  <Ionicons
                                    name="call-outline"
                                    size={16}
                                    color={COLORS.primary}
                                  />
                                </TouchableOpacity>
                              )}
                          </View>
                        )}

                      {!group.delivery.rider &&
                        !group.delivery.externalRiderName &&
                        group.delivery.status?.toUpperCase() === "PENDING" &&
                        !["DELIVERED", "CANCELLED"].includes(
                          group.segment?.status?.toUpperCase() || "",
                        ) && (
                          <View style={styles.noRiderBox}>
                            <Ionicons
                              name="bicycle-outline"
                              size={24}
                              color={COLORS.gray[300]}
                            />
                            <Text style={styles.noRiderText}>
                              A delivery rider will be assigned soon.
                              You&apos;ll be notified once assigned.
                            </Text>
                          </View>
                        )}
                    </View>
                  )}

                  {group.timeline && group.timeline.length > 0 && (
                    <View style={styles.timelineContainer}>
                      <Text style={styles.timelineTitle}>Progress</Text>
                      {group.timeline.map((step: TimelineStep, idx: number) => (
                        <View key={idx} style={styles.timelineStep}>
                          <View style={styles.timelineIndicator}>
                            <View
                              style={[
                                styles.timelineDot,
                                step.done && styles.timelineDotDone,
                              ]}
                            >
                              {step.done ? (
                                <Ionicons
                                  name="checkmark"
                                  size={10}
                                  color={COLORS.white}
                                />
                              ) : (
                                <View style={styles.timelineDotInner} />
                              )}
                            </View>
                            {idx < group.timeline.length - 1 && (
                              <View
                                style={[
                                  styles.timelineLine,
                                  step.done && styles.timelineLineDone,
                                ]}
                              />
                            )}
                          </View>
                          <View style={styles.timelineContent}>
                            <Text
                              style={[
                                styles.timelineLabel,
                                step.done && styles.timelineLabelDone,
                              ]}
                            >
                              {step.label}
                            </Text>
                            {step.date && (
                              <Text style={styles.timelineDate}>
                                {formatDate(step.date)}
                              </Text>
                            )}
                          </View>
                        </View>
                      ))}
                    </View>
                  )}

                  {group.farmer.userId &&
                    group.segment?.status.toLowerCase() !== "delivered" &&
                    group.segment?.status.toLowerCase() !== "cancelled" && (
                      <View style={styles.farmerContactRow}>
                        <TouchableOpacity
                          style={styles.contactFarmerBtn}
                          onPress={() => messageFarmer(group.farmer.userId!)}
                        >
                          <Ionicons
                            name="chatbubble-outline"
                            size={16}
                            color={COLORS.primary}
                          />
                          <Text style={styles.contactFarmerBtnText}>
                            Message Farmer
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                </View>
              )}
            </View>
          );
        })}

        {order.fulfillmentType === "DELIVERY" &&
          hasMainDelivery &&
          !isMultiFarmer && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="bicycle" size={20} color={COLORS.primary} />
                <Text style={styles.cardTitle}>Delivery Tracking</Text>
                {delivery && (
                  <View
                    style={[
                      styles.deliveryStatusChip,
                      {
                        backgroundColor:
                          (DELIVERY_STATUS_CONFIG[delivery.status]?.color ||
                            "#F59E0B") + "15",
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        DELIVERY_STATUS_CONFIG[delivery.status]?.icon ||
                        "time-outline"
                      }
                      size={12}
                      color={
                        DELIVERY_STATUS_CONFIG[delivery.status]?.color ||
                        "#F59E0B"
                      }
                    />
                    <Text
                      style={[
                        styles.deliveryStatusChipText,
                        {
                          color:
                            DELIVERY_STATUS_CONFIG[delivery.status]?.color ||
                            "#F59E0B",
                        },
                      ]}
                    >
                      {DELIVERY_STATUS_CONFIG[delivery.status]?.label ||
                        "Pending"}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.cardBody}>
                {delivery?.rider && (
                  <>
                    <View style={styles.riderCard}>
                      <View style={styles.riderAvatar}>
                        {delivery.rider.user.avatar ? (
                          <Image
                            source={{ uri: delivery.rider.user.avatar }}
                            style={styles.riderAvatarImage}
                          />
                        ) : (
                          <Ionicons
                            name="person"
                            size={22}
                            color={COLORS.gray[400]}
                          />
                        )}
                      </View>
                      <View style={styles.riderInfo}>
                        <Text style={styles.riderName}>
                          {delivery.rider.user.fullName}
                        </Text>
                        <View style={styles.riderStatsRow}>
                          <Ionicons name="star" size={12} color="#F59E0B" />
                          <Text style={styles.riderStat}>
                            {delivery.rider.rating.toFixed(1)}
                          </Text>
                          <Text style={styles.riderStatDivider}>•</Text>
                          <Text style={styles.riderDeliveries}>
                            {delivery.rider.totalDeliveries} deliveries
                          </Text>
                        </View>
                        <Text style={styles.riderVehicle}>
                          {delivery.rider.vehicleType}
                          {delivery.rider.vehiclePlateNumber
                            ? ` • ${delivery.rider.vehiclePlateNumber}`
                            : ""}
                        </Text>
                      </View>
                    </View>

                    {order.overallStatus !== "DELIVERED" && (
                      <View style={styles.riderActions}>
                        <TouchableOpacity
                          style={styles.riderActionBtn}
                          onPress={() => callPhone(delivery.rider!.user.phone)}
                        >
                          <Ionicons
                            name="call-outline"
                            size={18}
                            color={COLORS.primary}
                          />
                          <Text style={styles.riderActionBtnText}>Call</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.riderActionBtn,
                            styles.riderActionBtnFilled,
                          ]}
                          onPress={() => messageRider(delivery.rider!.userId)}
                        >
                          <Ionicons
                            name="chatbubble-outline"
                            size={18}
                            color={COLORS.white}
                          />
                          <Text style={styles.riderActionBtnTextFilled}>
                            Message
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </>
                )}

                {delivery?.riderType === "EXTERNAL" &&
                  delivery.externalRiderName && (
                    <>
                      <View style={styles.riderCard}>
                        <View
                          style={[
                            styles.riderAvatar,
                            { backgroundColor: "#FEF3C7" },
                          ]}
                        >
                          <Ionicons
                            name="car-outline"
                            size={22}
                            color="#F59E0B"
                          />
                        </View>
                        <View style={styles.riderInfo}>
                          <Text style={styles.riderName}>
                            {delivery.externalRiderName}
                          </Text>
                          {delivery.externalCompany && (
                            <Text style={styles.riderStat}>
                              {delivery.externalCompany}
                            </Text>
                          )}
                          <View style={styles.externalBadge}>
                            <Text style={styles.externalBadgeText}>
                              External Rider
                            </Text>
                          </View>
                        </View>
                      </View>
                      {delivery.externalPhone &&
                        order.overallStatus !== "DELIVERED" && (
                          <View style={styles.riderActions}>
                            <TouchableOpacity
                              style={[styles.riderActionBtn, { flex: 1 }]}
                              onPress={() => callPhone(delivery.externalPhone!)}
                            >
                              <Ionicons
                                name="call-outline"
                                size={18}
                                color={COLORS.primary}
                              />
                              <Text style={styles.riderActionBtnText}>
                                Call {delivery.externalRiderName}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                    </>
                  )}

                {!delivery?.rider &&
                  delivery?.riderType !== "EXTERNAL" &&
                  delivery?.status === "PENDING" &&
                  !["DELIVERED", "CANCELLED"].includes(order.overallStatus) && (
                    <View style={styles.noRiderBox}>
                      <Ionicons
                        name="bicycle-outline"
                        size={28}
                        color={COLORS.gray[300]}
                      />
                      <Text style={styles.noRiderText}>
                        A delivery rider will be assigned soon. You&apos;ll be
                        notified once a rider picks up your order.
                      </Text>
                    </View>
                  )}
              </View>
            </View>
          )}

        {isDelivered && reviewableData && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="star" size={20} color="#F59E0B" />
              <Text style={styles.cardTitle}>Rate Your Order</Text>
              {reviewsLoading && (
                <ActivityIndicator size="small" color={COLORS.primary} />
              )}
            </View>

            <View style={styles.cardBody}>
              {unreviewedItems.length > 0 && (
                <View style={styles.reviewSection}>
                  <Text style={styles.reviewSectionTitle}>
                    Rate your products
                  </Text>
                  <Text style={styles.reviewSectionSubtitle}>
                    {unreviewedItems.length} item
                    {unreviewedItems.length > 1 ? "s" : ""} awaiting your review
                  </Text>

                  {unreviewedItems.map((item) => (
                    <TouchableOpacity
                      key={item.orderItemId}
                      style={styles.reviewableItem}
                      onPress={() => handleProductReview(item)}
                      activeOpacity={0.7}
                    >
                      <Image
                        source={{
                          uri:
                            item.product.images[0] ??
                            "https://via.placeholder.com/60",
                        }}
                        style={styles.reviewableItemImage}
                      />
                      <View style={styles.reviewableItemInfo}>
                        <Text
                          style={styles.reviewableItemName}
                          numberOfLines={1}
                        >
                          {item.product.name}
                        </Text>
                        <Text style={styles.reviewableItemFarm}>
                          {item.product.farmerProfile.farmName}
                        </Text>
                        <View style={styles.tapToRateRow}>
                          <StarRating rating={0} size={16} />
                          <Text style={styles.tapToRateText}>Tap to rate</Text>
                        </View>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={COLORS.gray[300]}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {reviewedItems.length > 0 && (
                <View
                  style={[
                    styles.reviewSection,
                    unreviewedItems.length > 0 && { marginTop: SPACING.lg },
                  ]}
                >
                  <Text style={styles.reviewSectionTitle}>Your reviews</Text>
                  {reviewedItems.map((item) => (
                    <View key={item.orderItemId} style={styles.reviewedItem}>
                      <View style={styles.reviewedItemHeader}>
                        <Image
                          source={{
                            uri:
                              item.product.images[0] ??
                              "https://via.placeholder.com/40",
                          }}
                          style={styles.reviewedItemImage}
                        />
                        <View style={styles.reviewedItemInfo}>
                          <Text
                            style={styles.reviewedItemName}
                            numberOfLines={1}
                          >
                            {item.product.name}
                          </Text>
                          <StarRating
                            rating={item.review?.rating ?? 0}
                            size={14}
                          />
                        </View>
                        <View style={styles.reviewedBadge}>
                          <Ionicons
                            name="checkmark-circle"
                            size={14}
                            color="#10B981"
                          />
                          <Text style={styles.reviewedBadgeText}>Reviewed</Text>
                        </View>
                      </View>
                      {item.review?.comment && (
                        <Text style={styles.reviewComment}>
                          &ldquo;{item.review.comment}&rdquo;
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {canReviewRider && reviewableData.rider && (
                <View style={[styles.reviewSection, { marginTop: SPACING.lg }]}>
                  <Text style={styles.reviewSectionTitle}>
                    Rate your delivery rider
                  </Text>
                  <TouchableOpacity
                    style={styles.riderReviewCard}
                    onPress={() => setRiderReviewModalVisible(true)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.riderReviewAvatar}>
                      {reviewableData.rider.riderAvatar ? (
                        <Image
                          source={{ uri: reviewableData.rider.riderAvatar }}
                          style={styles.riderReviewAvatarImage}
                        />
                      ) : (
                        <Ionicons
                          name="person"
                          size={22}
                          color={COLORS.gray[400]}
                        />
                      )}
                    </View>
                    <View style={styles.riderReviewInfo}>
                      <Text style={styles.riderReviewName}>
                        {reviewableData.rider.riderName}
                      </Text>
                      <View style={styles.tapToRateRow}>
                        <StarRating rating={0} size={16} />
                        <Text style={styles.tapToRateText}>Tap to rate</Text>
                      </View>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={COLORS.gray[300]}
                    />
                  </TouchableOpacity>
                </View>
              )}

              {hasRiderReview && reviewableData?.rider?.review && (
                <View style={[styles.reviewSection, { marginTop: SPACING.lg }]}>
                  <Text style={styles.reviewSectionTitle}>
                    Your rider review
                  </Text>
                  <View style={styles.reviewedItem}>
                    <View style={styles.reviewedItemHeader}>
                      <View style={styles.riderReviewAvatar}>
                        {reviewableData.rider.riderAvatar ? (
                          <Image
                            source={{ uri: reviewableData.rider.riderAvatar }}
                            style={styles.riderReviewAvatarImage}
                          />
                        ) : (
                          <Ionicons
                            name="person"
                            size={18}
                            color={COLORS.gray[400]}
                          />
                        )}
                      </View>
                      <View style={styles.reviewedItemInfo}>
                        <Text style={styles.reviewedItemName}>
                          {reviewableData.rider.riderName}
                        </Text>
                        <StarRating
                          rating={reviewableData.rider.review.rating}
                          size={14}
                        />
                      </View>
                      <View style={styles.reviewedBadge}>
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color="#10B981"
                        />
                        <Text style={styles.reviewedBadgeText}>Reviewed</Text>
                      </View>
                    </View>
                    {reviewableData.rider.review.comment && (
                      <Text style={styles.reviewComment}>
                        &ldquo;{reviewableData.rider.review.comment}&rdquo;
                      </Text>
                    )}
                  </View>
                </View>
              )}

              {unreviewedItems.length === 0 &&
                !canReviewRider &&
                reviewedItems.length > 0 && (
                  <View style={styles.allReviewedBanner}>
                    <Ionicons
                      name="checkmark-done-circle"
                      size={24}
                      color="#10B981"
                    />
                    <Text style={styles.allReviewedText}>
                      You&apos;ve reviewed all items. Thank you!
                    </Text>
                  </View>
                )}
            </View>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons
              name={
                order.fulfillmentType === "DELIVERY" ? "location" : "storefront"
              }
              size={20}
              color={COLORS.primary}
            />
            <Text style={styles.cardTitle}>
              {order.fulfillmentType === "DELIVERY"
                ? "Delivery Address"
                : "Pickup Details"}
            </Text>
          </View>

          {order.fulfillmentType === "DELIVERY" ? (
            <View style={styles.cardBody}>
              <View style={styles.detailRow}>
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={COLORS.gray[400]}
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Address</Text>
                  <Text style={styles.detailValue}>
                    {order.deliveryAddress}
                  </Text>
                  <Text style={styles.detailValue}>
                    {order.deliveryCity}
                    {order.deliveryRegion
                      ? `, ${formatRegion(order.deliveryRegion)}`
                      : ""}
                  </Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <Ionicons
                  name="call-outline"
                  size={16}
                  color={COLORS.gray[400]}
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Delivery Phone</Text>
                  <Text style={styles.detailValue}>
                    {order.deliveryPhone ?? order.contactPhone}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.cardBody}>
              <View style={styles.detailRow}>
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={COLORS.gray[400]}
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Pickup Note</Text>
                  <Text style={styles.detailValue}>
                    {order.pickupNote || "No special instructions"}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="person-outline" size={20} color={COLORS.primary} />
            <Text style={styles.cardTitle}>Contact Information</Text>
          </View>
          <View style={styles.cardBody}>
            <View style={styles.detailRow}>
              <Ionicons
                name="person-outline"
                size={16}
                color={COLORS.gray[400]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Name</Text>
                <Text style={styles.detailValue}>{order.contactName}</Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <Ionicons
                name="call-outline"
                size={16}
                color={COLORS.gray[400]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Phone</Text>
                <Text style={styles.detailValue}>{order.contactPhone}</Text>
              </View>
            </View>
            {order.notes && (
              <View style={styles.detailRow}>
                <Ionicons
                  name="document-text-outline"
                  size={16}
                  color={COLORS.gray[400]}
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Notes</Text>
                  <Text style={styles.detailValue}>{order.notes}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="receipt-outline" size={20} color={COLORS.primary} />
            <Text style={styles.cardTitle}>Payment Summary</Text>
          </View>
          <View style={styles.cardBody}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>GH₵ {subtotal.toFixed(2)}</Text>
            </View>
          
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryTotalLabel}>Total</Text>
              <Text style={styles.summaryTotalValue}>
                GH₵ {order.totalAmount.toFixed(2)}
              </Text>
            </View>

            {order.paymentReference && (
              <>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Reference</Text>
                  <Text
                    style={[styles.summaryValue, { fontSize: FONTS.sizes.xs }]}
                  >
                    {order.paymentReference}
                  </Text>
                </View>
              </>
            )}

            {order.paidAt && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Paid At</Text>
                <Text style={styles.summaryValue}>
                  {formatDate(order.paidAt)}
                </Text>
              </View>
            )}
          </View>
        </View>
        <TouchableOpacity style={styles.helpCard} activeOpacity={0.7}>
          <Ionicons
            name="help-circle-outline"
            size={22}
            color={COLORS.primary}
          />
          <View style={styles.helpContent}>
            <Text style={styles.helpTitle}>Need help with this order?</Text>
            <Text style={styles.helpSubtitle}>
              Contact our support team for assistance
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.gray[400]} />
        </TouchableOpacity>

        <View style={{ height: SPACING.xl }} />
      </ScrollView>

      <ReviewModal
        visible={reviewModalVisible}
        onClose={() => {
          setReviewModalVisible(false);
          setSelectedItem(null);
        }}
        onSubmit={handleSubmitProductReview}
        title="Rate Product"
        subtitle={selectedItem?.product.name}
      />

      <ReviewModal
        visible={riderReviewModalVisible}
        onClose={() => setRiderReviewModalVisible(false)}
        onSubmit={handleSubmitRiderReview}
        title="Rate Delivery Rider"
        subtitle={reviewableData?.rider?.riderName}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.gray[50] },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
  },
  errorTitle: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[600],
    textAlign: "center",
  },
  retryBtn: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
  },
  retryBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[50],
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  content: { flex: 1 },
  scrollContent: { padding: SPACING.md },
  statusCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  orderIdRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  orderIdLabel: { fontSize: FONTS.sizes.sm, color: COLORS.gray[400] },
  orderIdValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    letterSpacing: 1,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  statusBadgeText: { fontSize: FONTS.sizes.sm, fontWeight: "600" },
  statusDivider: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginVertical: SPACING.md,
  },
  statusMeta: { flexDirection: "row", justifyContent: "space-between" },
  statusMetaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  statusMetaText: { fontSize: FONTS.sizes.xs, color: COLORS.gray[500] },
  progressSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: SPACING.sm,
  },
  multiFarmerText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.primary,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.gray[200],
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  progressLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.md,
    overflow: "hidden",
    ...SHADOWS.sm,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
    flexWrap: "wrap",
  },
  cardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    flex: 1,
  },
  cardBody: { padding: SPACING.md },
  farmerHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    backgroundColor: COLORS.gray[50],
  },
  farmerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  farmerAvatarImage: { width: 44, height: 44, borderRadius: 22 },
  farmerInfo: { flex: 1, marginLeft: SPACING.sm },
  farmerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  farmerLocation: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  farmerMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: 4,
  },
  farmerItemCount: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.primary,
  },
  farmerActions: {
    flexDirection: "column",
    alignItems: "flex-end",
    gap: SPACING.xs,
  },
  farmerStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  farmerStatusText: { fontSize: 10, fontWeight: "700" },
  farmerExpandedContent: {
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  farmerItems: { paddingHorizontal: SPACING.md },
  farmerPaymentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.gray[50],
  },
  farmerPaymentLabel: { fontSize: FONTS.sizes.xs, color: COLORS.gray[500] },
  farmerPaymentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  farmerPaymentText: { fontSize: 10, fontWeight: "700" },
  farmerDeliverySection: {
    padding: SPACING.md,
    backgroundColor: COLORS.gray[50],
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  farmerDeliveryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  farmerDeliveryTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
    flex: 1,
  },
  farmerContactRow: {
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  contactFarmerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  contactFarmerBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.primary,
  },
  orderItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  orderItemLast: { borderBottomWidth: 0 },
  orderItemImage: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.gray[100],
  },
  orderItemInfo: { flex: 1, marginLeft: SPACING.sm },
  orderItemName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
    lineHeight: 18,
  },
  orderItemQty: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  orderItemUnit: { color: COLORS.gray[400] },
  orderItemTotal: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
    marginLeft: SPACING.sm,
  },
  deliveryStatusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  deliveryStatusChipText: { fontSize: 11, fontWeight: "700" },
  riderCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    marginBottom: SPACING.sm,
  },
  riderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  riderAvatarImage: { width: 40, height: 40, borderRadius: 20 },
  riderInfo: { flex: 1 },
  riderName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  riderStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    flexWrap: "wrap",
  },
  riderStat: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "600",
    marginLeft: 2,
  },
  riderStatDivider: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[300],
    marginHorizontal: 6,
  },
  riderDeliveries: { fontSize: FONTS.sizes.xs, color: COLORS.gray[400] },
  riderVehicle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  riderCallBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  externalBadge: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  externalBadgeText: { fontSize: 10, fontWeight: "700", color: "#F59E0B" },
  riderActions: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  riderActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  riderActionBtnFilled: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  riderActionBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  riderActionBtnTextFilled: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.white,
  },
  noRiderBox: {
    alignItems: "center",
    padding: SPACING.lg,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    borderStyle: "dashed",
    marginBottom: SPACING.md,
  },
  noRiderText: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 20,
  },
  timelineContainer: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
  },
  timelineTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
  },
  timelineStep: { flexDirection: "row", minHeight: 40 },
  timelineIndicator: {
    alignItems: "center",
    width: 24,
    marginRight: SPACING.sm,
  },
  timelineDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
  },
  timelineDotDone: { backgroundColor: "#10B981" },
  timelineDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.gray[400],
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: COLORS.gray[200],
    minHeight: 14,
  },
  timelineLineDone: { backgroundColor: "#10B981" },
  timelineContent: { flex: 1, paddingBottom: SPACING.xs },
  timelineLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.gray[400],
  },
  timelineLabelDone: { color: COLORS.gray[800], fontWeight: "700" },
  timelineDate: { fontSize: 10, color: COLORS.gray[400], marginTop: 1 },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  detailContent: { flex: 1 },
  detailLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontWeight: "500",
    marginBottom: 2,
  },
  detailValue: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
    lineHeight: 20,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  summaryLabel: { fontSize: FONTS.sizes.sm, color: COLORS.gray[500] },
  summaryValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.gray[200],
    marginVertical: SPACING.sm,
  },
  summaryTotalLabel: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  summaryTotalValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.primary,
  },
  helpCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    gap: SPACING.sm,
    ...SHADOWS.sm,
  },
  helpContent: { flex: 1 },
  helpTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  helpSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  reviewSection: { marginBottom: SPACING.sm },
  reviewSectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: 4,
  },
  reviewSectionSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginBottom: SPACING.md,
  },
  reviewableItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFBEB",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  reviewableItemImage: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.gray[100],
  },
  reviewableItemInfo: { flex: 1, marginLeft: SPACING.sm },
  reviewableItemName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  reviewableItemFarm: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  tapToRateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: 4,
  },
  tapToRateText: {
    fontSize: FONTS.sizes.xs,
    color: "#F59E0B",
    fontWeight: "600",
  },
  reviewedItem: {
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  reviewedItemHeader: { flexDirection: "row", alignItems: "center" },
  reviewedItemImage: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.gray[100],
  },
  reviewedItemInfo: { flex: 1, marginLeft: SPACING.sm },
  reviewedItemName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginBottom: 2,
  },
  reviewedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  reviewedBadgeText: { fontSize: 10, fontWeight: "700", color: "#10B981" },
  reviewComment: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontStyle: "italic",
    marginTop: SPACING.sm,
    lineHeight: 18,
  },
  riderReviewCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFBEB",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  riderReviewAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  riderReviewAvatarImage: { width: 44, height: 44, borderRadius: 22 },
  riderReviewInfo: { flex: 1, marginLeft: SPACING.sm },
  riderReviewName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  allReviewedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: "#ECFDF5",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.sm,
  },
  allReviewedText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: "#10B981",
  },

  riderContactActions: {
    flexDirection: "row",
    gap: SPACING.xs,
  },
  riderMessageBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  externalRiderAvatar: {
    backgroundColor: "#FEF3C7",
  },
});
