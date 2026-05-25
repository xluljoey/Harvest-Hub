/* eslint-disable react-hooks/exhaustive-deps */

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useRiderDeliveryStore } from "@/store/riderDeliveryStore";
import { DeliveryStatus, RiderOrder } from "@/types";

type ScreenMode =
  | "pending_assignment"
  | "active_order"
  | "loading"
  | "not_found";

interface DisplayPickup {
  farmName: string;
  farmerName: string;
  address: string;
  phone: string;
}

interface DisplayDropoff {
  buyerName: string;
  address: string;
  phone: string;
}

interface DisplayItem {
  name: string;
  quantity: number;
  unit: string;
  price?: number;
}

interface DisplayData {
  orderId: string;
  orderNumber: string;
  status: DeliveryStatus;
  createdAt: string;
  assignmentId?: string;
  deliveryId?: string;
  pickup: DisplayPickup;
  dropoff: DisplayDropoff;
  items: DisplayItem[];
  deliveryNote: string;
  totalAmount: number;
}

const STATUS_STEPS: {
  status: DeliveryStatus;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { status: "ACCEPTED", label: "Accepted", icon: "checkmark-circle" },
  { status: "PICKING_UP", label: "Picking Up", icon: "navigate" },
  { status: "PICKED_UP", label: "Picked Up", icon: "cube" },
  { status: "IN_TRANSIT", label: "In Transit", icon: "bicycle" },
  { status: "DELIVERED", label: "Delivered", icon: "checkmark-done" },
];

const ACTIVE_STATUSES: DeliveryStatus[] = [
  "ACCEPTED",
  "PICKING_UP",
  "PICKED_UP",
  "IN_TRANSIT",
];

export default function DeliveryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    pendingAssignments,
    orders,
    pendingLoading,
    ordersLoading,
    fetchPendingAssignments,
    fetchOrders,
    acceptAssignment,
    rejectAssignment,
    updateDeliveryStatus,
  } = useRiderDeliveryStore();

  const [actionLoading, setActionLoading] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [initialLoadDone, setInitialLoadDone] = useState(false);

  useEffect(() => {
    const load = async () => {
      await Promise.all([fetchPendingAssignments(), fetchOrders()]);
      setInitialLoadDone(true);
    };
    load();
  }, []);

  const pendingAssignment = useMemo(() => {
    if (!id) return null;
    return pendingAssignments.find(
      (a: any) => a.id === id || a.orderId === id || a.order?.id === id,
    ) as any | null;
  }, [id, pendingAssignments]);

  const order = useMemo((): RiderOrder | null => {
    if (!id) return null;
    return orders.find((o) => o.id === id) || null;
  }, [id, orders]);

  const screenMode: ScreenMode = useMemo(() => {
    if (!initialLoadDone && (pendingLoading || ordersLoading)) return "loading";
    if (pendingAssignment) return "pending_assignment";
    if (order) return "active_order";
    if (!initialLoadDone) return "loading";
    return "not_found";
  }, [
    pendingAssignment,
    order,
    initialLoadDone,
    pendingLoading,
    ordersLoading,
  ]);

  const displayData: DisplayData | null = useMemo(() => {
    if (screenMode === "pending_assignment" && pendingAssignment) {
      const o = pendingAssignment.order;
      const firstItem = o?.items?.[0];
      const farmProfile = firstItem?.product?.farmerProfile;

      return {
        orderId: o?.id || "",
        orderNumber: `#${(o?.id || "").slice(-8).toUpperCase()}`,
        status: "PENDING" as DeliveryStatus,
        createdAt: pendingAssignment.createdAt,
        assignmentId: pendingAssignment.id,
        pickup: {
          farmName: farmProfile?.farmName || "Farm",
          farmerName: farmProfile?.user?.name || "Farmer",
          address:
            farmProfile?.address || farmProfile?.location || "Pickup location",
          phone: farmProfile?.user?.phone || farmProfile?.phone || "",
        },
        dropoff: {
          buyerName: o?.contactName || "Customer",
          address: o?.deliveryAddress || "Delivery address",
          phone: o?.contactPhone || "",
        },
        items:
          o?.items?.map((item: any) => ({
            name: item.product?.name || "Item",
            quantity: item.quantity,
            unit: item.product?.unit || "pcs",
            price: item.price,
          })) || [],
        deliveryNote: o?.deliveryNote || o?.notes || "",
        totalAmount: o?.totalAmount || 0,
      };
    }

    if (screenMode === "active_order" && order) {
      const firstItem = order.items?.[0];
      const farmProfile = firstItem?.product?.farmerProfile;

      return {
        orderId: order.id,
        orderNumber: `#${order.id.slice(-8).toUpperCase()}`,
        status: order.delivery?.status || ("PENDING" as DeliveryStatus),
        createdAt: order.createdAt,
        deliveryId: order.delivery?.id,
        pickup: {
          farmName: farmProfile?.farmName || "Farm",
          farmerName: farmProfile?.user?.fullName || "Farmer",
          address:
            farmProfile?.location || farmProfile?.region || "Pickup location",
          phone: farmProfile?.user?.phone || farmProfile?.user?.phone || "",
        },
        dropoff: {
          buyerName: order.contactName || "Customer",
          address: order.deliveryAddress || "Delivery address",
          phone: order.contactPhone || "",
        },
        items: order.items.map((item) => ({
          name: item.product?.name || "Item",
          quantity: item.quantity,
          unit: item.product?.unit || "pcs",
          price: item.product.price,
        })),
        deliveryNote: (order as any).deliveryNote || "",
        totalAmount: order.totalAmount || 0,
      };
    }

    return null;
  }, [screenMode, pendingAssignment, order]);

  const currentStepIndex = useMemo(() => {
    if (!displayData) return -1;
    if (displayData.status === "PENDING") return -1;
    return STATUS_STEPS.findIndex((s) => s.status === displayData.status);
  }, [displayData]);

  const isActiveDelivery =
    displayData != null && ACTIVE_STATUSES.includes(displayData.status);

  const handleAccept = async () => {
    if (!displayData?.assignmentId) return;

    Alert.alert(
      "Accept Delivery",
      "Are you sure you want to accept this delivery?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept",
          onPress: async () => {
            setActionLoading(true);
            try {
              await acceptAssignment(displayData.assignmentId!);
              await Promise.all([fetchOrders(), fetchPendingAssignments()]);
              Alert.alert(
                "Delivery Accepted! 🎉",
                "You can now start the pickup.",
                [{ text: "Let's Go!" }],
              );
            } catch (error: any) {
              Alert.alert(
                "Error",
                error?.message || "Failed to accept. Try again.",
              );
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  };

  const handleReject = async () => {
    if (!displayData?.assignmentId || !rejectReason.trim()) {
      Alert.alert("Error", "Please provide a reason.");
      return;
    }

    Alert.alert("Decline Delivery", "Are you sure?", [
      { text: "Go Back", style: "cancel" },
      {
        text: "Decline",
        style: "destructive",
        onPress: async () => {
          setActionLoading(true);
          try {
            await rejectAssignment(displayData.assignmentId!, rejectReason);
            setShowRejectModal(false);
            await fetchPendingAssignments();
            Alert.alert("Declined", "The delivery has been declined.", [
              { text: "OK", onPress: () => router.back() },
            ]);
          } catch (error: any) {
            Alert.alert(
              "Error",
              error?.message || "Failed to decline. Try again.",
            );
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const handleNextStep = async () => {
    if (!displayData?.deliveryId || !displayData?.orderId) return;

    if (displayData.status === "IN_TRANSIT") {
      setShowCompleteModal(true);
      return;
    }

    const nextStatusMap: Partial<Record<DeliveryStatus, DeliveryStatus>> = {
      ACCEPTED: "PICKING_UP",
      PICKING_UP: "PICKED_UP",
      PICKED_UP: "IN_TRANSIT",
    };

    const nextStatus = nextStatusMap[displayData.status];
    if (!nextStatus) return;

    setActionLoading(true);
    try {
      await updateDeliveryStatus(
        displayData.deliveryId!,
        displayData.orderId,
        nextStatus,
      );
      await fetchOrders();
    } catch (error: any) {
      Alert.alert("Error", error?.message || "Failed to update. Try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!displayData?.deliveryId || !displayData?.orderId) return;

    setActionLoading(true);
    try {
      await updateDeliveryStatus(
        displayData.deliveryId!,
        displayData.orderId,
        "DELIVERED",
        deliveryNote || undefined,
      );
      setShowCompleteModal(false);
      Alert.alert("Delivery Completed!", "Great job!", [
        {
          text: "Back to Deliveries",
          onPress: () => router.replace("/(rider)/(tabs)/orders"),
        },
      ]);
    } catch (error: any) {
      Alert.alert("Error", error?.message || "Failed to complete. Try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelDelivery = async () => {
    if (
      !displayData?.deliveryId ||
      !displayData?.orderId ||
      !cancelReason.trim()
    ) {
      Alert.alert("Error", "Please provide a reason.");
      return;
    }

    Alert.alert("Cancel Delivery", "This may affect your rating.", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, Cancel",
        style: "destructive",
        onPress: async () => {
          setActionLoading(true);
          try {
            await updateDeliveryStatus(
              displayData.deliveryId!,
              displayData.orderId,
              "CANCELLED",
              cancelReason,
            );
            setShowCancelModal(false);
            router.replace("/(rider)/(tabs)/orders");
          } catch (error: any) {
            Alert.alert(
              "Error",
              error?.message || "Failed to cancel. Try again.",
            );
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const handleCall = (phone: string) => {
    if (phone) {
      Linking.openURL(`tel:${phone}`);
    } else {
      Alert.alert("No Phone", "Phone number not available.");
    }
  };

  const handleNavigate = (address: string) => {
    const encoded = encodeURIComponent(address);
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encoded}`,
    );
  };

  const getNextActionConfig = () => {
    if (!displayData) return null;
    const map: Record<
      string,
      {
        label: string;
        icon: keyof typeof Ionicons.glyphMap;
        colors: [string, string];
      }
    > = {
      ACCEPTED: {
        label: "Start Pickup",
        icon: "navigate",
        colors: [COLORS.secondary, "#2D8A6E"],
      },
      PICKING_UP: {
        label: "Confirm Pickup",
        icon: "cube",
        colors: ["#8B5CF6", "#7C3AED"],
      },
      PICKED_UP: {
        label: "Start Delivery",
        icon: "bicycle",
        colors: [COLORS.secondary, "#2D8A6E"],
      },
      IN_TRANSIT: {
        label: "Complete Delivery",
        icon: "checkmark-done",
        colors: [COLORS.success, "#059669"],
      },
    };
    return map[displayData.status] || null;
  };

  const getHeadingInfo = () => {
    if (!displayData) return null;
    const isDropoff =
      displayData.status === "PICKED_UP" || displayData.status === "IN_TRANSIT";
    return {
      label: isDropoff ? "Delivering to" : "Picking up from",
      name: isDropoff
        ? displayData.dropoff.buyerName
        : displayData.pickup.farmName,
      address: isDropoff
        ? displayData.dropoff.address
        : displayData.pickup.address,
      phone: isDropoff ? displayData.dropoff.phone : displayData.pickup.phone,
      color: isDropoff ? COLORS.primary : COLORS.success,
      icon: (isDropoff
        ? "location"
        : "navigate") as keyof typeof Ionicons.glyphMap,
    };
  };

  if (screenMode === "loading") {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.centerContainer}>
          <View style={styles.loadingSpinner}>
            <ActivityIndicator size="large" color={COLORS.secondary} />
          </View>
          <Text style={styles.loadingText}>Loading delivery details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (screenMode === "not_found" || !displayData) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Delivery</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centerContainer}>
          <View style={styles.notFoundIcon}>
            <Ionicons
              name="search-outline"
              size={48}
              color={COLORS.gray[300]}
            />
          </View>
          <Text style={styles.notFoundTitle}>Delivery Not Found</Text>
          <Text style={styles.notFoundMessage}>
            This delivery may have been reassigned or is no longer available.
          </Text>
          <TouchableOpacity
            style={styles.notFoundButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back-outline"
              size={18}
              color={COLORS.white}
            />
            <Text style={styles.notFoundButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (screenMode === "pending_assignment") {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <View style={styles.headerCenterCol}>
            <Text style={styles.headerTitle}>Delivery Request</Text>
            <Text style={styles.headerSub}>{displayData.orderNumber}</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollPad}
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={["#FEF3C7", "#FDE68A"]}
            style={styles.requestBanner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.bannerIconWrap}>
              <Ionicons name="notifications" size={28} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.bannerTitle}>New Delivery Request</Text>
              <Text style={styles.bannerMsg}>
                A farmer has requested you to deliver this order. Review the
                details and respond below.
              </Text>
            </View>
          </LinearGradient>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Route</Text>
            <View style={styles.routeRow}>
              <View style={styles.routeTimeline}>
                <View
                  style={[styles.routeDot, { backgroundColor: COLORS.success }]}
                >
                  <Ionicons name="storefront" size={11} color={COLORS.white} />
                </View>
                <View style={styles.routeLine} />
                <View
                  style={[
                    styles.routeDot,
                    { backgroundColor: COLORS.secondary },
                  ]}
                >
                  <Ionicons name="location" size={11} color={COLORS.white} />
                </View>
              </View>
              <View style={styles.routeStops}>
                <View>
                  <Text style={styles.routeLabel}>PICKUP FROM</Text>
                  <Text style={styles.routeName}>
                    {displayData.pickup.farmName}
                  </Text>
                  <Text style={styles.routeAddr}>
                    {displayData.pickup.address}
                  </Text>
                  {displayData.pickup.phone ? (
                    <TouchableOpacity
                      style={styles.phoneBtn}
                      onPress={() => handleCall(displayData.pickup.phone)}
                    >
                      <Ionicons
                        name="call-outline"
                        size={13}
                        color={COLORS.primary}
                      />
                      <Text style={styles.phoneTxt}>
                        {displayData.pickup.phone}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <View style={{ marginTop: SPACING.lg }}>
                  <Text style={styles.routeLabel}>DELIVER TO</Text>
                  <Text style={styles.routeName}>
                    {displayData.dropoff.buyerName}
                  </Text>
                  <Text style={styles.routeAddr}>
                    {displayData.dropoff.address}
                  </Text>
                  {displayData.dropoff.phone ? (
                    <TouchableOpacity
                      style={styles.phoneBtn}
                      onPress={() => handleCall(displayData.dropoff.phone)}
                    >
                      <Ionicons
                        name="call-outline"
                        size={13}
                        color={COLORS.primary}
                      />
                      <Text style={styles.phoneTxt}>
                        {displayData.dropoff.phone}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Items ({displayData.items.length})
            </Text>
            {displayData.items.map((item, idx) => (
              <View key={idx} style={styles.itemRow}>
                <View style={styles.itemIcon}>
                  <Ionicons name="cube" size={15} color={COLORS.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemQty}>
                    {item.quantity} {item.unit}
                  </Text>
                </View>
                {item.price ? (
                  <Text style={styles.itemPrice}>
                    KSh {item.price.toLocaleString()}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>

          {displayData.deliveryNote ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Special Instructions</Text>
              <View style={styles.notesBox}>
                <Ionicons
                  name="document-text-outline"
                  size={16}
                  color={COLORS.gray[500]}
                />
                <Text style={styles.notesTxt}>{displayData.deliveryNote}</Text>
              </View>
            </View>
          ) : null}

          <View style={{ height: 160 }} />
        </ScrollView>
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.declineBtn}
            onPress={() => setShowRejectModal(true)}
            disabled={actionLoading}
          >
            <Ionicons
              name="close-circle-outline"
              size={20}
              color={COLORS.error}
            />
            <Text style={styles.declineTxt}>Decline</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.acceptBtn}
            onPress={handleAccept}
            disabled={actionLoading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[COLORS.success, "#059669"]}
              style={styles.acceptGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {actionLoading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={COLORS.white}
                  />
                  <Text style={styles.acceptTxt}>Accept Delivery</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
        <Modal
          visible={showRejectModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowRejectModal(false)}
        >
          <TouchableOpacity
            style={styles.overlay}
            activeOpacity={1}
            onPress={() => setShowRejectModal(false)}
          >
            <TouchableOpacity style={styles.modal} activeOpacity={1}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHead}>
                <View style={styles.modalWarnIcon}>
                  <Ionicons name="close" size={30} color={COLORS.white} />
                </View>
                <Text style={styles.modalTitle}>Decline Delivery?</Text>
                <Text style={styles.modalSub}>
                  Let the farmer know why you can&apos;t take this delivery.
                </Text>
              </View>

              <Text style={styles.fieldLabel}>Reason</Text>
              <View style={styles.chips}>
                {[
                  "Too far away",
                  "Not available",
                  "Vehicle issue",
                  "Schedule conflict",
                ].map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[
                      styles.chip,
                      rejectReason === r && styles.chipActive,
                    ]}
                    onPress={() => setRejectReason(r)}
                  >
                    <Text
                      style={[
                        styles.chipTxt,
                        rejectReason === r && styles.chipTxtActive,
                      ]}
                    >
                      {r}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={styles.input}
                placeholder="Or type your reason..."
                placeholderTextColor={COLORS.gray[400]}
                value={rejectReason}
                onChangeText={setRejectReason}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              <View style={styles.modalBtns}>
                <TouchableOpacity
                  style={styles.modalSecBtn}
                  onPress={() => setShowRejectModal(false)}
                >
                  <Text style={styles.modalSecTxt}>Go Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalDangerBtn,
                    !rejectReason.trim() && styles.modalBtnDisabled,
                  ]}
                  onPress={handleReject}
                  disabled={!rejectReason.trim() || actionLoading}
                >
                  {actionLoading ? (
                    <ActivityIndicator color={COLORS.white} size="small" />
                  ) : (
                    <Text style={styles.modalDangerTxt}>Decline</Text>
                  )}
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    );
  }

  const headingInfo = getHeadingInfo();
  const nextAction = getNextActionConfig();

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <View style={styles.headerCenterCol}>
          <Text style={styles.headerTitle}>
            {displayData.status === "DELIVERED"
              ? "Completed"
              : displayData.status === "CANCELLED"
                ? "Cancelled"
                : "Active Delivery"}
          </Text>
          <Text style={styles.headerSub}>{displayData.orderNumber}</Text>
        </View>
        {isActiveDelivery ? (
          <TouchableOpacity
            style={[styles.headerBtn, styles.headerBtnDanger]}
            onPress={() => setShowCancelModal(true)}
          >
            <Ionicons
              name="close-circle-outline"
              size={22}
              color={COLORS.error}
            />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollPad}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Progress</Text>
          <View style={styles.stepsRow}>
            {STATUS_STEPS.map((step, idx) => {
              const done = idx < currentStepIndex;
              const current = idx === currentStepIndex;
              return (
                <View key={step.status} style={styles.stepItem}>
                  <View style={styles.stepIconWrap}>
                    <View
                      style={[
                        styles.stepCircle,
                        done && styles.stepDone,
                        current && styles.stepCurrent,
                      ]}
                    >
                      {done ? (
                        <Ionicons
                          name="checkmark"
                          size={14}
                          color={COLORS.white}
                        />
                      ) : (
                        <Ionicons
                          name={step.icon}
                          size={14}
                          color={current ? COLORS.white : COLORS.gray[400]}
                        />
                      )}
                    </View>
                    {idx < STATUS_STEPS.length - 1 && (
                      <View
                        style={[styles.stepLine, done && styles.stepLineDone]}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.stepTxt,
                      done && { color: COLORS.success, fontWeight: "600" },
                      current && { color: COLORS.secondary, fontWeight: "700" },
                    ]}
                    numberOfLines={2}
                  >
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
        {isActiveDelivery && headingInfo && (
          <View style={styles.card}>
            <View style={styles.headRow}>
              <View
                style={[
                  styles.headBadge,
                  { backgroundColor: headingInfo.color + "15" },
                ]}
              >
                <Ionicons
                  name={headingInfo.icon}
                  size={20}
                  color={headingInfo.color}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.headLabel}>{headingInfo.label}</Text>
                <Text style={styles.headName}>{headingInfo.name}</Text>
              </View>
            </View>
            <Text style={styles.headAddr}>{headingInfo.address}</Text>
            <View style={styles.headActions}>
              <TouchableOpacity
                style={styles.headCallBtn}
                onPress={() => handleCall(headingInfo.phone)}
              >
                <Ionicons name="call" size={18} color={COLORS.primary} />
                <Text style={styles.headCallTxt}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headNavBtn}
                onPress={() => handleNavigate(headingInfo.address)}
              >
                <Ionicons name="navigate" size={18} color={COLORS.white} />
                <Text style={styles.headNavTxt}>Navigate</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Details</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pickup</Text>
            <DetailRow icon="storefront" text={displayData.pickup.farmName} />
            <DetailRow icon="person" text={displayData.pickup.farmerName} />
            <DetailRow icon="location" text={displayData.pickup.address} />
            {displayData.pickup.phone ? (
              <TouchableOpacity
                style={styles.phoneBtn}
                onPress={() => handleCall(displayData.pickup.phone)}
              >
                <Ionicons
                  name="call-outline"
                  size={14}
                  color={COLORS.primary}
                />
                <Text style={styles.phoneTxt}>{displayData.pickup.phone}</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.divider} />

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Drop-off</Text>
            <DetailRow icon="person" text={displayData.dropoff.buyerName} />
            <DetailRow icon="location" text={displayData.dropoff.address} />
            {displayData.dropoff.phone ? (
              <TouchableOpacity
                style={styles.phoneBtn}
                onPress={() => handleCall(displayData.dropoff.phone)}
              >
                <Ionicons
                  name="call-outline"
                  size={14}
                  color={COLORS.primary}
                />
                <Text style={styles.phoneTxt}>{displayData.dropoff.phone}</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.divider} />

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Items ({displayData.items.length})
            </Text>
            {displayData.items.map((item, idx) => (
              <View key={idx} style={styles.itemRow}>
                <View style={styles.itemIcon}>
                  <Ionicons name="cube" size={15} color={COLORS.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemQty}>
                    {item.quantity} {item.unit}
                  </Text>
                </View>
                {item.price ? (
                  <Text style={styles.itemPrice}>
                    KSh {item.price.toLocaleString()}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>

          {displayData.deliveryNote ? (
            <>
              <View style={styles.divider} />
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Special Instructions</Text>
                <View style={styles.notesBox}>
                  <Ionicons
                    name="document-text-outline"
                    size={16}
                    color={COLORS.gray[500]}
                  />
                  <Text style={styles.notesTxt}>
                    {displayData.deliveryNote}
                  </Text>
                </View>
              </View>
            </>
          ) : null}
        </View>

        {displayData.status === "DELIVERED" && (
          <LinearGradient
            colors={[COLORS.success, "#059669"]}
            style={styles.statusBanner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="checkmark-done" size={28} color={COLORS.white} />
            <View style={{ flex: 1 }}>
              <Text style={styles.statusBannerTitle}>Delivery Completed!</Text>
              <Text style={styles.statusBannerMsg}>
                This delivery was successfully completed.
              </Text>
            </View>
          </LinearGradient>
        )}

        {displayData.status === "CANCELLED" && (
          <View style={[styles.statusBanner, styles.cancelBanner]}>
            <Ionicons name="close-circle" size={28} color={COLORS.error} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.statusBannerTitle, { color: COLORS.error }]}>
                Delivery Cancelled
              </Text>
              <Text style={styles.statusBannerMsg}>
                This delivery was cancelled.
              </Text>
            </View>
          </View>
        )}

        <View style={{ height: isActiveDelivery ? 140 : 40 }} />
      </ScrollView>
      {isActiveDelivery && nextAction && (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.nextActionWrap}
            onPress={handleNextStep}
            disabled={actionLoading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={nextAction.colors}
              style={styles.nextActionGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {actionLoading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Ionicons
                    name={nextAction.icon}
                    size={22}
                    color={COLORS.white}
                  />
                  <Text style={styles.nextActionTxt}>{nextAction.label}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color="rgba(255,255,255,0.6)"
                  />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      <Modal
        visible={showCancelModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCancelModal(false)}
      >
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setShowCancelModal(false)}
        >
          <TouchableOpacity style={styles.modal} activeOpacity={1}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHead}>
              <View style={styles.modalWarnIcon}>
                <Ionicons name="warning" size={30} color={COLORS.white} />
              </View>
              <Text style={styles.modalTitle}>Cancel Delivery?</Text>
              <Text style={styles.modalSub}>
                Frequent cancellations may affect your rating.
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Reason for cancellation</Text>
            <View style={styles.chips}>
              {[
                "Vehicle breakdown",
                "Emergency",
                "Can't find address",
                "Customer unreachable",
              ].map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.chip, cancelReason === r && styles.chipActive]}
                  onPress={() => setCancelReason(r)}
                >
                  <Text
                    style={[
                      styles.chipTxt,
                      cancelReason === r && styles.chipTxtActive,
                    ]}
                  >
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Or type your reason..."
              placeholderTextColor={COLORS.gray[400]}
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalSecBtn}
                onPress={() => setShowCancelModal(false)}
              >
                <Text style={styles.modalSecTxt}>Go Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalDangerBtn,
                  !cancelReason.trim() && styles.modalBtnDisabled,
                ]}
                onPress={handleCancelDelivery}
                disabled={!cancelReason.trim() || actionLoading}
              >
                {actionLoading ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <Text style={styles.modalDangerTxt}>Cancel Delivery</Text>
                )}
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showCompleteModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCompleteModal(false)}
      >
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setShowCompleteModal(false)}
        >
          <TouchableOpacity style={styles.modal} activeOpacity={1}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHead}>
              <View style={styles.modalSuccIcon}>
                <Ionicons name="checkmark" size={30} color={COLORS.white} />
              </View>
              <Text style={styles.modalTitle}>Complete Delivery</Text>
              <Text style={styles.modalSub}>
                Confirm all items delivered to {displayData.dropoff.buyerName}.
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Delivery Note (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Any notes about the delivery..."
              placeholderTextColor={COLORS.gray[400]}
              value={deliveryNote}
              onChangeText={setDeliveryNote}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={styles.completeWrap}
              onPress={handleComplete}
              disabled={actionLoading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[COLORS.success, "#059669"]}
                style={styles.completeGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {actionLoading ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <>
                    <Ionicons
                      name="checkmark-done"
                      size={22}
                      color={COLORS.white}
                    />
                    <Text style={styles.completeTxt}>
                      Confirm Delivery Complete
                    </Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalBackBtn}
              onPress={() => setShowCompleteModal(false)}
            >
              <Text style={styles.modalBackTxt}>Go Back</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

function DetailRow({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={16} color={COLORS.gray[400]} />
      <Text style={styles.detailTxt}>{text}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFB" },

  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl * 1.5,
  },
  loadingSpinner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.secondary + "12",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
    fontWeight: "500",
  },

  notFoundIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  notFoundTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
  },
  notFoundMessage: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
    textAlign: "center",
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  notFoundButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.xl,
  },
  notFoundButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  headerBtnDanger: { backgroundColor: COLORS.error + "12" },
  headerCenterCol: { alignItems: "center", flex: 1 },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  headerSub: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: 2,
  },

  scroll: { flex: 1 },
  scrollPad: { padding: SPACING.lg },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  cardTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },

  requestBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: 16,
    marginBottom: SPACING.md,
  },
  bannerIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(217,119,6,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  bannerTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: "#92400E",
    marginBottom: 4,
  },
  bannerMsg: {
    fontSize: FONTS.sizes.sm,
    color: "#A16207",
    lineHeight: 20,
  },

  routeRow: { flexDirection: "row" },
  routeTimeline: {
    alignItems: "center",
    marginRight: SPACING.md,
    paddingTop: 4,
  },
  routeDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    alignItems: "center",
  },
  routeLine: {
    flex: 1,
    width: 0,
    borderLeftWidth: 2,
    borderStyle: "dashed",
    borderColor: COLORS.gray[200],
    marginVertical: 4,
  },
  routeStops: { flex: 1 },
  routeLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.gray[400],
    letterSpacing: 1,
    marginBottom: 2,
  },
  routeName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  routeAddr: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
    lineHeight: 20,
  },
  phoneBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  phoneTxt: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },

  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[50],
  },
  itemIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.secondary + "12",
    justifyContent: "center",
    alignItems: "center",
  },
  itemName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  itemQty: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  itemPrice: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[700],
  },

  notesBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    backgroundColor: "#FEF3C7",
    padding: SPACING.md,
    borderRadius: 12,
  },
  notesTxt: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    lineHeight: 22,
  },

  section: { gap: SPACING.sm },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.gray[400],
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
  },
  detailTxt: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    lineHeight: 22,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginVertical: SPACING.md,
  },

  stepsRow: { flexDirection: "row", justifyContent: "space-between" },
  stepItem: { alignItems: "center", flex: 1 },
  stepIconWrap: { alignItems: "center", marginBottom: SPACING.xs },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.gray[200],
  },
  stepDone: { backgroundColor: COLORS.success },
  stepCurrent: { backgroundColor: COLORS.secondary },
  stepLine: {
    position: "absolute",
    top: 15,
    left: 30,
    right: -30,
    height: 2,
    backgroundColor: COLORS.gray[200],
  },
  stepLineDone: { backgroundColor: COLORS.success },
  stepTxt: {
    fontSize: 10,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 14,
  },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginBottom: SPACING.sm,
  },
  headBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  headLabel: { fontSize: FONTS.sizes.sm, color: COLORS.gray[500] },
  headName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  headAddr: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[600],
    lineHeight: 22,
    marginBottom: SPACING.md,
    paddingLeft: 56,
  },
  headActions: { flexDirection: "row", gap: SPACING.sm },
  headCallBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primary + "12",
    gap: 6,
  },
  headCallTxt: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },
  headNavBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    gap: 6,
  },
  headNavTxt: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },

  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: 16,
    marginBottom: SPACING.md,
  },
  cancelBanner: {
    backgroundColor: COLORS.error + "10",
    borderWidth: 1,
    borderColor: COLORS.error + "20",
  },
  statusBannerTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
    marginBottom: 2,
  },
  statusBannerMsg: {
    fontSize: FONTS.sizes.sm,
    color: "rgba(255,255,255,0.8)",
  },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },

  declineBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: BORDER_RADIUS.xl,
    backgroundColor: COLORS.error + "10",
    borderWidth: 1.5,
    borderColor: COLORS.error + "30",
    gap: 6,
  },
  declineTxt: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.error,
  },
  acceptBtn: {
    flex: 2,
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
  },
  acceptGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
  },
  acceptTxt: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },

  nextActionWrap: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
  },
  nextActionGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: SPACING.sm,
  },
  nextActionTxt: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.white,
    flex: 1,
    textAlign: "center",
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modal: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    maxHeight: "85%",
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.gray[300],
    alignSelf: "center",
    marginBottom: SPACING.lg,
  },
  modalHead: { alignItems: "center", marginBottom: SPACING.lg },
  modalWarnIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.error,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  modalSuccIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.success,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.xs,
  },
  modalSub: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
  },
  fieldLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.gray[100],
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  chipActive: {
    backgroundColor: COLORS.error + "12",
    borderColor: COLORS.error,
  },
  chipTxt: { fontSize: FONTS.sizes.sm, color: COLORS.gray[600] },
  chipTxtActive: { color: COLORS.error, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    borderRadius: 12,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    backgroundColor: COLORS.gray[50],
    minHeight: 90,
    marginBottom: SPACING.md,
  },
  modalBtns: { flexDirection: "row", gap: SPACING.md, marginTop: SPACING.sm },
  modalSecBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.gray[100],
    alignItems: "center",
  },
  modalSecTxt: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  modalDangerBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.error,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBtnDisabled: { backgroundColor: COLORS.gray[300] },
  modalDangerTxt: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  completeWrap: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
    marginBottom: SPACING.md,
  },
  completeGrad: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: SPACING.sm,
  },
  completeTxt: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.white,
  },
  modalBackBtn: { alignItems: "center", paddingVertical: SPACING.md },
  modalBackTxt: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[500],
  },
});
