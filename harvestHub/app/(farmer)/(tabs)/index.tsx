/* eslint-disable react-hooks/exhaustive-deps */
import VerificationBanner from "@/components/farmer/VerificationBanner";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useFarmerStore } from "@/store/farmerStore";
import { useNotificationsStore } from "@/store/notificationsStore";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef } from "react";
import { useOrdersStore } from "@/store/ordersStore";
import {
  ActivityIndicator,
  Alert,
  AppState,
  AppStateStatus,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const NOTIFICATION_POLL_INTERVAL = 15000;
const PROFILE_POLL_INTERVAL = 60000;

const ORDER_STATUS_CONFIG: Record<
  string,
  { color: string; icon: string; label: string }
> = {
  PENDING: {
    color: COLORS.accent,
    icon: "time-outline",
    label: "Pending",
  },
  CONFIRMED: {
    color: COLORS.primary,
    icon: "checkmark-circle-outline",
    label: "Confirmed",
  },
  PROCESSING: {
    color: COLORS.secondary,
    icon: "sync-outline",
    label: "Processing",
  },
  SHIPPED: {
    color: COLORS.primary,
    icon: "car-outline",
    label: "Shipped",
  },
  DELIVERED: {
    color: COLORS.success,
    icon: "checkmark-done-outline",
    label: "Delivered",
  },
  CANCELLED: {
    color: COLORS.error,
    icon: "close-circle-outline",
    label: "Cancelled",
  },
};

export default function FarmerDashboardScreen() {
  const { isAuthenticated, token } = useAuthStore();
  const { unreadCount, fetchUnreadCount, fetchNotifications } =
    useNotificationsStore();
  const { profile, isLoading, fetchProfile, isVerified, error } =
    useFarmerStore();

  const {
    orders,
    loading: ordersLoading,
    fetchOrders,
    stats,
    fetchStats,
  } = useOrdersStore();

  const [refreshing, setRefreshing] = React.useState(false);

  const notificationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const profileIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isScreenFocusedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      isScreenFocusedRef.current = true;

      if (isAuthenticated && token) {
        fetchProfile();
        fetchUnreadCount();
        fetchOrders();
        fetchStats();
      }

      return () => {
        isScreenFocusedRef.current = false;
      };
    }, [
      fetchOrders,
      fetchProfile,
      fetchStats,
      fetchUnreadCount,
      isAuthenticated,
      token,
    ]),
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
      }

      appStateRef.current = nextAppState;
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );

    return () => {
      subscription.remove();
    };
  }, [isAuthenticated, token, fetchProfile, fetchUnreadCount]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    if (notificationIntervalRef.current) {
      clearInterval(notificationIntervalRef.current);
    }

    notificationIntervalRef.current = setInterval(() => {
      if (isScreenFocusedRef.current && appStateRef.current === "active") {
        fetchUnreadCount();
      }
    }, NOTIFICATION_POLL_INTERVAL);

    return () => {
      if (notificationIntervalRef.current) {
        clearInterval(notificationIntervalRef.current);
        notificationIntervalRef.current = null;
      }
    };
  }, [isAuthenticated, token, fetchUnreadCount]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    if (profileIntervalRef.current) {
      clearInterval(profileIntervalRef.current);
    }

    profileIntervalRef.current = setInterval(() => {
      if (isScreenFocusedRef.current && appStateRef.current === "active") {
        fetchProfile();
      }
    }, PROFILE_POLL_INTERVAL);

    return () => {
      if (profileIntervalRef.current) {
        clearInterval(profileIntervalRef.current);
        profileIntervalRef.current = null;
      }
    };
  }, [isAuthenticated, token, fetchProfile]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      fetchProfile(),
      fetchUnreadCount(),
      fetchOrders,
      fetchStats(),
    ]);
    setRefreshing(false);
  }, [fetchProfile, fetchUnreadCount, fetchOrders, fetchStats]);

  const handleProtectedAction = (action: () => void) => {
    if (!isVerified()) {
      Alert.alert(
        "Account Not Verified",
        "You need to be verified before you can perform this action. Please wait for your verification to be approved.",
        [{ text: "OK" }],
      );
      return;
    }
    action();
  };

  const handleNotificationPress = useCallback(() => {
    fetchNotifications();
    router.push("/(farmer)/notifications");
  }, [fetchNotifications]);

  const handleOrderPress = useCallback(
    (orderId: string) => {
      handleProtectedAction(() => router.push(`/(farmer)/orders/${orderId}`));
    },
    [isVerified],
  );

  const farmName = profile?.farmName ?? "My Farm";
  const fullName = profile?.user?.fullName ?? "Farmer";
  const firstName = fullName.split(" ")[0];
  const verificationStatus = profile?.verificationStatus ?? "PENDING";
  const rating = profile?.rating != null ? profile.rating.toFixed(1) : "0.0";
  const totalSales = profile?.totalSales ?? 0;
  const productsCount =
    profile?._count?.products ?? profile?.products?.length ?? 0;

  const recentOrders = (orders ?? []).slice(0, 5);

  const totalOrdersCount = stats?.total ?? orders?.length ?? 0;

  const statCards = [
    {
      label: "Total Sales",
      value: `GH₵ ${totalSales.toLocaleString()}`,
      icon: "cash-outline",
      color: COLORS.success,
    },
    {
      label: "Products",
      value: `${productsCount}`,
      icon: "leaf-outline",
      color: COLORS.primary,
    },
    {
      label: "Orders",
      value: `${totalOrdersCount}`,
      icon: "receipt-outline",
      color: COLORS.secondary,
    },
    {
      label: "Rating",
      value: rating,
      icon: "star-outline",
      color: COLORS.accent,
    },
  ];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    });
  };

  const getStatusConfig = (status: string) => {
    return (
      ORDER_STATUS_CONFIG[status] ?? {
        color: COLORS.gray[500],
        icon: "help-outline",
        label: status,
      }
    );
  };

  if (isLoading && !profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && !profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={48}
            color={COLORS.error}
          />
          <Text style={styles.errorTitle}>Failed to load profile</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchProfile}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Welcome back, {firstName}! 🌾</Text>
            <Text style={styles.farmName} numberOfLines={1}>
              {farmName}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={handleNotificationPress}
          >
            <Ionicons
              name="notifications-outline"
              size={24}
              color={COLORS.gray[700]}
            />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <VerificationBanner status={verificationStatus} />

        <View style={styles.statsGrid}>
          {statCards.map((stat, index) => (
            <View key={index} style={styles.statCard}>
              <View
                style={[
                  styles.statIcon,
                  { backgroundColor: stat.color + "20" },
                ]}
              >
                <Ionicons
                  name={stat.icon as any}
                  size={22}
                  color={stat.color}
                />
              </View>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[
              styles.actionCard,
              !isVerified() && styles.actionCardDisabled,
            ]}
            onPress={() =>
              handleProtectedAction(() => router.push("/(farmer)/add-product"))
            }
          >
            <View
              style={[
                styles.actionIcon,
                {
                  backgroundColor: isVerified()
                    ? COLORS.primary + "15"
                    : COLORS.gray[200],
                },
              ]}
            >
              <Ionicons
                name="add-circle-outline"
                size={28}
                color={isVerified() ? COLORS.primary : COLORS.gray[400]}
              />
            </View>
            <Text
              style={[
                styles.actionLabel,
                !isVerified() && styles.actionLabelDisabled,
              ]}
            >
              Add Product
            </Text>
            {!isVerified() && (
              <Ionicons
                name="lock-closed"
                size={14}
                color={COLORS.gray[400]}
                style={styles.lockIcon}
              />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionCard,
              !isVerified() && styles.actionCardDisabled,
            ]}
            onPress={() =>
              handleProtectedAction(() =>
                router.push("/(farmer)/(tabs)/orders"),
              )
            }
          >
            <View
              style={[
                styles.actionIcon,
                {
                  backgroundColor: isVerified()
                    ? COLORS.secondary + "15"
                    : COLORS.gray[200],
                },
              ]}
            >
              <Ionicons
                name="eye-outline"
                size={28}
                color={isVerified() ? COLORS.secondary : COLORS.gray[400]}
              />
            </View>
            <Text
              style={[
                styles.actionLabel,
                !isVerified() && styles.actionLabelDisabled,
              ]}
            >
              View Orders
            </Text>
            {!isVerified() && (
              <Ionicons
                name="lock-closed"
                size={14}
                color={COLORS.gray[400]}
                style={styles.lockIcon}
              />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          <TouchableOpacity
            onPress={() =>
              handleProtectedAction(() =>
                router.push("/(farmer)/(tabs)/orders"),
              )
            }
          >
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {ordersLoading && recentOrders.length === 0 ? (
          <View style={styles.emptyOrders}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.emptyText}>Loading orders...</Text>
          </View>
        ) : recentOrders.length === 0 ? (
          <View style={styles.emptyOrders}>
            <Ionicons
              name="receipt-outline"
              size={40}
              color={COLORS.gray[300]}
            />
            <Text style={styles.emptyText}>No recent orders</Text>
          </View>
        ) : (
          <View style={styles.ordersContainer}>
            {recentOrders.map((orderData) => {
              const statusConfig = getStatusConfig(orderData.status);

              const buyerName =
                orderData.order?.buyer?.user?.fullName ?? "Customer";

              const orderTotal =
                orderData.totalAmount ?? orderData.farmerTotal ?? 0;

              const orderDate =
                orderData.createdAt ?? orderData.order?.createdAt ?? "";

              const orderNumber =
                orderData.orderId?.slice(-8)?.toUpperCase() ??
                orderData.segmentId?.slice(-8)?.toUpperCase() ??
                "";

              const itemCount =
                orderData.items?.length ?? orderData.farmerItemCount ?? 0;

              return (
                <TouchableOpacity
                  key={orderData.orderId ?? orderData.segmentId}
                  style={styles.orderCard}
                  onPress={() => handleOrderPress(orderData.orderId)}
                  activeOpacity={0.7}
                >
                  <View style={styles.orderHeader}>
                    <View style={styles.orderInfo}>
                      <Text style={styles.orderNumber} numberOfLines={1}>
                        #ORD{orderNumber}
                      </Text>
                      <Text style={styles.orderBuyer} numberOfLines={1}>
                        {buyerName}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: statusConfig.color + "15" },
                      ]}
                    >
                      <Ionicons
                        name={statusConfig.icon as any}
                        size={14}
                        color={statusConfig.color}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          { color: statusConfig.color },
                        ]}
                      >
                        {statusConfig.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.orderFooter}>
                    <View style={styles.orderMeta}>
                      {itemCount > 0 && (
                        <Text style={styles.orderItems}>
                          {itemCount} {itemCount === 1 ? "item" : "items"}
                        </Text>
                      )}
                      {orderDate ? (
                        <Text style={styles.orderDate}>
                          {formatDate(orderDate)}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={styles.orderTotal}>
                      GH₵ {orderTotal.toLocaleString()}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.xl,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },
  errorTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  errorMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    textAlign: "center",
  },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.sm,
  },
  retryText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: FONTS.sizes.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  greeting: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },
  farmName: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  notificationBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: COLORS.error,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "900",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    gap: SPACING.md,
  },
  statCard: {
    width: "47%",
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  statValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  statLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  seeAll: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },
  actionsContainer: {
    flexDirection: "row",
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  actionCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: "center",
    ...SHADOWS.sm,
  },
  actionCardDisabled: {
    opacity: 0.7,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  actionLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "500",
    color: COLORS.gray[700],
    textAlign: "center",
  },
  actionLabelDisabled: {
    color: COLORS.gray[400],
  },
  lockIcon: {
    marginTop: 4,
  },
  emptyOrders: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: "center",
    ...SHADOWS.sm,
  },
  emptyText: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
  },

  ordersContainer: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  orderCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: SPACING.sm,
  },
  orderInfo: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  orderNumber: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  orderBuyer: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  statusText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
  },
  orderFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  orderMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  orderItems: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  orderDate: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
  },
  orderTotal: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
