/* eslint-disable react-hooks/exhaustive-deps */

import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getReviewableItems, submitRiderReview } from "@/api/review";
import { Button } from "@/components/common/Button";
import ReviewModal from "@/components/common/ReviewModal";
import StarRating from "@/components/common/StarRating";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import {
  AvailableRider,
  OrderStatus,
  useOrdersStore,
} from "@/store/ordersStore";
import Toast from "react-native-toast-message";

const POLL_INTERVAL = 8_000;

const STATUS_OPTIONS: { value: OrderStatus; label: string; color: string }[] = [
  { value: "PENDING", label: "Pending", color: "#F59E0B" },
  { value: "CONFIRMED", label: "Confirmed", color: "#3B82F6" },
  { value: "SHIPPED", label: "Shipped", color: "#06B6D4" },
  { value: "DELIVERED", label: "Delivered", color: "#10B981" },
  { value: "CANCELLED", label: "Cancelled", color: "#EF4444" },
];

const BASE_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

type RiderModalMode = "choose" | "in-app" | "external";

interface RiderReviewData {
  riderId: string;
  riderName: string;
  riderAvatar?: string;
  isReviewed: boolean;
  review: {
    id: string;
    rating: number;
    comment?: string;
    createdAt: string;
  } | null;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function FarmerOrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    currentOrder: order,
    availableRiders,
    loading,
    fetchOrder,
    updateStatus,
    fetchAvailableRiders,
    assignInAppRider,
    assignExternalRider,
    silentFetchOrder,
  } = useOrdersStore();

  const [initialLoaded, setInitialLoaded] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [riderModal, setRiderModal] = useState(false);
  const [riderModalMode, setRiderModalMode] =
    useState<RiderModalMode>("choose");

  const [assigningRider, setAssigningRider] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [extRiderName, setExtRiderName] = useState("");
  const [extCompany, setExtCompany] = useState("");
  const [extPhone, setExtPhone] = useState("");

  const [selectedRider, setSelectedRider] = useState<AvailableRider | null>(
    null,
  );

  const [riderReviewData, setRiderReviewData] =
    useState<RiderReviewData | null>(null);
  const [riderReviewModalVisible, setRiderReviewModalVisible] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef(AppState.currentState);

  const fetchRiderReviewData = useCallback(async () => {
    if (!id) return;
    try {
      setReviewLoading(true);
      const response = await getReviewableItems(id);
      if (response.success && response.data.rider) {
        setRiderReviewData(response.data.rider);
      }
    } catch {
    } finally {
      setReviewLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      if (!id) return;

      const load = async () => {
        if (!initialLoaded) {
          await fetchOrder(id);
          setInitialLoaded(true);
        } else {
          silentFetchOrder(id);
        }
      };
      load();

      pollRef.current = setInterval(() => {
        silentFetchOrder(id);
      }, POLL_INTERVAL);

      return () => {
        if (pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      };
    }, [id, initialLoaded]),
  );

  useEffect(() => {
    if (
      order?.status === "DELIVERED" &&
      fulfillmentType === "DELIVERY" &&
      order?.delivery?.riderType === "IN_APP" &&
      order?.delivery?.riderId
    ) {
      fetchRiderReviewData();
    }
  }, [order?.status, fetchRiderReviewData]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === "active" &&
        id
      ) {
        silentFetchOrder(id);
        if (order?.status === "DELIVERED") {
          fetchRiderReviewData();
        }
      }
      appStateRef.current = nextAppState;
    });

    return () => subscription.remove();
  }, [id, order?.status]);

  if (!initialLoaded && loading && !order) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ marginTop: SPACING.md, color: COLORS.gray[500] }}>
          Loading order…
        </Text>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <Ionicons
          name="alert-circle-outline"
          size={44}
          color={COLORS.gray[400]}
        />
        <Text style={{ marginTop: SPACING.md, color: COLORS.gray[600] }}>
          Order not found
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: SPACING.lg }}
        >
          <Text style={{ color: COLORS.primary, fontWeight: "800" }}>
            Go back
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const buyerName =
    order?.order?.buyer?.user?.fullName || order?.order?.contactName;
  const buyerPhone =
    order?.order?.buyer?.user?.phone || order?.order?.contactPhone;

  const fulfillmentType = order?.order?.fulfillmentType;

  const hasAcceptedInAppRider =
    order?.delivery &&
    order.delivery.riderType === "IN_APP" &&
    order.delivery.riderId &&
    ["ACCEPTED", "PICKING_UP", "PICKED_UP", "IN_TRANSIT", "DELIVERED"].includes(
      order.delivery.status,
    );

  const hasExternalRider =
    order?.delivery && order.delivery.riderType === "EXTERNAL";

  const hasAcceptedExternalRider = hasExternalRider;

  const hasAcceptedRider = hasAcceptedInAppRider || hasExternalRider;

  const isDelivered = order?.status === "DELIVERED";
  const wasInAppDelivery =
    order?.delivery?.riderType === "IN_APP" && order?.delivery?.riderId;
  const canReviewRider =
    isDelivered &&
    wasInAppDelivery &&
    riderReviewData &&
    !riderReviewData.isReviewed;
  const hasRiderReview =
    isDelivered && wasInAppDelivery && riderReviewData?.isReviewed;

  const hasAnyRiderAssigned =
    hasAcceptedRider ||
    hasExternalRider ||
    (order?.delivery && order.delivery.riderId);

  const canAssignRider =
    fulfillmentType === "DELIVERY" &&
    ["CONFIRMED", "SHIPPED"].includes(order?.status || "") &&
    !hasAnyRiderAssigned;

  const pendingAssignment = order?.riderAssignments?.find(
    (a) => a.status === "PENDING",
  );

  const canAssignNewRider = canAssignRider && !pendingAssignment;

  const getAllowedStatuses = (): OrderStatus[] => {
    if (!order) return [];
    const base = BASE_TRANSITIONS[order.status] || [];

    if (fulfillmentType === "DELIVERY") {
      if (order.status === "SHIPPED" && hasAcceptedInAppRider) {
        return [];
      }
      if (order.status === "CONFIRMED") {
        if (!hasAcceptedRider) {
          return ["CANCELLED"];
        }
        return ["SHIPPED", "CANCELLED"];
      }
      if (order.status === "SHIPPED" && hasAcceptedExternalRider) {
        return ["DELIVERED"];
      }
    }

    if (fulfillmentType === "PICKUP") {
      if (order.status === "PENDING") {
        return ["CONFIRMED", "CANCELLED"];
      }
      if (order.status === "CONFIRMED") {
        return ["DELIVERED", "CANCELLED"];
      }
      if (order.status === "DELIVERED" || order.status === "CANCELLED") {
        return [];
      }
    }

    return base;
  };

  const allowedStatuses = getAllowedStatuses();

  const rejectedAssignments = order.riderAssignments?.filter(
    (a) => a.status === "REJECTED",
  );

  const getStatusHelperText = (): string | null => {
    if (!order) return null;

    if (fulfillmentType === "PICKUP") {
      if (order.status === "CONFIRMED") {
        return "Prepare the order for pickup. Mark as 'Picked Up' when the buyer collects it.";
      }
      return null;
    }

    if (fulfillmentType !== "DELIVERY") return null;

    if (
      order.status === "CONFIRMED" &&
      !hasAcceptedRider &&
      !pendingAssignment
    ) {
      return "You need to assign a delivery rider before you can mark this order as shipped.";
    }
    if (order.status === "CONFIRMED" && pendingAssignment) {
      return "Waiting for the rider to accept. Once accepted, you can mark the order as handed to rider.";
    }
    if (order.status === "CONFIRMED" && hasAcceptedInAppRider) {
      return "The rider has accepted! Prepare the order and mark it as 'Handed to Rider' when the rider picks it up.";
    }
    if (order.status === "CONFIRMED" && hasAcceptedExternalRider) {
      return "External rider assigned. Mark as 'Shipped' when you hand over the package.";
    }
    if (order.status === "SHIPPED" && hasAcceptedInAppRider) {
      return "The order has been handed to the rider. The rider will update the status to 'Delivered' once delivery is complete.";
    }
    if (order.status === "SHIPPED" && hasAcceptedExternalRider) {
      return "The order is being delivered by your external rider. You can mark it as delivered once confirmed.";
    }
    return null;
  };

  const statusHelperText = getStatusHelperText();

  const getStatusDisplayLabel = (status: OrderStatus): string => {
    if (
      status === "SHIPPED" &&
      fulfillmentType === "DELIVERY" &&
      hasAcceptedRider
    ) {
      return "Handed to Rider";
    }
    return status;
  };
  const doUpdateStatus = (newStatus: OrderStatus) => {
    if (!order) return;

    const displayLabel = getStatusDisplayLabel(newStatus);
    let message = `Change status to "${displayLabel}"?`;

    if (
      newStatus === "SHIPPED" &&
      fulfillmentType === "DELIVERY" &&
      hasAcceptedInAppRider
    ) {
      message =
        'Mark this order as "Handed to Rider"? The rider will be notified and will update the status to Delivered once the delivery is complete.';
    }

    if (
      newStatus === "SHIPPED" &&
      fulfillmentType === "DELIVERY" &&
      hasAcceptedExternalRider
    ) {
      message =
        'Mark this order as "Shipped"? The buyer will be notified that their order is on its way.';
    }

    Alert.alert("Update Status", message, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Update",
        onPress: async () => {
          setUpdatingStatus(true);
          try {
            const success = await updateStatus(order.orderId, newStatus);
            if (success) {
              setStatusModal(false);
              if (
                newStatus === "SHIPPED" &&
                fulfillmentType === "DELIVERY" &&
                hasAcceptedInAppRider
              ) {
                Toast.show({
                  type: "success",
                  text1: "Order Handed to Rider",
                  text2:
                    "The rider has been notified. They will update the delivery status as they proceed.",
                });
              } else {
                Toast.show({
                  type: "success",
                  text1: "Status Updated",
                  text2: `Order status changed to ${displayLabel}`,
                });
              }
            } else {
              Toast.show({
                type: "error",
                text1: "Update Failed",
                text2: "Failed to update order status. Please try again.",
              });
            }
          } finally {
            setUpdatingStatus(false);
          }
        },
      },
    ]);
  };

  const handleAssignInAppRider = () => {
    if (!selectedRider || !order) {
      Toast.show({
        type: "error",
        text1: "No Rider Selected",
        text2: "Please select a rider first.",
      });
      return;
    }

    Alert.alert(
      "Assign Rider",
      `Assign ${selectedRider.user.fullName} to this delivery?\n\nThey will be notified and can accept or decline.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Assign",
          onPress: async () => {
            setAssigningRider(true);
            try {
              const success = await assignInAppRider(
                order.orderId,
                selectedRider.id,
                0,
              );
              if (success) {
                setRiderModal(false);
                setSelectedRider(null);
                Toast.show({
                  type: "success",
                  text1: "Rider Notified",
                  text2: `${selectedRider.user.fullName} has been notified and will respond shortly.`,
                });
              } else {
                Toast.show({
                  type: "error",
                  text1: "Assignment Failed",
                  text2: "Failed to assign rider. Please try again.",
                });
              }
            } finally {
              setAssigningRider(false);
            }
          },
        },
      ],
    );
  };

  const handleAssignExternalRider = () => {
    if (!order) return;

    if (!extRiderName.trim()) {
      Toast.show({
        type: "error",
        text1: "Missing Information",
        text2: "Please enter the rider / company name.",
      });
      return;
    }
    if (!extPhone.trim() || extPhone.length < 10) {
      Toast.show({
        type: "error",
        text1: "Invalid Phone",
        text2: "Please enter a valid phone number.",
      });
      return;
    }

    Alert.alert(
      "Assign External Rider",
      `Assign "${extRiderName.trim()}" as the delivery rider?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Assign",
          onPress: async () => {
            setAssigningRider(true);
            try {
              const success = await assignExternalRider(order.orderId, {
                externalRiderName: extRiderName.trim(),
                externalCompany: extCompany.trim() || undefined,
                externalPhone: extPhone.trim(),
                deliveryFee: 0,
              });
              if (success) {
                setRiderModal(false);
                setExtRiderName("");
                setExtCompany("");
                setExtPhone("");
                Toast.show({
                  type: "success",
                  text1: "Rider Assigned",
                  text2: `${extRiderName.trim()} has been assigned as the delivery rider.`,
                });
              } else {
                Toast.show({
                  type: "error",
                  text1: "Assignment Failed",
                  text2: "Failed to assign external rider. Please try again.",
                });
              }
            } finally {
              setAssigningRider(false);
            }
          },
        },
      ],
    );
  };

  const handleSubmitRiderReview = async (rating: number, comment?: string) => {
    if (!id) return;

    try {
      await submitRiderReview(id, { rating, comment });
      await fetchRiderReviewData();

      Toast.show({
        type: "success",
        text1: "Thank You! 🌟",
        text2: "Your rider review has been submitted.",
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Review Failed",
        text2: "Failed to submit review. Please try again.",
      });
    }
  };
  const callBuyer = () => {
    Linking.openURL(`tel:${buyerPhone.replace(/\s/g, "")}`);
  };

  const callRider = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/\s/g, "")}`);
  };

  const messageRider = (riderUserId: string, riderName: string) => {
    router.push({
      pathname: "/(farmer)/chat/[id]" as any,
      params: { id: riderUserId, name: riderName },
    });
  };

  const browseRiders = () => {
    if (!order) return;
    router.push({
      pathname: "/(farmer)/riders" as any,
      params: { orderId: order.orderId },
    });
  };

  const openRiderModal = () => {
    setRiderModalMode("choose");
    setRiderModal(true);
  };

  const handleChooseInApp = async () => {
    if (!order) return;
    setRiderModalMode("in-app");
    await fetchAvailableRiders(order.orderId);
  };

  const handleChooseExternal = () => {
    setRiderModalMode("external");
    setExtRiderName("");
    setExtCompany("");
    setExtPhone("");
  };

  const getDeliveryTimeline = () => {
    if (!order.delivery) return null;
    const d = order.delivery;
    const steps = [];

    if (d.riderType === "IN_APP") {
      steps.push({
        label: "Rider Assigned",
        done: !!d.assignedAt,
        date: d.assignedAt,
      });
      steps.push({
        label: "Rider Accepted",
        done: d.status !== "PENDING",
        date: null,
      });
      steps.push({
        label: "Picked Up from Farmer",
        done: ["PICKED_UP", "IN_TRANSIT", "DELIVERED"].includes(d.status),
        date: d.pickedUpAt,
      });
      steps.push({
        label: "In Transit",
        done: ["IN_TRANSIT", "DELIVERED"].includes(d.status),
        date: null,
      });
      steps.push({
        label: "Delivered to Buyer",
        done: d.status === "DELIVERED",
        date: d.deliveredAt,
      });
    } else {
      steps.push({
        label: "External Rider Assigned",
        done: true,
        date: d.assignedAt,
      });
      steps.push({
        label: "Shipped",
        done:
          ["PICKED_UP", "IN_TRANSIT", "DELIVERED"].includes(d.status) ||
          order.status === "SHIPPED" ||
          order.status === "DELIVERED",
        date: null,
      });
      steps.push({
        label: "Delivered",
        done: d.status === "DELIVERED" || order.status === "DELIVERED",
        date: d.deliveredAt,
      });
    }

    return steps;
  };

  const deliveryTimeline = getDeliveryTimeline();

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
        </TouchableOpacity>

        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.headerTitle}>Order Details</Text>
          <Text style={styles.headerSub}>
            #{order.orderId.slice(-8).toUpperCase()}
          </Text>
        </View>

        {allowedStatuses.length > 0 ? (
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => setStatusModal(true)}
          >
            <Ionicons name="create-outline" size={22} color={COLORS.primary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 140 }}
      >
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Summary</Text>
            <View
              style={[
                styles.statusChip,
                order.status === "DELIVERED" && {
                  backgroundColor: "#10B98110",
                },
                order.status === "CANCELLED" && {
                  backgroundColor: "#EF444410",
                },
              ]}
            >
              <Text
                style={[
                  styles.statusChipText,
                  order.status === "DELIVERED" && { color: "#10B981" },
                  order.status === "CANCELLED" && { color: "#EF4444" },
                ]}
              >
                {getStatusDisplayLabel(order.status)}
              </Text>
            </View>
          </View>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Date</Text>
              <Text style={styles.summaryValue}>
                {formatDate(order.createdAt)}
              </Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Items</Text>
              <Text style={styles.summaryValue}>
                {order.farmerItemCount} • {order.farmerUnitCount} units
              </Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Fulfillment</Text>
              <Text style={styles.summaryValue}>{fulfillmentType}</Text>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLabel}>Your Total</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: COLORS.primary, fontWeight: "900" },
                ]}
              >
                GH₵ {order.farmerTotal.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>
        {statusHelperText && (
          <View style={styles.helperBanner}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={COLORS.primary}
            />
            <Text style={styles.helperBannerText}>{statusHelperText}</Text>
          </View>
        )}
        {isDelivered && wasInAppDelivery && (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Ionicons name="star" size={20} color="#F59E0B" />
                <Text style={styles.cardTitle}>Rate Rider</Text>
              </View>
              {reviewLoading && (
                <ActivityIndicator size="small" color={COLORS.primary} />
              )}
            </View>

            {canReviewRider && riderReviewData && (
              <View style={{ marginTop: SPACING.md }}>
                <Text style={styles.reviewSubtitle}>
                  How was your experience with the delivery rider?
                </Text>

                <TouchableOpacity
                  style={styles.riderReviewCard}
                  onPress={() => setRiderReviewModalVisible(true)}
                  activeOpacity={0.7}
                >
                  <View style={styles.riderReviewAvatar}>
                    {riderReviewData.riderAvatar ? (
                      <View style={styles.riderReviewAvatarImage}>
                        <Ionicons
                          name="person"
                          size={20}
                          color={COLORS.gray[400]}
                        />
                      </View>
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
                      {riderReviewData.riderName}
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

            {hasRiderReview && riderReviewData?.review && (
              <View style={{ marginTop: SPACING.md }}>
                <View style={styles.reviewedRiderCard}>
                  <View style={styles.reviewedRiderHeader}>
                    <View style={styles.riderReviewAvatar}>
                      <Ionicons
                        name="person"
                        size={18}
                        color={COLORS.gray[400]}
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: SPACING.sm }}>
                      <Text style={styles.reviewedRiderName}>
                        {riderReviewData.riderName}
                      </Text>
                      <StarRating
                        rating={riderReviewData.review.rating}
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
                  {riderReviewData.review.comment && (
                    <Text style={styles.reviewComment}>
                      &ldquo;{riderReviewData.review.comment}&rdquo;
                    </Text>
                  )}
                  <Text style={styles.reviewDate}>
                    {formatDate(riderReviewData.review.createdAt)}
                  </Text>
                </View>
              </View>
            )}
            {isDelivered &&
              wasInAppDelivery &&
              !riderReviewData &&
              !reviewLoading && (
                <View style={{ marginTop: SPACING.md, alignItems: "center" }}>
                  <Text
                    style={{
                      fontSize: FONTS.sizes.sm,
                      color: COLORS.gray[400],
                    }}
                  >
                    Unable to load review data
                  </Text>
                  <TouchableOpacity
                    style={[styles.callBtn, { marginTop: SPACING.sm }]}
                    onPress={fetchRiderReviewData}
                  >
                    <Text style={styles.callBtnText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              )}
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Buyer</Text>
            {!["DELIVERED", "CANCELLED"].includes(order.status) && (
              <TouchableOpacity style={styles.callBtn} onPress={callBuyer}>
                <Ionicons
                  name="call-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.callBtnText}>Call</Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.buyerName}>{buyerName}</Text>
          <Text style={styles.buyerMeta}>{buyerPhone}</Text>

          {order.order.deliveryAddress && (
            <View style={styles.metaRow}>
              <Ionicons
                name="location-outline"
                size={16}
                color={COLORS.gray[500]}
              />
              <Text style={styles.buyerMetaFlex}>
                {order.order.deliveryAddress}
                {order.order.deliveryCity
                  ? `, ${order.order.deliveryCity}`
                  : ""}
              </Text>
            </View>
          )}

          {order.order.notes && (
            <View style={styles.metaRow}>
              <Ionicons
                name="document-text-outline"
                size={16}
                color={COLORS.gray[500]}
              />
              <Text style={styles.buyerMetaFlex}>{order.order.notes}</Text>
            </View>
          )}
        </View>

        {fulfillmentType === "DELIVERY" && (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>Delivery</Text>
              {canAssignNewRider && (
                <TouchableOpacity
                  style={styles.callBtn}
                  onPress={openRiderModal}
                >
                  <Ionicons
                    name="person-add-outline"
                    size={16}
                    color={COLORS.primary}
                  />
                  <Text style={styles.callBtnText}>Assign Rider</Text>
                </TouchableOpacity>
              )}
            </View>
            {pendingAssignment && !hasAcceptedRider && (
              <View style={styles.riderInfoBox}>
                <View style={styles.riderStatusBadge}>
                  <Ionicons name="time-outline" size={14} color="#F59E0B" />
                  <Text style={[styles.riderStatusText, { color: "#F59E0B" }]}>
                    Awaiting Rider Response
                  </Text>
                </View>

                {!["DELIVERED", "CANCELLED"].includes(order.status) && (
                  <TouchableOpacity
                    style={styles.messageRiderBtn}
                    onPress={() =>
                      messageRider(
                        pendingAssignment.rider.userId,
                        pendingAssignment.rider.user.fullName,
                      )
                    }
                  >
                    <Ionicons
                      name="chatbubble-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                    <Text style={styles.messageRiderBtnText}>
                      Message Rider
                    </Text>
                  </TouchableOpacity>
                )}
                <Text style={styles.riderName}>
                  {pendingAssignment.rider.user.fullName}
                </Text>
                <Text style={styles.riderMeta}>
                  {pendingAssignment.rider.user.phone}
                </Text>

                <Text style={styles.riderNote}>
                  The rider has been notified. They will accept or decline this
                  delivery request. You&apos;ll be notified of their response.
                </Text>
              </View>
            )}
            {hasAcceptedInAppRider && order.delivery && (
              <View style={styles.riderInfoBox}>
                <View style={styles.riderStatusBadge}>
                  <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                  <Text style={[styles.riderStatusText, { color: "#10B981" }]}>
                    {order.delivery.status === "ACCEPTED"
                      ? "Rider Accepted - Ready for Pickup"
                      : order.delivery.status === "PICKING_UP"
                        ? "Rider On The Way to You"
                        : order.delivery.status === "PICKED_UP"
                          ? "Rider Picked Up"
                          : order.delivery.status === "IN_TRANSIT"
                            ? "Rider In Transit to Buyer"
                            : order.delivery.status === "DELIVERED"
                              ? "Delivered Successfully"
                              : "Rider Assigned"}
                  </Text>
                </View>

                {order.delivery.rider && (
                  <>
                    <Text style={styles.riderName}>
                      {order.delivery.rider.user.fullName}
                    </Text>

                    {!["DELIVERED", "CANCELLED"].includes(order.status) && (
                      <View style={styles.riderContactRow}>
                        <TouchableOpacity
                          onPress={() =>
                            callRider(order.delivery!.rider!.user.phone)
                          }
                          style={styles.riderContactBtn}
                        >
                          <Ionicons
                            name="call-outline"
                            size={16}
                            color={COLORS.primary}
                          />
                          <Text style={styles.riderContactBtnText}>Call</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() =>
                            messageRider(
                              order.delivery!.rider!.userId,
                              order.delivery!.rider!.user.fullName,
                            )
                          }
                          style={styles.riderContactBtn}
                        >
                          <Ionicons
                            name="chatbubble-outline"
                            size={16}
                            color={COLORS.primary}
                          />
                          <Text style={styles.riderContactBtnText}>
                            Message
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    <View style={styles.riderStatsRow}>
                      <Text style={styles.riderStat}>
                        ⭐ {order.delivery.rider.rating.toFixed(1)}
                      </Text>
                      <Text style={styles.riderStat}>
                        🚗 {order.delivery.rider.vehicleType}
                      </Text>
                      {order.delivery.rider.vehiclePlateNumber && (
                        <Text style={styles.riderStat}>
                          🔢 {order.delivery.rider.vehiclePlateNumber}
                        </Text>
                      )}
                    </View>
                  </>
                )}

                {order.delivery.status === "ACCEPTED" &&
                  order.status === "CONFIRMED" && (
                    <View style={styles.riderActionHint}>
                      <Ionicons
                        name="hand-left-outline"
                        size={16}
                        color={COLORS.primary}
                      />
                      <Text style={styles.riderActionHintText}>
                        When the rider arrives and picks up the order, tap
                        &quot;Handed to Rider&quot; below to update the status.
                      </Text>
                    </View>
                  )}

                {order.status === "SHIPPED" &&
                  order.delivery.status !== "DELIVERED" && (
                    <View style={styles.riderActionHint}>
                      <Ionicons
                        name="bicycle-outline"
                        size={16}
                        color="#06B6D4"
                      />
                      <Text style={styles.riderActionHintText}>
                        Order is with the rider. They will update the status to
                        &quot;Delivered&quot; once the buyer receives it.
                      </Text>
                    </View>
                  )}
              </View>
            )}

            {hasAcceptedExternalRider && order.delivery && (
              <View style={styles.riderInfoBox}>
                <View style={styles.riderStatusBadge}>
                  <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                  <Text style={[styles.riderStatusText, { color: "#10B981" }]}>
                    External Rider Assigned
                  </Text>
                </View>

                <Text style={styles.riderName}>
                  {order.delivery.externalRiderName}
                </Text>
                {order.delivery.externalCompany && (
                  <Text style={styles.riderMeta}>
                    Company: {order.delivery.externalCompany}
                  </Text>
                )}
                {order.delivery.externalPhone &&
                  !["DELIVERED", "CANCELLED"].includes(order.status) && (
                    <TouchableOpacity
                      onPress={() => callRider(order.delivery!.externalPhone!)}
                      style={styles.riderPhoneRow}
                    >
                      <Ionicons
                        name="call-outline"
                        size={14}
                        color={COLORS.primary}
                      />
                      <Text style={styles.riderPhoneText}>
                        {order.delivery.externalPhone}
                      </Text>
                    </TouchableOpacity>
                  )}

                {!["DELIVERED", "CANCELLED"].includes(order.status) && (
                  <View style={styles.riderActionHint}>
                    <Ionicons
                      name="information-circle-outline"
                      size={16}
                      color="#F59E0B"
                    />
                    <Text style={styles.riderActionHintText}>
                      Since this is an external rider, you&apos;ll need to
                      manually update the order status as the delivery
                      progresses.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {deliveryTimeline &&
              deliveryTimeline.length > 0 &&
              hasAcceptedRider && (
                <View style={styles.timelineContainer}>
                  <Text style={styles.timelineTitle}>Delivery Progress</Text>
                  {deliveryTimeline.map((step, index) => (
                    <View key={index} style={styles.timelineStep}>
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
                        {index < deliveryTimeline.length - 1 && (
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

            {rejectedAssignments && rejectedAssignments.length > 0 && (
              <View style={{ marginTop: SPACING.md }}>
                <Text style={styles.sectionSubtitle}>
                  Declined Riders ({rejectedAssignments.length})
                </Text>
                {rejectedAssignments.map((ra) => (
                  <View key={ra.id} style={styles.rejectedRow}>
                    <Text style={styles.rejectedName}>
                      {ra.rider.user.fullName}
                    </Text>
                    <Text style={styles.rejectedReason}>
                      {ra.rejectionReason || "No reason given"}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {!hasAcceptedRider && !pendingAssignment && canAssignRider && (
              <View style={styles.noRiderBox}>
                <Ionicons
                  name="bicycle-outline"
                  size={32}
                  color={COLORS.gray[300]}
                />
                <Text style={styles.noRiderText}>
                  No rider assigned yet. You can browse riders, message them
                  first, or directly assign one.
                </Text>

                <View style={styles.noRiderActions}>
                  <TouchableOpacity
                    style={styles.browseRidersBtn}
                    onPress={browseRiders}
                  >
                    <Ionicons
                      name="people-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                    <Text style={styles.browseRidersBtnText}>
                      Browse & Message Riders
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.callBtn, { marginTop: SPACING.sm }]}
                    onPress={openRiderModal}
                  >
                    <Ionicons
                      name="person-add-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                    <Text style={styles.callBtnText}>Assign Rider</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Items</Text>

          {order.items.map((it) => (
            <View key={it.id} style={styles.itemRow}>
              <View style={styles.itemThumb}>
                <Ionicons
                  name="leaf-outline"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {it.product.name}
                </Text>
                <Text style={styles.itemMeta}>
                  {it.quantity} {it.product.unit} • GH₵{" "}
                  {(it.priceAtPurchase * it.quantity).toFixed(2)}
                </Text>
              </View>
              <Text style={styles.itemPrice}>
                GH₵ {it.priceAtPurchase.toFixed(2)}
              </Text>
            </View>
          ))}
        </View>
        {(allowedStatuses.length > 0 || canAssignNewRider) && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Actions</Text>
            <Text style={styles.helper}>
              {fulfillmentType === "DELIVERY"
                ? "Manage your order status and delivery assignment."
                : "Update the order status as you process it."}
            </Text>

            {allowedStatuses.length > 0 && (
              <Button
                title={
                  order.status === "CONFIRMED" &&
                  hasAcceptedRider &&
                  fulfillmentType === "DELIVERY"
                    ? "Mark as Handed to Rider"
                    : "Update Order Status"
                }
                onPress={() => {
                  if (
                    allowedStatuses.length === 1 &&
                    allowedStatuses[0] !== "CANCELLED"
                  ) {
                    doUpdateStatus(allowedStatuses[0]);
                  } else {
                    setStatusModal(true);
                  }
                }}
                fullWidth
                icon={
                  <Ionicons
                    name={
                      order.status === "CONFIRMED" && hasAcceptedRider
                        ? "hand-left-outline"
                        : "swap-horizontal-outline"
                    }
                    size={18}
                    color={COLORS.white}
                  />
                }
              />
            )}

            {canAssignNewRider && (
              <>
                <View style={{ marginTop: SPACING.md }}>
                  <Button
                    title="Assign Delivery Rider"
                    onPress={openRiderModal}
                    fullWidth
                    variant="outline"
                    icon={
                      <Ionicons
                        name="bicycle-outline"
                        size={18}
                        color={COLORS.primary}
                      />
                    }
                  />
                </View>

                <TouchableOpacity
                  style={styles.browseLink}
                  onPress={browseRiders}
                >
                  <Ionicons
                    name="chatbubbles-outline"
                    size={16}
                    color={COLORS.gray[600]}
                  />
                  <Text style={styles.browseLinkText}>
                    Want to message riders first? Browse available riders
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.gray[400]}
                  />
                </TouchableOpacity>
              </>
            )}

            {allowedStatuses.includes("CANCELLED") &&
              allowedStatuses.length > 1 && (
                <TouchableOpacity
                  style={styles.cancelLink}
                  onPress={() => doUpdateStatus("CANCELLED")}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={16}
                    color="#EF4444"
                  />
                  <Text style={styles.cancelLinkText}>Cancel Order</Text>
                </TouchableOpacity>
              )}
          </View>
        )}
        {order.status === "SHIPPED" && hasAcceptedInAppRider && (
          <View style={[styles.card, { backgroundColor: "#F0FDF4" }]}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.sm,
              }}
            >
              <Ionicons name="bicycle" size={24} color="#10B981" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: "#065F46" }]}>
                  Rider is Delivering
                </Text>
                <Text
                  style={{
                    fontSize: FONTS.sizes.sm,
                    color: "#047857",
                    marginTop: 4,
                    lineHeight: 18,
                  }}
                >
                  You&apos;ve done your part! The rider will mark the order as
                  delivered once the buyer receives it.
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        {order.status === "PENDING" ? (
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <TouchableOpacity
              style={[styles.smallBtn, { backgroundColor: COLORS.gray[100] }]}
              onPress={() => doUpdateStatus("CANCELLED")}
              disabled={updatingStatus}
            >
              {updatingStatus ? (
                <ActivityIndicator size="small" color={COLORS.gray[700]} />
              ) : (
                <Text
                  style={[styles.smallBtnText, { color: COLORS.gray[700] }]}
                >
                  Decline
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.smallBtn,
                { flex: 1, backgroundColor: COLORS.primary },
                updatingStatus && { opacity: 0.7 },
              ]}
              onPress={() => doUpdateStatus("CONFIRMED")}
              disabled={updatingStatus}
            >
              {updatingStatus ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                  Accept Order
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ) : order.status === "CONFIRMED" && fulfillmentType === "PICKUP" ? (
          <TouchableOpacity
            style={[
              styles.smallBtn,
              { flex: 1, backgroundColor: "#10B981" },
              updatingStatus && { opacity: 0.7 },
            ]}
            onPress={() => doUpdateStatus("DELIVERED")}
            disabled={updatingStatus}
          >
            {updatingStatus ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color={COLORS.white}
                  style={{ marginRight: 8 }}
                />
                <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                  Mark as Picked Up
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : order.status === "CONFIRMED" &&
          hasAcceptedRider &&
          fulfillmentType === "DELIVERY" ? (
          <TouchableOpacity
            style={[
              styles.smallBtn,
              { flex: 1, backgroundColor: COLORS.primary },
              updatingStatus && { opacity: 0.7 },
            ]}
            onPress={() => doUpdateStatus("SHIPPED")}
            disabled={updatingStatus}
          >
            {updatingStatus ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons
                  name="hand-left-outline"
                  size={18}
                  color={COLORS.white}
                  style={{ marginRight: 8 }}
                />
                <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                  Handed to Rider
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : order.status === "CONFIRMED" &&
          !hasAcceptedRider &&
          fulfillmentType === "DELIVERY" ? (
          <View style={{ alignItems: "center", width: "100%" }}>
            {pendingAssignment ? (
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <ActivityIndicator size="small" color="#F59E0B" />
                <Text
                  style={{
                    color: "#F59E0B",
                    fontSize: FONTS.sizes.sm,
                    fontWeight: "700",
                  }}
                >
                  Waiting for rider to respond…
                </Text>
              </View>
            ) : assigningRider ? (
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text
                  style={{
                    color: COLORS.primary,
                    fontSize: FONTS.sizes.sm,
                    fontWeight: "700",
                  }}
                >
                  Assigning rider…
                </Text>
              </View>
            ) : (
              <View
                style={{
                  flexDirection: "row",
                  gap: SPACING.sm,
                  width: "100%",
                }}
              >
                <TouchableOpacity
                  style={[
                    styles.smallBtn,
                    {
                      flex: 1,
                      backgroundColor: COLORS.gray[100],
                    },
                  ]}
                  onPress={browseRiders}
                >
                  <Ionicons
                    name="chatbubbles-outline"
                    size={16}
                    color={COLORS.gray[700]}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.smallBtnText,
                      { color: COLORS.gray[700], fontSize: FONTS.sizes.sm },
                    ]}
                  >
                    Browse
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.smallBtn,
                    { flex: 2, backgroundColor: COLORS.primary },
                  ]}
                  onPress={openRiderModal}
                >
                  <Ionicons
                    name="bicycle-outline"
                    size={18}
                    color={COLORS.white}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                    Assign Rider
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : order.status === "SHIPPED" && hasAcceptedInAppRider ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Ionicons name="bicycle" size={20} color="#10B981" />
            <Text
              style={{
                color: "#10B981",
                fontSize: FONTS.sizes.sm,
                fontWeight: "800",
              }}
            >
              Rider will mark as Delivered
            </Text>
          </View>
        ) : order.status === "SHIPPED" && hasAcceptedExternalRider ? (
          <TouchableOpacity
            style={[
              styles.smallBtn,
              { flex: 1, backgroundColor: "#10B981" },
              updatingStatus && { opacity: 0.7 },
            ]}
            onPress={() => doUpdateStatus("DELIVERED")}
            disabled={updatingStatus}
          >
            {updatingStatus ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={18}
                  color={COLORS.white}
                  style={{ marginRight: 8 }}
                />
                <Text style={[styles.smallBtnText, { color: COLORS.white }]}>
                  Mark as Delivered
                </Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <Text
            style={{
              textAlign: "center",
              color: COLORS.gray[500],
              fontSize: FONTS.sizes.sm,
            }}
          >
            Current status:{" "}
            <Text style={{ fontWeight: "800", color: COLORS.gray[700] }}>
              {getStatusDisplayLabel(order.status)}
            </Text>
          </Text>
        )}
      </View>

      <Modal
        transparent
        visible={statusModal}
        animationType="fade"
        onRequestClose={() => setStatusModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setStatusModal(false)}
        >
          <TouchableOpacity style={styles.modalCard} activeOpacity={1}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Status</Text>
              <TouchableOpacity onPress={() => setStatusModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.gray[500]} />
              </TouchableOpacity>
            </View>

            {fulfillmentType === "DELIVERY" && hasAcceptedInAppRider && (
              <View style={styles.modalInfoBanner}>
                <Ionicons
                  name="information-circle"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.modalInfoText}>
                  For in-app riders, &quot;Shipped&quot; means you&apos;ve
                  handed the order to the rider. The rider will mark it as
                  &quot;Delivered&quot;.
                </Text>
              </View>
            )}

            {STATUS_OPTIONS.filter((s) => {
              if (s.value === "SHIPPED" && fulfillmentType === "PICKUP") {
                return false;
              }
              return true;
            }).map((s) => {
              const active = s.value === order.status;
              const canTransition = allowedStatuses.includes(s.value);

              let displayLabel = s.label;
              if (
                s.value === "SHIPPED" &&
                fulfillmentType === "DELIVERY" &&
                hasAcceptedRider
              ) {
                displayLabel = "Handed to Rider";
              }

              const isRiderOnly =
                s.value === "DELIVERED" &&
                fulfillmentType === "DELIVERY" &&
                hasAcceptedInAppRider;

              return (
                <TouchableOpacity
                  key={s.value}
                  style={[
                    styles.modalItem,
                    active && styles.modalItemActive,
                    !active && !canTransition && { opacity: 0.4 },
                  ]}
                  onPress={() => {
                    if (canTransition) doUpdateStatus(s.value);
                  }}
                  disabled={!canTransition && !active}
                >
                  <View style={styles.modalItemRow}>
                    <View style={[styles.dot, { backgroundColor: s.color }]} />
                    <View>
                      <Text
                        style={[
                          styles.modalItemText,
                          active && { color: COLORS.primary },
                        ]}
                      >
                        {displayLabel}
                      </Text>
                      {isRiderOnly && !active && (
                        <Text
                          style={{
                            fontSize: FONTS.sizes.xs,
                            color: COLORS.gray[400],
                            marginTop: 2,
                          }}
                        >
                          Rider will update this
                        </Text>
                      )}
                    </View>
                  </View>
                  {active && (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={COLORS.primary}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal
        transparent
        visible={riderModal}
        animationType="slide"
        onRequestClose={() => setRiderModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setRiderModal(false)}
        >
          <TouchableOpacity
            style={[styles.modalCard, { maxHeight: "80%" }]}
            activeOpacity={1}
          >
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => {
                  if (riderModalMode !== "choose") {
                    setRiderModalMode("choose");
                    setSelectedRider(null);
                  } else {
                    setRiderModal(false);
                  }
                }}
              >
                <Ionicons
                  name={riderModalMode !== "choose" ? "arrow-back" : "close"}
                  size={22}
                  color={COLORS.gray[500]}
                />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>
                {riderModalMode === "choose"
                  ? "Assign Rider"
                  : riderModalMode === "in-app"
                    ? "Select In-App Rider"
                    : "External Rider Details"}
              </Text>
              <View style={{ width: 22 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {riderModalMode === "choose" && (
                <View style={{ gap: SPACING.md }}>
                  <Text style={styles.modalSubtext}>
                    Choose how you&apos;d like to handle delivery for this
                    order.
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.riderOptionCard,
                      { borderColor: COLORS.primary + "30" },
                    ]}
                    onPress={() => {
                      setRiderModal(false);
                      browseRiders();
                    }}
                  >
                    <View
                      style={[
                        styles.riderOptionIcon,
                        { backgroundColor: COLORS.primary + "15" },
                      ]}
                    >
                      <Ionicons
                        name="chatbubbles-outline"
                        size={24}
                        color={COLORS.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.riderOptionTitle}>
                        Browse & Message First
                      </Text>
                      <Text style={styles.riderOptionDesc}>
                        View available riders, check their profiles, and message
                        them before making a decision.
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={COLORS.gray[400]}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.riderOptionCard}
                    onPress={handleChooseInApp}
                  >
                    <View style={styles.riderOptionIcon}>
                      <Ionicons
                        name="people-outline"
                        size={24}
                        color={COLORS.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.riderOptionTitle}>
                        Assign In-App Rider
                      </Text>
                      <Text style={styles.riderOptionDesc}>
                        Select and assign directly. The rider must accept before
                        pickup.
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={COLORS.gray[400]}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.riderOptionCard}
                    onPress={handleChooseExternal}
                  >
                    <View
                      style={[
                        styles.riderOptionIcon,
                        { backgroundColor: "#FEF3C7" },
                      ]}
                    >
                      <Ionicons
                        name="person-outline"
                        size={24}
                        color="#F59E0B"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.riderOptionTitle}>
                        External Rider
                      </Text>
                      <Text style={styles.riderOptionDesc}>
                        Use your own rider. You&apos;ll manage status updates
                        manually.
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={COLORS.gray[400]}
                    />
                  </TouchableOpacity>
                </View>
              )}

              {riderModalMode === "in-app" && (
                <View style={{ gap: SPACING.md }}>
                  {loading ? (
                    <View style={{ padding: SPACING.xl, alignItems: "center" }}>
                      <ActivityIndicator color={COLORS.primary} />
                      <Text
                        style={{
                          marginTop: SPACING.sm,
                          color: COLORS.gray[500],
                        }}
                      >
                        Finding available riders…
                      </Text>
                    </View>
                  ) : availableRiders.length === 0 ? (
                    <View style={{ padding: SPACING.xl, alignItems: "center" }}>
                      <Ionicons
                        name="sad-outline"
                        size={40}
                        color={COLORS.gray[300]}
                      />
                      <Text
                        style={{
                          marginTop: SPACING.sm,
                          color: COLORS.gray[500],
                          textAlign: "center",
                        }}
                      >
                        No available riders right now. Try external rider or
                        browse and message riders.
                      </Text>
                      <View
                        style={{
                          flexDirection: "row",
                          gap: SPACING.sm,
                          marginTop: SPACING.md,
                        }}
                      >
                        <TouchableOpacity
                          style={styles.callBtn}
                          onPress={() => {
                            setRiderModal(false);
                            browseRiders();
                          }}
                        >
                          <Ionicons
                            name="chatbubbles-outline"
                            size={16}
                            color={COLORS.primary}
                          />
                          <Text style={styles.callBtnText}>Browse Riders</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.callBtn}
                          onPress={handleChooseExternal}
                        >
                          <Ionicons
                            name="person-outline"
                            size={16}
                            color={COLORS.primary}
                          />
                          <Text style={styles.callBtnText}>External</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <>
                      <Text style={styles.modalSubtext}>
                        {availableRiders.length} rider
                        {availableRiders.length > 1 ? "s" : ""} available. Tap a
                        rider to select, or message them first.
                      </Text>

                      {availableRiders.map((rider) => {
                        const isSelected = selectedRider?.id === rider.id;
                        return (
                          <View key={rider.id}>
                            <TouchableOpacity
                              style={[
                                styles.riderCard,
                                isSelected && styles.riderCardSelected,
                              ]}
                              onPress={() => setSelectedRider(rider)}
                            >
                              <View style={styles.riderAvatar}>
                                <Ionicons
                                  name="person"
                                  size={20}
                                  color={COLORS.gray[400]}
                                />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.riderCardName}>
                                  {rider.user.fullName}
                                </Text>
                                <Text style={styles.riderCardMeta}>
                                  {rider.vehicleType}
                                  {rider.vehiclePlateNumber
                                    ? ` • ${rider.vehiclePlateNumber}`
                                    : ""}
                                </Text>
                                <Text style={styles.riderCardMeta}>
                                  ⭐ {rider.rating.toFixed(1)} •{" "}
                                  {rider.totalDeliveries} deliveries
                                </Text>
                              </View>

                              <View style={{ alignItems: "center", gap: 4 }}>
                                {isSelected && (
                                  <Ionicons
                                    name="checkmark-circle"
                                    size={24}
                                    color={COLORS.primary}
                                  />
                                )}
                                <TouchableOpacity
                                  style={styles.riderCardMsgBtn}
                                  onPress={(e) => {
                                    e.stopPropagation();
                                    setRiderModal(false);
                                    messageRider(
                                      rider.userId,
                                      rider.user.fullName,
                                    );
                                  }}
                                >
                                  <Ionicons
                                    name="chatbubble-outline"
                                    size={14}
                                    color={COLORS.primary}
                                  />
                                </TouchableOpacity>
                              </View>
                            </TouchableOpacity>
                          </View>
                        );
                      })}

                      {selectedRider && (
                        <View style={{ marginTop: SPACING.sm }}>
                          <Button
                            title={`Request ${selectedRider.user.fullName}`}
                            onPress={handleAssignInAppRider}
                            fullWidth
                            loading={loading}
                          />
                          <Text
                            style={{
                              textAlign: "center",
                              marginTop: SPACING.sm,
                              fontSize: FONTS.sizes.xs,
                              color: COLORS.gray[500],
                            }}
                          >
                            The rider will be notified and must accept
                          </Text>
                        </View>
                      )}
                    </>
                  )}
                </View>
              )}

              {riderModalMode === "external" && (
                <View style={{ gap: SPACING.md }}>
                  <Text style={styles.modalSubtext}>
                    Enter the details of the external rider or delivery company.
                  </Text>

                  <View>
                    <Text style={styles.inputLabel}>
                      Rider / Company Name *
                    </Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. John Doe or Bolt Delivery"
                      placeholderTextColor={COLORS.gray[400]}
                      value={extRiderName}
                      onChangeText={setExtRiderName}
                    />
                  </View>

                  <View>
                    <Text style={styles.inputLabel}>
                      Company Name (optional)
                    </Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. Express Logistics"
                      placeholderTextColor={COLORS.gray[400]}
                      value={extCompany}
                      onChangeText={setExtCompany}
                    />
                  </View>

                  <View>
                    <Text style={styles.inputLabel}>Phone Number *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. 0241234567"
                      placeholderTextColor={COLORS.gray[400]}
                      keyboardType="phone-pad"
                      value={extPhone}
                      onChangeText={setExtPhone}
                    />
                  </View>

                  <Button
                    title="Assign External Rider"
                    onPress={handleAssignExternalRider}
                    fullWidth
                    loading={loading}
                  />
                </View>
              )}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <ReviewModal
        visible={riderReviewModalVisible}
        onClose={() => setRiderReviewModalVisible(false)}
        onSubmit={handleSubmitRiderReview}
        title="Rate Delivery Rider"
        subtitle={riderReviewData?.riderName}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  headerSub: {
    marginTop: 2,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "700",
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  statusChip: {
    backgroundColor: COLORS.primary + "10",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  statusChipText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "900",
    color: COLORS.primary,
  },
  helperBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    backgroundColor: COLORS.primary + "08",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primary + "20",
  },
  helperBannerText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    lineHeight: 20,
    fontWeight: "600",
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  summaryBox: {
    width: "48%",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  summaryLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "700",
  },
  summaryValue: {
    marginTop: 4,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[800],
    fontWeight: "800",
  },
  callBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary + "10",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
  },
  callBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "800",
    color: COLORS.primary,
  },
  buyerName: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.lg,
    fontWeight: "900",
    color: COLORS.gray[800],
  },
  buyerMeta: {
    marginTop: 4,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "600",
  },
  buyerMetaFlex: {
    flex: 1,
    marginTop: 4,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "600",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: 6,
  },
  riderInfoBox: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  riderStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: SPACING.sm,
  },
  riderStatusText: { fontSize: FONTS.sizes.xs, fontWeight: "800" },
  riderName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  riderMeta: {
    marginTop: 2,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
  },
  riderNote: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontStyle: "italic",
    lineHeight: 16,
  },
  riderPhoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  riderPhoneText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "700",
  },
  riderStatsRow: {
    flexDirection: "row",
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  riderStat: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "600",
  },
  riderActionHint: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: SPACING.md,
    padding: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  riderActionHintText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[600],
    lineHeight: 16,
  },
  riderContactRow: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  riderContactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary + "10",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
  },
  riderContactBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  messageRiderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary + "10",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
    marginTop: SPACING.sm,
    alignSelf: "flex-start",
  },
  messageRiderBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  sectionSubtitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[600],
    marginBottom: SPACING.sm,
  },
  rejectedRow: {
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  rejectedName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[700],
  },
  rejectedReason: { fontSize: FONTS.sizes.xs, color: "#EF4444", marginTop: 2 },
  noRiderBox: {
    marginTop: SPACING.md,
    alignItems: "center",
    padding: SPACING.lg,
  },
  noRiderText: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 20,
  },
  noRiderActions: {
    marginTop: SPACING.md,
    alignItems: "center",
    gap: SPACING.sm,
  },
  browseRidersBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primary + "10",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.primary + "20",
  },
  browseRidersBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  browseLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
  },
  browseLinkText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[600],
    lineHeight: 16,
  },
  timelineContainer: {
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  timelineTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "800",
    color: COLORS.gray[700],
    marginBottom: SPACING.md,
  },
  timelineStep: { flexDirection: "row", minHeight: 40 },
  timelineIndicator: {
    alignItems: "center",
    width: 24,
    marginRight: SPACING.sm,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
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
    minHeight: 16,
  },
  timelineLineDone: { backgroundColor: "#10B981" },
  timelineContent: { flex: 1, paddingBottom: SPACING.md },
  timelineLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[500],
  },
  timelineLabelDone: { color: COLORS.gray[800], fontWeight: "800" },
  timelineDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  cancelLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  cancelLinkText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: "#EF4444",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  itemThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  itemName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  itemMeta: {
    marginTop: 2,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  itemPrice: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "900",
    color: COLORS.primary,
  },
  helper: {
    marginTop: 6,
    marginBottom: SPACING.md,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    lineHeight: 18,
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },
  smallBtn: {
    height: 48,
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
  },
  smallBtnText: { fontSize: FONTS.sizes.md, fontWeight: "900" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "900",
    color: COLORS.gray[800],
  },
  modalSubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    lineHeight: 20,
  },
  modalInfoBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: COLORS.primary + "08",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
  },
  modalInfoText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    lineHeight: 16,
  },
  modalItem: {
    paddingVertical: SPACING.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  modalItemActive: {
    backgroundColor: COLORS.primary + "08",
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  modalItemRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  modalItemText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[700],
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  riderOptionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.lg,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  riderOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
  },
  riderOptionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  riderOptionDesc: {
    marginTop: 2,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    lineHeight: 16,
  },
  riderCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.gray[100],
  },
  riderCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "05",
  },
  riderAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
  },
  riderCardName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  riderCardMeta: {
    marginTop: 2,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
  },
  riderCardMsgBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  inputLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[700],
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    backgroundColor: COLORS.white,
    marginBottom: SPACING.sm,
  },

  reviewSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginBottom: SPACING.md,
    lineHeight: 20,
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
  riderReviewAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  riderReviewInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  riderReviewName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[800],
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
  reviewedRiderCard: {
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  reviewedRiderHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  reviewedRiderName: {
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
  reviewedBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#10B981",
  },
  reviewComment: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontStyle: "italic",
    marginTop: SPACING.sm,
    lineHeight: 18,
  },
  reviewDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: SPACING.xs,
  },
});
