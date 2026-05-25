/* eslint-disable react-hooks/exhaustive-deps */

import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  AppState,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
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
import {
  Order,
  OrderStatus,
  PaymentStatus,
  useOrdersStore,
} from "@/store/ordersStore";

const POLL_INTERVAL = 10_000;

const STATUS_CONFIG: Record<
  OrderStatus,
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
    bg: "#FEF3C7",
    icon: "time-outline",
  },
  CONFIRMED: {
    label: "Confirmed",
    color: "#3B82F6",
    bg: "#DBEAFE",
    icon: "checkmark-circle-outline",
  },
  SHIPPED: {
    label: "Shipped",
    color: "#06B6D4",
    bg: "#CFFAFE",
    icon: "car-outline",
  },
  DELIVERED: {
    label: "Delivered",
    color: "#10B981",
    bg: "#D1FAE5",
    icon: "checkmark-done-outline",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "#EF4444",
    bg: "#FEE2E2",
    icon: "close-circle-outline",
  },
};

const PAYMENT_STATUS_CONFIG: Record<
  PaymentStatus,
  {
    label: string;
    color: string;
    bg: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  UNPAID: {
    label: "Unpaid",
    color: "#9CA3AF",
    bg: "#F3F4F6",
    icon: "card-outline",
  },
  PENDING: {
    label: "Payment Pending",
    color: "#F59E0B",
    bg: "#FEF3C7",
    icon: "hourglass-outline",
  },
  PAID: {
    label: "Paid",
    color: "#10B981",
    bg: "#D1FAE5",
    icon: "checkmark-circle",
  },
  FAILED: {
    label: "Payment Failed",
    color: "#EF4444",
    bg: "#FEE2E2",
    icon: "alert-circle-outline",
  },
  REFUNDED: {
    label: "Refunded",
    color: "#8B5CF6",
    bg: "#EDE9FE",
    icon: "return-down-back-outline",
  },
};

type FilterTab = "all" | "pending" | "active" | "completed" | "cancelled";

const FILTER_TABS: {
  key: FilterTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: "all", label: "All Orders", icon: "list-outline" },
  { key: "pending", label: "Pending", icon: "time-outline" },
  { key: "active", label: "Active", icon: "sync-outline" },
  { key: "completed", label: "Completed", icon: "checkmark-done-outline" },
  { key: "cancelled", label: "Cancelled", icon: "close-circle-outline" },
];

export default function FarmerOrdersScreen() {
  const { orders, stats, loading, fetchOrders, fetchStats, silentRefreshAll } =
    useOrdersStore();

  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [initialLoaded, setInitialLoaded] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appStateRef = useRef(AppState.currentState);

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!initialLoaded) {
          await Promise.all([fetchOrders(), fetchStats()]);
          setInitialLoaded(true);
        } else {
          silentRefreshAll();
        }
      };
      load();

      pollRef.current = setInterval(() => {
        silentRefreshAll();
      }, POLL_INTERVAL);

      return () => {
        if (pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      };
    }, [initialLoaded]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        silentRefreshAll();
      }
      appStateRef.current = nextAppState;
    });

    return () => subscription.remove();
  }, []);

  const counts = useMemo(() => {
    if (stats) {
      return {
        all: stats.total,
        pending: stats.pending,
        active: stats.active,
        completed: stats.delivered,
        cancelled: stats.cancelled,
      };
    }
    return {
      all: orders.length,
      pending: orders.filter((o) => o.status === "PENDING").length,
      active: orders.filter((o) => ["CONFIRMED", "SHIPPED"].includes(o.status))
        .length,
      completed: orders.filter((o) => o.status === "DELIVERED").length,
      cancelled: orders.filter((o) => o.status === "CANCELLED").length,
    };
  }, [orders, stats]);

  const filteredOrders = useMemo(() => {
    switch (activeFilter) {
      case "pending":
        return orders.filter((o) => o.status === "PENDING");
      case "active":
        return orders.filter((o) =>
          ["CONFIRMED", "SHIPPED"].includes(o.status),
        );
      case "completed":
        return orders.filter((o) => o.status === "DELIVERED");
      case "cancelled":
        return orders.filter((o) => o.status === "CANCELLED");
      default:
        return orders;
    }
  }, [orders, activeFilter]);

  const getRiderStatusLabel = (item: Order): string | null => {
    if (item.riderType === "EXTERNAL") {
      return item.externalRiderName || "External Rider";
    }

    if (item.rider?.user?.fullName) {
      return item.rider.user.fullName;
    }

    if (item.delivery?.rider?.user?.fullName) {
      return item.delivery.rider.user.fullName;
    }

    if (item.deliveryStatus === "PENDING") {
      return "Awaiting rider";
    }

    return null;
  };

  const renderOrderCard = ({ item }: { item: Order }) => {
    const s = STATUS_CONFIG[item.status] || STATUS_CONFIG.PENDING;
    const ps = PAYMENT_STATUS_CONFIG["PAID"];
    const riderLabel = getRiderStatusLabel(item);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() =>
          router.push({
            pathname: "/(farmer)/orders/[id]",
            params: { id: item.orderId },
          })
        }
      >
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.orderNo}>
              #ORD{item.orderId.slice(-8).toUpperCase()}
            </Text>
            <Text style={styles.buyerName}>
              {item.order.buyer?.user?.fullName ||
                item.order.contactName ||
                "Customer"}
            </Text>
            <Text style={styles.location}>
              {item.order.deliveryAddress ||
                item.order.deliveryCity ||
                "Pickup"}
            </Text>
          </View>

          <View style={styles.statusColumn}>
            <View style={[styles.statusPill, { backgroundColor: s.bg }]}>
              <Ionicons name={s.icon} size={14} color={s.color} />
              <Text style={[styles.statusText, { color: s.color }]}>
                {s.label}
              </Text>
            </View>

            <View style={[styles.paymentPill, { backgroundColor: ps.bg }]}>
              <Ionicons name={ps.icon} size={12} color={ps.color} />
              <Text style={[styles.paymentText, { color: ps.color }]}>
                {ps.label}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.fulfillmentRow}>
          <View
            style={[
              styles.fulfillmentBadge,
              {
                backgroundColor:
                  item.order.fulfillmentType === "DELIVERY"
                    ? "#DBEAFE"
                    : "#FEF3C7",
              },
            ]}
          >
            <Ionicons
              name={
                item.order.fulfillmentType === "DELIVERY"
                  ? "car-outline"
                  : "storefront-outline"
              }
              size={12}
              color={
                item.order.fulfillmentType === "DELIVERY"
                  ? "#3B82F6"
                  : "#F59E0B"
              }
            />
            <Text
              style={[
                styles.fulfillmentText,
                {
                  color:
                    item.order.fulfillmentType === "DELIVERY"
                      ? "#3B82F6"
                      : "#F59E0B",
                },
              ]}
            >
              {item.order.fulfillmentType}
            </Text>
          </View>

          {riderLabel && item.order.fulfillmentType === "DELIVERY" && (
            <Text style={styles.riderLabel} numberOfLines={1}>
              {riderLabel}
            </Text>
          )}
        </View>

        <View style={styles.divider} />

        <View style={styles.cardBottom}>
          <Text style={styles.itemsText}>
            {item.farmerItemCount} item{item.farmerItemCount > 1 ? "s" : ""} •{" "}
            {item.farmerUnitCount} units
          </Text>
          <Text style={styles.total}>GH₵ {item.farmerTotal.toFixed(2)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const getEmptyMessage = () => {
    switch (activeFilter) {
      case "pending":
        return "No pending orders at the moment.";
      case "active":
        return "No active orders being processed.";
      case "completed":
        return "No completed orders yet.";
      case "cancelled":
        return "No cancelled orders.";
      default:
        return "Paid orders from buyers will appear here.";
    }
  };

  if (loading && !initialLoaded && orders.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Orders</Text>
            <Text style={styles.subtitle}>Loading your orders…</Text>
          </View>
        </View>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Loading orders...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Orders</Text>
          <Text style={styles.subtitle}>
            {counts.pending > 0
              ? `${counts.pending} pending order${counts.pending > 1 ? "s" : ""} need attention`
              : "Manage your paid customer orders"}
          </Text>
        </View>

        <TouchableOpacity style={styles.searchButton}>
          <Ionicons name="search-outline" size={22} color={COLORS.gray[700]} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScrollContent}
        style={styles.filterScrollContainer}
      >
        {FILTER_TABS.map((tab) => {
          const isActive = activeFilter === tab.key;
          const count = counts[tab.key];

          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setActiveFilter(tab.key)}
            >
              <Ionicons
                name={tab.icon}
                size={16}
                color={isActive ? COLORS.white : COLORS.gray[600]}
              />
              <Text
                style={[
                  styles.filterChipText,
                  isActive && styles.filterChipTextActive,
                ]}
              >
                {tab.label}
              </Text>
              {count > 0 && (
                <View style={[styles.badge, isActive && styles.badgeActive]}>
                  <Text
                    style={[
                      styles.badgeText,
                      isActive && styles.badgeTextActive,
                    ]}
                  >
                    {count > 99 ? "99+" : count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.orderId}
        renderItem={renderOrderCard}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="receipt-outline"
              size={56}
              color={COLORS.gray[300]}
            />
            <Text style={styles.emptyTitle}>No orders</Text>
            <Text style={styles.emptySub}>{getEmptyMessage()}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  subtitle: {
    marginTop: 2,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  searchButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },

  filterScrollContainer: { maxHeight: 50, marginBottom: SPACING.md },
  filterScrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.white,
    gap: SPACING.xs,
    ...SHADOWS.sm,
  },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterChipText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[600],
  },
  filterChipTextActive: { color: COLORS.white },
  badge: {
    backgroundColor: COLORS.gray[200],
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    alignItems: "center",
  },
  badgeActive: { backgroundColor: "rgba(255,255,255,0.25)" },
  badgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "800",
    color: COLORS.gray[700],
  },
  badgeTextActive: { color: COLORS.white },

  list: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: SPACING.md,
  },
  orderNo: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  buyerName: {
    marginTop: 4,
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  location: {
    marginTop: 2,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },

  statusColumn: {
    alignItems: "flex-end",
    gap: 6,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  statusText: { fontSize: FONTS.sizes.xs, fontWeight: "800" },

  paymentPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  paymentText: {
    fontSize: 10,
    fontWeight: "700",
  },

  fulfillmentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  fulfillmentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  fulfillmentText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
  },
  riderLabel: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "600",
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginVertical: SPACING.md,
  },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemsText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "600",
  },
  total: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.primary,
    fontWeight: "900",
  },

  empty: { alignItems: "center", paddingTop: SPACING.xxl },
  emptyTitle: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[700],
  },
  emptySub: {
    marginTop: 4,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    textAlign: "center",
  },

  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loaderText: {
    marginTop: SPACING.md,
    color: COLORS.gray[500],
    fontSize: FONTS.sizes.sm,
  },
});
