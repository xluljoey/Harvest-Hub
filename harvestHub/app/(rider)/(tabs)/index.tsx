/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  AppStateStatus,
  Dimensions,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useRiderDeliveryStore } from "@/store/riderDeliveryStore";
import { useRiderNotificationsStore } from "@/store/riderNotificationStore";
import { useRiderStore } from "@/store/riderStore";
import { PendingAssignment } from "@/types";

const { width } = Dimensions.get("window");

const NOTIFICATION_POLL_INTERVAL = 15000;
const DELIVERY_POLL_INTERVAL = 20000;
const PROFILE_POLL_INTERVAL = 60000;

const VEHICLE_LABELS: Record<string, string> = {
  BICYCLE: "Bicycle",
  MOTORCYCLE: "Motorcycle",
  CAR: "Car",
  VAN: "Van",
  TRUCK: "Truck",
};

const REGION_LABELS: Record<string, string> = {
  GREATER_ACCRA: "Greater Accra",
  ASHANTI: "Ashanti",
  WESTERN: "Western",
  EASTERN: "Eastern",
  CENTRAL: "Central",
  VOLTA: "Volta",
  NORTHERN: "Northern",
  UPPER_EAST: "Upper East",
  UPPER_WEST: "Upper West",
  BONO: "Bono",
  BONO_EAST: "Bono East",
  AHAFO: "Ahafo",
  SAVANNAH: "Savannah",
  NORTH_EAST: "North East",
  WESTERN_NORTH: "Western North",
  OTI: "Oti",
};

const DELIVERY_STATUS_LABELS: Record<string, { label: string; color: string }> =
  {
    PENDING: { label: "Pending", color: "#F59E0B" },
    ACCEPTED: { label: "Accepted", color: "#3B82F6" },
    PICKING_UP: { label: "Heading to Farmer", color: "#8B5CF6" },
    PICKED_UP: { label: "Picked Up", color: "#06B6D4" },
    IN_TRANSIT: { label: "In Transit", color: "#F97316" },
    DELIVERED: { label: "Delivered", color: "#10B981" },
    CANCELLED: { label: "Cancelled", color: "#EF4444" },
  };

function formatTimeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export default function RiderHomeScreen() {
  const {
    profile,
    isOnline,
    availability,
    isLoading,
    isRefreshing,
    fetchProfile,
    toggleOnline,
    refresh,
  } = useRiderStore();

  const { isAuthenticated, token } = useAuthStore();
  const { unreadCount, fetchUnreadCount, fetchNotifications } =
    useRiderNotificationsStore();

  const {
    pendingAssignments,
    pendingLoading,
    orders,
    ordersLoading,
    respondingToAssignment,
    fetchPendingAssignments,
    fetchOrders,
    acceptAssignment,
    rejectAssignment,
  } = useRiderDeliveryStore();

  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectingAssignment, setRejectingAssignment] =
    useState<PendingAssignment | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const notificationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const deliveryIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const profileIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isScreenFocusedRef = useRef(false);

  const isVerified = profile?.verificationStatus === "VERIFIED";
  const isPending = profile?.verificationStatus === "PENDING";
  const isRejected = profile?.verificationStatus === "REJECTED";
  const isSuspended = profile?.accountStatus === "SUSPENDED";

  const activeDeliveries = orders.filter(
    (o) =>
      o &&
      o.id &&
      o.delivery &&
      o.items &&
      Array.isArray(o.items) &&
      o.items.length > 0 &&
      ["ACCEPTED", "PICKING_UP", "PICKED_UP", "IN_TRANSIT"].includes(
        o.delivery.status,
      ),
  );
  useFocusEffect(
    useCallback(() => {
      isScreenFocusedRef.current = true;

      if (isAuthenticated && token) {
        fetchProfile();
        fetchUnreadCount();

        if (isOnline && isVerified) {
          fetchPendingAssignments();
          fetchOrders();
        }
      }

      return () => {
        isScreenFocusedRef.current = false;
      };
    }, [isAuthenticated, token, isOnline, isVerified]),
  );

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === "active" &&
        isScreenFocusedRef.current &&
        isAuthenticated &&
        token
      ) {
        fetchProfile();
        fetchUnreadCount();
        if (isOnline && isVerified) {
          fetchPendingAssignments();
          fetchOrders();
        }
      }
      appStateRef.current = nextAppState;
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );
    return () => subscription.remove();
  }, [isAuthenticated, token, isOnline, isVerified]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;
    if (notificationIntervalRef.current)
      clearInterval(notificationIntervalRef.current);

    notificationIntervalRef.current = setInterval(() => {
      if (isScreenFocusedRef.current && appStateRef.current === "active") {
        fetchUnreadCount();
      }
    }, NOTIFICATION_POLL_INTERVAL);

    return () => {
      if (notificationIntervalRef.current)
        clearInterval(notificationIntervalRef.current);
    };
  }, [isAuthenticated, token]);

  useEffect(() => {
    if (deliveryIntervalRef.current) clearInterval(deliveryIntervalRef.current);
    if (!isAuthenticated || !token || !isOnline || !isVerified) return;

    deliveryIntervalRef.current = setInterval(() => {
      if (isScreenFocusedRef.current && appStateRef.current === "active") {
        fetchPendingAssignments();
        fetchOrders();
      }
    }, DELIVERY_POLL_INTERVAL);

    return () => {
      if (deliveryIntervalRef.current)
        clearInterval(deliveryIntervalRef.current);
    };
  }, [isAuthenticated, token, isOnline, isVerified]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;
    if (profileIntervalRef.current) clearInterval(profileIntervalRef.current);

    profileIntervalRef.current = setInterval(() => {
      if (isScreenFocusedRef.current && appStateRef.current === "active") {
        fetchProfile();
      }
    }, PROFILE_POLL_INTERVAL);

    return () => {
      if (profileIntervalRef.current) clearInterval(profileIntervalRef.current);
    };
  }, [isAuthenticated, token]);

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      refresh(),
      fetchUnreadCount(),
      isOnline && isVerified ? fetchPendingAssignments() : Promise.resolve(),
      isOnline && isVerified ? fetchOrders() : Promise.resolve(),
    ]);
  }, [
    refresh,
    fetchUnreadCount,
    fetchPendingAssignments,
    fetchOrders,
    isOnline,
    isVerified,
  ]);

  const handleToggleOnline = () => {
    if (!profile) return;

    if (isSuspended) {
      Toast.show({
        type: "error",
        text1: "Account Suspended",
        text2:
          profile.suspensionReason || "Contact support for more information.",
      });
      return;
    }

    if (!isVerified && !isOnline) {
      const message = isPending
        ? "Your account is still pending verification."
        : isRejected
          ? `Your verification was rejected${profile.rejectionReason ? `: ${profile.rejectionReason}` : "."}`
          : "Your account needs to be verified.";
      Alert.alert("Cannot Go Online", message);
      return;
    }

    toggleOnline();
  };

  const handleAcceptAssignment = (assignment: PendingAssignment) => {
    if (!assignment?.order?.items || assignment.order.items.length === 0) {
      Toast.show({
        type: "error",
        text1: "Invalid Assignment",
        text2: "This delivery is missing order details.",
      });
      return;
    }

    const farmName =
      assignment.order.items[0]?.product?.farmerProfile?.farmName ||
      assignment.farmName ||
      "the farmer";
    const itemCount = assignment.order.items.length;

    Alert.alert(
      "Accept Delivery",
      `Accept delivery for ${itemCount} item${itemCount > 1 ? "s" : ""} from ${farmName}?\n\nYou'll need to pick up the order and deliver it to the buyer.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept",
          onPress: async () => {
            const success = await acceptAssignment(assignment.id);
            if (success) {
              Toast.show({
                type: "success",
                text1: "Delivery Accepted!",
                text2: "Head to the farmer for pickup.",
              });
            } else {
              Toast.show({
                type: "error",
                text1: "Failed",
                text2: "Could not accept the delivery. Try again.",
              });
            }
          },
        },
      ],
    );
  };

  const handleRejectPress = (assignment: PendingAssignment) => {
    setRejectingAssignment(assignment);
    setRejectReason("");
    setRejectModalVisible(true);
  };

  const handleRejectConfirm = async () => {
    if (!rejectingAssignment) return;

    const success = await rejectAssignment(
      rejectingAssignment.id,
      rejectReason.trim() || undefined,
    );

    setRejectModalVisible(false);
    setRejectingAssignment(null);
    setRejectReason("");

    if (success) {
      Toast.show({
        type: "info",
        text1: "Assignment Declined",
        text2: "The farmer will be notified.",
      });
    } else {
      Toast.show({
        type: "error",
        text1: "Failed",
        text2: "Could not decline. Try again.",
      });
    }
  };

  const handleNotificationPress = useCallback(() => {
    fetchNotifications();
    router.push("/(rider)/notifications" as any);
  }, [fetchNotifications]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const getStatusColor = () => {
    if (isSuspended) return COLORS.error;
    switch (availability) {
      case "online":
        return COLORS.success;
      case "busy":
        return COLORS.secondary;
      default:
        return COLORS.gray[400];
    }
  };

  if (isLoading && !profile) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.secondary} />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderStatusBanner = () => {
    if (isSuspended) {
      return (
        <View style={[styles.statusBanner, styles.suspendedBanner]}>
          <View style={styles.bannerIconCircle}>
            <Ionicons name="ban" size={28} color={COLORS.error} />
          </View>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTitle}>Account Suspended</Text>
            <Text style={styles.bannerText}>
              Your account has been suspended. You cannot accept deliveries.
            </Text>
            {profile?.suspensionReason && (
              <View style={styles.reasonBox}>
                <Text style={styles.reasonLabel}>Reason:</Text>
                <Text style={styles.reasonText}>
                  {profile.suspensionReason}
                </Text>
              </View>
            )}
          </View>
        </View>
      );
    }

    if (isPending) {
      return (
        <View style={[styles.statusBanner, styles.pendingBanner]}>
          <View style={styles.bannerIconCircle}>
            <Ionicons name="time" size={28} color={COLORS.warning} />
          </View>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTitle}>Verification In Progress</Text>
            <Text style={styles.bannerText}>
              Our team is reviewing your documents. Usually takes 24-48 hours.
            </Text>
          </View>
        </View>
      );
    }

    if (isRejected) {
      return (
        <View style={[styles.statusBanner, styles.rejectedBanner]}>
          <View style={styles.bannerIconCircle}>
            <Ionicons name="close-circle" size={28} color={COLORS.error} />
          </View>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTitle}>Verification Rejected</Text>
            {profile?.rejectionReason && (
              <Text style={styles.bannerText}>{profile.rejectionReason}</Text>
            )}
            <TouchableOpacity
              style={styles.resubmitBtn}
              onPress={() => router.push("/(rider)/(tabs)/profile" as any)}
            >
              <Ionicons name="refresh" size={18} color={COLORS.white} />
              <Text style={styles.resubmitBtnText}>Update & Resubmit</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return null;
  };

  const renderQuickStats = () => {
    if (!isVerified || !profile) return null;

    return (
      <View style={styles.quickStats}>
        <View style={styles.quickStatCard}>
          <View
            style={[
              styles.quickStatIcon,
              { backgroundColor: COLORS.secondary + "15" },
            ]}
          >
            <Ionicons name="bicycle" size={22} color={COLORS.secondary} />
          </View>
          <Text style={styles.quickStatValue}>{profile.totalDeliveries}</Text>
          <Text style={styles.quickStatLabel}>Deliveries</Text>
        </View>
        <View style={styles.quickStatCard}>
          <View
            style={[
              styles.quickStatIcon,
              { backgroundColor: COLORS.warning + "15" },
            ]}
          >
            <Ionicons name="star" size={22} color={COLORS.warning} />
          </View>
          <Text style={styles.quickStatValue}>{profile.rating.toFixed(1)}</Text>
          <Text style={styles.quickStatLabel}>Rating</Text>
        </View>
        <View style={styles.quickStatCard}>
          <View
            style={[
              styles.quickStatIcon,
              { backgroundColor: COLORS.success + "15" },
            ]}
          >
            <Ionicons name="cash-outline" size={22} color={COLORS.success} />
          </View>
          <Text style={styles.quickStatValue}>
            GH₵{profile.totalEarnings.toFixed(0)}
          </Text>
          <Text style={styles.quickStatLabel}>Earnings</Text>
        </View>
      </View>
    );
  };

  const renderPendingAssignment = (assignment: PendingAssignment) => {
    const order = assignment.order;
    if (!order) {
      console.warn("Assignment missing order:", assignment.id);
      return null;
    }

    const items = order.items;
    if (!items || items.length === 0) {
      console.warn("Order has no items:", order.id);
      return null;
    }

    const firstItem = items[0];
    if (!firstItem || !firstItem.product) {
      console.warn("First item missing product data:", order.id);
      return null;
    }

    const farmName =
      firstItem.product?.farmerProfile?.farmName ||
      assignment.farmName ||
      "Farm";
    const farmerName =
      firstItem.product?.farmerProfile?.user?.fullName || "Farmer";
    const farmerPhone =
      firstItem.product?.farmerProfile?.user?.phone ||
      assignment.pickupPhone ||
      "";
    const farmLocation =
      firstItem.product?.farmerProfile?.location ||
      assignment.pickupLocation ||
      "";
    const isResponding = respondingToAssignment === assignment.id;

    const itemCount = items.length;
    const itemsText = items
      .map((i) => `${i.quantity}x ${i.product?.name || "Item"}`)
      .join(", ");

    return (
      <View key={assignment.id} style={styles.assignmentCard}>
        <View style={styles.assignmentHeader}>
          <View style={styles.assignmentBadge}>
            <View style={styles.pulsingDot} />
            <Text style={styles.assignmentBadgeText}>New Request</Text>
          </View>
          <Text style={styles.assignmentTime}>
            {formatTimeAgo(assignment.createdAt)}
          </Text>
        </View>

        <Text style={styles.assignmentOrderId}>
          Order #ORD{order.id.slice(-8).toUpperCase()}
        </Text>

        <View style={styles.assignmentRoute}>
          <View style={styles.routePoint}>
            <View
              style={[
                styles.routeDotSmall,
                { backgroundColor: COLORS.success },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.routeLabelSmall}>Pickup from</Text>
              <Text style={styles.routeNameSmall} numberOfLines={1}>
                {farmName}
              </Text>
              <Text style={styles.routeAddressSmall} numberOfLines={1}>
                {farmLocation}
              </Text>
            </View>
          </View>
          <View style={styles.routeLineSmall} />
          <View style={styles.routePoint}>
            <View
              style={[
                styles.routeDotSmall,
                { backgroundColor: COLORS.primary },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.routeLabelSmall}>Deliver to</Text>
              <Text style={styles.routeNameSmall} numberOfLines={1}>
                {order.contactName || assignment.buyerName}
              </Text>
              <Text style={styles.routeAddressSmall} numberOfLines={1}>
                {order.deliveryAddress || assignment.dropoffAddress}
                {order.deliveryCity ? `, ${order.deliveryCity}` : ""}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.assignmentItems}>
          <Ionicons name="cube-outline" size={16} color={COLORS.gray[500]} />
          <Text style={styles.assignmentItemsText} numberOfLines={1}>
            {itemCount} item{itemCount > 1 ? "s" : ""} • {itemsText}
          </Text>
        </View>

        <View style={styles.assignmentActions}>
          <TouchableOpacity
            style={styles.rejectBtn}
            onPress={() => handleRejectPress(assignment)}
            disabled={isResponding}
          >
            <Ionicons name="close" size={18} color={COLORS.error} />
            <Text style={styles.rejectBtnText}>Decline</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.acceptBtn}
            onPress={() => handleAcceptAssignment(assignment)}
            disabled={isResponding}
          >
            {isResponding ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="checkmark" size={18} color={COLORS.white} />
                <Text style={styles.acceptBtnText}>Accept</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderActiveDeliveryCard = (order: (typeof orders)[0]) => {
    if (!order) return null;
    if (!order.delivery) return null;
    if (!order.items || order.items.length === 0) return null;

    const statusInfo = DELIVERY_STATUS_LABELS[order.delivery.status] || {
      label: order.delivery.status,
      color: COLORS.gray[500],
    };

    const firstItem = order.items[0];
    const farmName =
      firstItem?.product?.farmerProfile?.farmName || order.farmName || "Farm";

    return (
      <TouchableOpacity
        key={order.id}
        style={styles.activeDeliveryCard}
        onPress={() =>
          router.push({
            pathname: "/(rider)/delivery/[id]" as any,
            params: { id: order.id },
          })
        }
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={[COLORS.secondary, COLORS.secondary + "DD"]}
          style={styles.activeDeliveryGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.activeDeliveryHeader}>
            <View style={styles.activeDeliveryBadgeContainer}>
              <View
                style={[
                  styles.activeStatusBadge,
                  { backgroundColor: statusInfo.color + "30" },
                ]}
              >
                <View
                  style={[
                    styles.pulsingDot,
                    { backgroundColor: statusInfo.color },
                  ]}
                />
                <Text
                  style={[styles.activeStatusText, { color: COLORS.white }]}
                >
                  {statusInfo.label}
                </Text>
              </View>
            </View>
            <Text style={styles.activeDeliveryOrder}>
              #{order.id?.slice(-8)?.toUpperCase() || "N/A"}
            </Text>
          </View>

          <View style={styles.activeDeliveryRoute}>
            <View style={styles.routePoint}>
              <View style={styles.routeDotPickup} />
              <View style={{ flex: 1 }}>
                <Text style={styles.routeLabel}>Pickup</Text>
                <Text style={styles.routeAddress} numberOfLines={1}>
                  {farmName}
                </Text>
              </View>
            </View>
            <View style={styles.routeLineActive} />
            <View style={styles.routePoint}>
              <View style={styles.routeDotDropoff} />
              <View style={{ flex: 1 }}>
                <Text style={styles.routeLabel}>Dropoff</Text>
                <Text style={styles.routeAddress} numberOfLines={1}>
                  {order.deliveryAddress || order.contactName || "Customer"}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.activeDeliveryFooter}>
            <View style={styles.activeDeliveryInfo}>
              <Ionicons name="cube-outline" size={16} color={COLORS.white} />
              <Text style={styles.activeDeliveryInfoText}>
                {order.items?.length || 0} item
                {(order.items?.length || 0) !== 1 ? "s" : ""}
              </Text>
            </View>
          </View>

          <View style={styles.tapToContinue}>
            <Text style={styles.tapToContinueText}>
              Tap to manage delivery →
            </Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Ionicons name="bicycle-outline" size={48} color={COLORS.gray[300]} />
      </View>
      <Text style={styles.emptyTitle}>
        {isOnline ? "No delivery requests" : "You're offline"}
      </Text>
      <Text style={styles.emptySubtitle}>
        {isOnline
          ? "New delivery requests will appear here when farmers assign you."
          : "Go online to start receiving delivery requests."}
      </Text>
      {!isOnline && (
        <TouchableOpacity
          style={styles.goOnlineButton}
          onPress={handleToggleOnline}
        >
          <Text style={styles.goOnlineButtonText}>Go Online</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.secondary]}
            tintColor={COLORS.secondary}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.avatarContainer}
              onPress={() => router.push("/(rider)/(tabs)/profile")}
            >
              {profile?.avatar ? (
                <Image source={{ uri: profile.avatar }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitial}>
                    {profile?.fullName?.charAt(0)?.toUpperCase() || "R"}
                  </Text>
                </View>
              )}
              <View
                style={[
                  styles.statusIndicator,
                  { backgroundColor: getStatusColor() },
                ]}
              />
            </TouchableOpacity>
            <View>
              <Text style={styles.greeting}>{getGreeting()} 👋</Text>
              <Text style={styles.userName}>
                {profile?.fullName || "Rider"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.notificationButton}
            onPress={handleNotificationPress}
          >
            <Ionicons
              name="notifications-outline"
              size={24}
              color={COLORS.gray[700]}
            />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {(isSuspended || !isVerified) && (
          <View style={styles.section}>{renderStatusBanner()}</View>
        )}
        {isVerified && !isSuspended && (
          <View style={styles.onlineCard}>
            <LinearGradient
              colors={
                isOnline
                  ? [COLORS.success + "15", COLORS.success + "05"]
                  : [COLORS.gray[100], COLORS.gray[50]]
              }
              style={styles.onlineCardGradient}
            >
              <View style={styles.onlineCardContent}>
                <View style={styles.onlineCardLeft}>
                  <View
                    style={[
                      styles.onlineIconContainer,
                      {
                        backgroundColor: isOnline
                          ? COLORS.success
                          : COLORS.gray[300],
                      },
                    ]}
                  >
                    <Ionicons
                      name={isOnline ? "radio" : "radio-outline"}
                      size={24}
                      color={COLORS.white}
                    />
                  </View>
                  <View>
                    <Text style={styles.onlineStatus}>
                      {isOnline ? "You're Online" : "You're Offline"}
                    </Text>
                    <Text style={styles.onlineSubtext}>
                      {isOnline
                        ? activeDeliveries.length > 0
                          ? `${activeDeliveries.length} active delivery`
                          : "Waiting for delivery requests"
                        : "Toggle to start receiving orders"}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={isOnline}
                  onValueChange={handleToggleOnline}
                  trackColor={{
                    false: COLORS.gray[300],
                    true: COLORS.success + "60",
                  }}
                  thumbColor={isOnline ? COLORS.success : COLORS.gray[100]}
                />
              </View>
            </LinearGradient>
          </View>
        )}

        {isVerified && !isSuspended && renderQuickStats()}

        {profile && (
          <View style={styles.section}>
            <View style={styles.vehicleInfoCard}>
              <View style={styles.vehicleInfoRow}>
                <Ionicons name="bicycle" size={20} color={COLORS.secondary} />
                <Text style={styles.vehicleInfoText}>
                  {VEHICLE_LABELS[profile.vehicleType] || profile.vehicleType}
                  {profile.vehiclePlateNumber
                    ? ` • ${profile.vehiclePlateNumber}`
                    : ""}
                </Text>
              </View>
              <View style={styles.vehicleInfoRow}>
                <Ionicons name="location" size={20} color={COLORS.primary} />
                <Text style={styles.vehicleInfoText}>
                  {profile.city},{" "}
                  {REGION_LABELS[profile.region] || profile.region}
                </Text>
              </View>
            </View>
          </View>
        )}

        {isVerified && !isSuspended && (
          <>
            {pendingAssignments.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Delivery Requests</Text>
                  <View style={styles.deliveryCount}>
                    <Text style={styles.deliveryCountText}>
                      {pendingAssignments.length}
                    </Text>
                  </View>
                </View>

                {pendingAssignments.map(renderPendingAssignment)}
              </View>
            )}

            {activeDeliveries.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Active Deliveries</Text>
                {activeDeliveries.map(renderActiveDeliveryCard)}
              </View>
            )}

            {pendingAssignments.length === 0 &&
              activeDeliveries.length === 0 && (
                <View style={styles.section}>{renderEmptyState()}</View>
              )}
          </>
        )}

        {!isVerified && !isSuspended && (
          <View style={styles.section}>
            <View style={styles.lockedCard}>
              <View style={styles.lockedIconContainer}>
                <Ionicons
                  name="lock-closed"
                  size={48}
                  color={COLORS.gray[300]}
                />
              </View>
              <Text style={styles.lockedTitle}>Features Locked</Text>
              <Text style={styles.lockedText}>
                Delivery features will be available once your account is
                verified.
              </Text>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <Modal
        transparent
        visible={rejectModalVisible}
        animationType="fade"
        onRequestClose={() => setRejectModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setRejectModalVisible(false)}
        >
          <TouchableOpacity style={styles.modalCard} activeOpacity={1}>
            <Text style={styles.modalTitle}>Decline Delivery</Text>
            <Text style={styles.modalSubtext}>
              Let the farmer know why you&apos;re declining (optional).
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Too far, busy with another delivery..."
              placeholderTextColor={COLORS.gray[400]}
              multiline
              numberOfLines={3}
              value={rejectReason}
              onChangeText={setRejectReason}
              textAlignVertical="top"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRejectModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleRejectConfirm}
                disabled={respondingToAssignment !== null}
              >
                {respondingToAssignment ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.modalConfirmText}>Decline</Text>
                )}
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: SPACING.md,
  },
  loadingText: { fontSize: FONTS.sizes.md, color: COLORS.gray[500] },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  avatarContainer: { position: "relative" },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.secondary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitial: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.secondary,
  },
  statusIndicator: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  greeting: { fontSize: FONTS.sizes.sm, color: COLORS.gray[500] },
  userName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  notificationBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.white,
  },

  section: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.sm,
  },

  statusBanner: {
    flexDirection: "row",
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },
  pendingBanner: {
    backgroundColor: COLORS.warning + "08",
    borderWidth: 1,
    borderColor: COLORS.warning + "30",
  },
  rejectedBanner: {
    backgroundColor: COLORS.error + "08",
    borderWidth: 1,
    borderColor: COLORS.error + "30",
  },
  suspendedBanner: {
    backgroundColor: COLORS.error + "08",
    borderWidth: 1,
    borderColor: COLORS.error + "30",
  },
  bannerIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  bannerContent: { flex: 1 },
  bannerTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: 4,
  },
  bannerText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },
  reasonBox: {
    backgroundColor: COLORS.white,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.xs,
  },
  reasonLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.gray[600],
    marginBottom: 2,
  },
  reasonText: { fontSize: FONTS.sizes.sm, color: COLORS.gray[700] },
  resubmitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.sm,
  },
  resubmitBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },

  onlineCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
    ...SHADOWS.sm,
  },
  onlineCardGradient: { padding: SPACING.md },
  onlineCardContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  onlineCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  onlineIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  onlineStatus: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  onlineSubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  quickStats: {
    flexDirection: "row",
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  quickStatCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: "center",
    ...SHADOWS.sm,
  },
  quickStatIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  quickStatValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  quickStatLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  vehicleInfoCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    gap: SPACING.sm,
    ...SHADOWS.sm,
  },
  vehicleInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  vehicleInfoText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    fontWeight: "500",
  },

  lockedCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    alignItems: "center",
    ...SHADOWS.sm,
  },
  lockedIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  lockedTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.xs,
  },
  lockedText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
  },

  deliveryCount: {
    backgroundColor: COLORS.error,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  deliveryCountText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.white,
  },

  assignmentCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.warning + "40",
    ...SHADOWS.sm,
  },
  assignmentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  assignmentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.warning + "15",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.warning,
  },
  assignmentBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.warning,
  },
  assignmentTime: { fontSize: FONTS.sizes.xs, color: COLORS.gray[500] },
  assignmentOrderId: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },
  assignmentRoute: { marginBottom: SPACING.md },
  routePoint: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
  },
  routeDotSmall: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  routeLabelSmall: { fontSize: FONTS.sizes.xs, color: COLORS.gray[500] },
  routeNameSmall: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  routeAddressSmall: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 1,
  },
  routeLineSmall: {
    width: 2,
    height: 16,
    backgroundColor: COLORS.gray[200],
    marginLeft: 4,
    marginVertical: 4,
  },
  assignmentItems: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    backgroundColor: COLORS.gray[50],
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
  },
  assignmentItemsText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
  },
  assignmentActions: { flexDirection: "row", gap: SPACING.sm },
  rejectBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.error + "40",
    backgroundColor: COLORS.error + "08",
  },
  rejectBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.error,
  },
  acceptBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.success,
  },
  acceptBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.white,
  },

  activeDeliveryCard: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
    marginBottom: SPACING.md,
    ...SHADOWS.md,
  },
  activeDeliveryGradient: { padding: SPACING.lg },
  activeDeliveryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  activeDeliveryBadgeContainer: {},
  activeStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  activeStatusText: { fontSize: FONTS.sizes.xs, fontWeight: "700" },
  activeDeliveryOrder: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.white,
  },
  activeDeliveryRoute: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  routeDotPickup: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.success,
    marginTop: 2,
  },
  routeDotDropoff: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.white,
    marginTop: 2,
  },
  routeLabel: { fontSize: FONTS.sizes.xs, color: "rgba(255,255,255,0.7)" },
  routeAddress: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },
  routeLineActive: {
    width: 2,
    height: 16,
    backgroundColor: "rgba(255,255,255,0.3)",
    marginLeft: 5,
    marginVertical: 4,
  },
  activeDeliveryFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  activeDeliveryInfo: { flexDirection: "row", alignItems: "center", gap: 4 },
  activeDeliveryInfoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    fontWeight: "600",
  },
  tapToContinue: {
    alignItems: "center",
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
  },
  tapToContinueText: {
    fontSize: FONTS.sizes.sm,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "600",
  },

  emptyContainer: { alignItems: "center", paddingVertical: SPACING.xxl },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.xs,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    paddingHorizontal: SPACING.xl,
  },
  goOnlineButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  goOnlineButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[800],
    marginBottom: SPACING.xs,
  },
  modalSubtext: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginBottom: SPACING.md,
  },
  modalInput: {
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    minHeight: 80,
    marginBottom: SPACING.lg,
  },
  modalActions: { flexDirection: "row", gap: SPACING.sm },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[700],
  },
  modalConfirmBtn: {
    flex: 1,
    height: 48,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.error,
    justifyContent: "center",
    alignItems: "center",
  },
  modalConfirmText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
});
