/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLORS, FONTS, SHADOWS, SPACING } from "@/constants/theme";
import { useRiderDeliveryStore } from "@/store/riderDeliveryStore";
import { DeliveryStatus, RiderOrder } from "@/types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TabType = "pending" | "active" | "completed" | "all";

interface TabConfig {
  key: TabType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}

const TABS: TabConfig[] = [
  {
    key: "pending",
    label: "Requests",
    icon: "notifications-outline",
    activeIcon: "notifications",
  },
  {
    key: "active",
    label: "Active",
    icon: "bicycle-outline",
    activeIcon: "bicycle",
  },
  {
    key: "completed",
    label: "Done",
    icon: "checkmark-circle-outline",
    activeIcon: "checkmark-circle",
  },
  { key: "all", label: "All", icon: "list-outline", activeIcon: "list" },
];

const getDeliveryStatusConfig = (status: DeliveryStatus) => {
  const configs: Record<
    DeliveryStatus,
    {
      label: string;
      color: string;
      bgColor: string;
      icon: keyof typeof Ionicons.glyphMap;
    }
  > = {
    PENDING: {
      label: "Pending",
      color: "#F59E0B",
      bgColor: "#FEF3C7",
      icon: "time-outline",
    },
    ACCEPTED: {
      label: "Accepted",
      color: "#3B82F6",
      bgColor: "#DBEAFE",
      icon: "checkmark-circle-outline",
    },
    PICKING_UP: {
      label: "Heading to Farmer",
      color: "#8B5CF6",
      bgColor: "#EDE9FE",
      icon: "navigate-outline",
    },
    PICKED_UP: {
      label: "Picked Up",
      color: "#06B6D4",
      bgColor: "#CFFAFE",
      icon: "cube-outline",
    },
    IN_TRANSIT: {
      label: "In Transit",
      color: "#F97316",
      bgColor: "#FFF7ED",
      icon: "bicycle-outline",
    },
    DELIVERED: {
      label: "Delivered",
      color: "#10B981",
      bgColor: "#D1FAE5",
      icon: "checkmark-done-outline",
    },
    CANCELLED: {
      label: "Cancelled",
      color: "#EF4444",
      bgColor: "#FEE2E2",
      icon: "close-circle-outline",
    },
  };
  return configs[status] || configs.PENDING;
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return `Today, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}`;
  } else if (diffDays === 1) {
    return `Yesterday`;
  } else if (diffDays < 7) {
    return d.toLocaleDateString("en-US", { weekday: "short" });
  }
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function OrdersScreen() {
  const {
    pendingAssignments,
    orders,
    ordersLoading,
    pendingLoading,
    fetchPendingAssignments,
    fetchOrders,
  } = useRiderDeliveryStore();

  const [activeTab, setActiveTab] = useState<TabType>("pending");
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchPendingAssignments();
      fetchOrders();
    }, []),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchPendingAssignments(), fetchOrders()]);
    setRefreshing(false);
  };

  const activeOrders = orders.filter(
    (o) =>
      o.delivery &&
      ["ACCEPTED", "PICKING_UP", "PICKED_UP", "IN_TRANSIT"].includes(
        o.delivery.status,
      ),
  );

  const completedOrders = orders.filter(
    (o) => o.delivery && o.delivery.status === "DELIVERED",
  );

  const getFilteredData = (): (RiderOrder | any)[] => {
    switch (activeTab) {
      case "pending":
        return pendingAssignments as any[];
      case "active":
        return activeOrders;
      case "completed":
        return completedOrders;
      case "all":
        return orders;
      default:
        return [];
    }
  };

  const filteredData = getFilteredData();

  const getTabCount = (tab: TabType): number => {
    switch (tab) {
      case "pending":
        return pendingAssignments.length;
      case "active":
        return activeOrders.length;
      case "completed":
        return completedOrders.length;
      case "all":
        return orders.length;
      default:
        return 0;
    }
  };

  const handleOrderPress = (item: any) => {
    if (activeTab === "pending") {
      router.push({
        pathname: "/(rider)/delivery/[id]" as any,
        params: { id: item.order?.id || item.orderId },
      });
    } else {
      router.push({
        pathname: "/(rider)/delivery/[id]" as any,
        params: { id: item.id },
      });
    }
  };

  const renderTab = (tab: TabConfig, index: number) => {
    const isActive = activeTab === tab.key;
    const count = getTabCount(tab.key);

    return (
      <TouchableOpacity
        key={tab.key}
        style={[styles.tab, isActive && styles.tabActive]}
        onPress={() => setActiveTab(tab.key)}
        activeOpacity={0.7}
      >
        <View style={styles.tabIconWrapper}>
          <Ionicons
            name={isActive ? tab.activeIcon : tab.icon}
            size={20}
            color={isActive ? COLORS.secondary : COLORS.gray[400]}
          />
          {count > 0 && (
            <View
              style={[
                styles.tabBadge,
                isActive && styles.tabBadgeActive,
                tab.key === "pending" &&
                  count > 0 && { backgroundColor: "#EF4444" },
              ]}
            >
              <Text style={styles.tabBadgeText}>
                {count > 99 ? "99+" : count}
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
          {tab.label}
        </Text>
        {isActive && <View style={styles.tabIndicator} />}
      </TouchableOpacity>
    );
  };

  const renderPendingCard = ({ item }: { item: any }) => {
    const order = item.order;
    const firstItem = order?.items?.[0];
    const farmName = firstItem?.product?.farmerProfile?.farmName || "Farm";

    return (
      <TouchableOpacity
        style={styles.orderCard}
        onPress={() => handleOrderPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.pendingAccent} />

        <View style={styles.cardContent}>
          <View style={styles.orderHeader}>
            <View style={styles.orderIdRow}>
              <View style={styles.orderIdBadge}>
                <Ionicons
                  name="receipt-outline"
                  size={14}
                  color={COLORS.secondary}
                />
                <Text style={styles.orderNumber}>
                  #ORD{order?.id?.slice(-8).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
            </View>
            <View style={styles.pendingStatusBadge}>
              <View style={styles.pendingPulse} />
              <Text style={styles.pendingStatusText}>New Request</Text>
            </View>
          </View>

          <View style={styles.routeContainer}>
            <View style={styles.routeTimeline}>
              <View
                style={[
                  styles.routeTimelineDot,
                  { backgroundColor: "#10B981" },
                ]}
              />
              <View style={styles.routeTimelineLine} />
              <View
                style={[
                  styles.routeTimelineDot,
                  { backgroundColor: COLORS.secondary },
                ]}
              />
            </View>
            <View style={styles.routeDetails}>
              <View style={styles.routeStop}>
                <Text style={styles.routeStopLabel}>PICKUP</Text>
                <Text style={styles.routeStopName} numberOfLines={1}>
                  {farmName}
                </Text>
              </View>
              <View style={[styles.routeStop, { marginTop: SPACING.md }]}>
                <Text style={styles.routeStopLabel}>DROP-OFF</Text>
                <Text style={styles.routeStopName} numberOfLines={1}>
                  {order?.deliveryAddress || order?.contactName}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.itemsChip}>
              <Ionicons
                name="cube-outline"
                size={14}
                color={COLORS.gray[500]}
              />
              <Text style={styles.itemsChipText}>
                {order?.items?.length} item
                {order?.items?.length > 1 ? "s" : ""}
              </Text>
            </View>
            <View style={styles.respondButton}>
              <Text style={styles.respondButtonText}>View & Respond</Text>
              <Ionicons
                name="arrow-forward"
                size={14}
                color={COLORS.secondary}
              />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderOrderCard = ({ item }: { item: RiderOrder }) => {
    if (!item.delivery) return null;

    const statusConfig = getDeliveryStatusConfig(item.delivery.status);
    const isActive = [
      "ACCEPTED",
      "PICKING_UP",
      "PICKED_UP",
      "IN_TRANSIT",
    ].includes(item.delivery.status);
    const firstItem = item.items[0];
    const farmName = firstItem?.product?.farmerProfile?.farmName || "Farm";

    return (
      <TouchableOpacity
        style={[styles.orderCard, isActive && styles.orderCardActive]}
        onPress={() => handleOrderPress(item)}
        activeOpacity={0.7}
      >
        {isActive && <View style={styles.activeAccent} />}

        <View style={styles.cardContent}>
          <View style={styles.orderHeader}>
            <View style={styles.orderIdRow}>
              <View style={styles.orderIdBadge}>
                <Ionicons
                  name="receipt-outline"
                  size={14}
                  color={COLORS.gray[500]}
                />
                <Text style={styles.orderNumber}>
                  #{item.id.slice(-8).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
            </View>
            <View
              style={[
                styles.statusChip,
                { backgroundColor: statusConfig.bgColor },
              ]}
            >
              <Ionicons
                name={statusConfig.icon}
                size={13}
                color={statusConfig.color}
              />
              <Text
                style={[styles.statusChipText, { color: statusConfig.color }]}
              >
                {statusConfig.label}
              </Text>
            </View>
          </View>

          <View style={styles.routeContainer}>
            <View style={styles.routeTimeline}>
              <View
                style={[
                  styles.routeTimelineDot,
                  { backgroundColor: "#10B981" },
                ]}
              />
              <View
                style={[
                  styles.routeTimelineLine,
                  isActive && { borderColor: COLORS.secondary + "40" },
                ]}
              />
              <View
                style={[
                  styles.routeTimelineDot,
                  { backgroundColor: COLORS.secondary },
                ]}
              />
            </View>
            <View style={styles.routeDetails}>
              <View style={styles.routeStop}>
                <Text style={styles.routeStopLabel}>PICKUP</Text>
                <Text style={styles.routeStopName} numberOfLines={1}>
                  {farmName}
                </Text>
              </View>
              <View style={[styles.routeStop, { marginTop: SPACING.md }]}>
                <Text style={styles.routeStopLabel}>DROP-OFF</Text>
                <Text style={styles.routeStopName} numberOfLines={1}>
                  {item.deliveryAddress || item.contactName}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.itemsChip}>
              <Ionicons
                name="cube-outline"
                size={14}
                color={COLORS.gray[500]}
              />
              <Text style={styles.itemsChipText} numberOfLines={1}>
                {item.items.length} item{item.items.length > 1 ? "s" : ""} •{" "}
                {item.items
                  .map((i) => `${i.quantity}x ${i.product.name}`)
                  .slice(0, 2)
                  .join(", ")}
              </Text>
            </View>
          </View>

          {isActive && (
            <LinearGradient
              colors={[COLORS.secondary, "#2D8A6E"]}
              style={styles.manageBar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Ionicons name="bicycle" size={18} color={COLORS.white} />
              <Text style={styles.manageBarText}>Manage Delivery</Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color="rgba(255,255,255,0.7)"
              />
            </LinearGradient>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    const emptyConfig = {
      pending: {
        icon: "notifications-off-outline" as keyof typeof Ionicons.glyphMap,
        title: "No Pending Requests",
        message:
          "When farmers assign you a delivery, it will appear here. Stay tuned!",
        gradient: ["#FEF3C7", "#FDE68A"] as [string, string],
      },
      active: {
        icon: "bicycle-outline" as keyof typeof Ionicons.glyphMap,
        title: "No Active Deliveries",
        message:
          "Accept a delivery request to get started. Your active deliveries will show here.",
        gradient: ["#DBEAFE", "#BFDBFE"] as [string, string],
      },
      completed: {
        icon: "trophy-outline" as keyof typeof Ionicons.glyphMap,
        title: "No Completed Deliveries",
        message:
          "Complete your first delivery to build your history and earnings.",
        gradient: ["#D1FAE5", "#A7F3D0"] as [string, string],
      },
      all: {
        icon: "file-tray-outline" as keyof typeof Ionicons.glyphMap,
        title: "No Orders Yet",
        message:
          "Your complete delivery history will appear here once you start.",
        gradient: ["#F3F4F6", "#E5E7EB"] as [string, string],
      },
    };

    const config = emptyConfig[activeTab];

    return (
      <View style={styles.emptyContainer}>
        <LinearGradient colors={config.gradient} style={styles.emptyIconCircle}>
          <Ionicons name={config.icon} size={48} color={COLORS.gray[400]} />
        </LinearGradient>
        <Text style={styles.emptyTitle}>{config.title}</Text>
        <Text style={styles.emptyMessage}>{config.message}</Text>
        <TouchableOpacity
          style={styles.emptyRefreshButton}
          onPress={handleRefresh}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh-outline" size={18} color={COLORS.secondary} />
          <Text style={styles.emptyRefreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const isLoadingData =
    (activeTab === "pending" && pendingLoading) ||
    (activeTab !== "pending" && ordersLoading);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>My Deliveries</Text>
          <Text style={styles.headerSubtitle}>
            {orders.length} total • {activeOrders.length} active
          </Text>
        </View>
      </View>

      <View style={styles.tabsWrapper}>
        <View style={styles.tabsContainer}>
          {TABS.map((tab, index) => renderTab(tab, index))}
        </View>
      </View>
      {isLoadingData && filteredData.length === 0 ? (
        <View style={styles.loadingContainer}>
          <View style={styles.loadingSpinner}>
            <ActivityIndicator size="large" color={COLORS.secondary} />
          </View>
          <Text style={styles.loadingText}>Loading deliveries...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredData}
          keyExtractor={(item) => item.id}
          renderItem={
            activeTab === "pending" ? renderPendingCard : renderOrderCard
          }
          contentContainerStyle={[
            styles.listContent,
            filteredData.length === 0 && styles.listContentEmpty,
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[COLORS.secondary]}
              tintColor={COLORS.secondary}
            />
          }
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFB",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.white,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.gray[800],
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: 2,
    fontWeight: "500",
  },

  tabsWrapper: {
    backgroundColor: COLORS.white,
    paddingBottom: SPACING.xs,
    borderBottomWidth: 0,
    ...SHADOWS.sm,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  tabsContainer: {
    flexDirection: "row",
    paddingHorizontal: SPACING.md,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: SPACING.sm,
    position: "relative",
  },
  tabActive: {},
  tabIconWrapper: {
    position: "relative",
    marginBottom: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.gray[400],
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: COLORS.secondary,
    fontWeight: "700",
  },
  tabIndicator: {
    position: "absolute",
    bottom: 0,
    left: "25%",
    right: "25%",
    height: 3,
    backgroundColor: COLORS.secondary,
    borderRadius: 2,
  },
  tabBadge: {
    position: "absolute",
    top: -6,
    right: -10,
    backgroundColor: COLORS.gray[400],
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  tabBadgeActive: {
    backgroundColor: COLORS.secondary,
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.white,
  },

  listContent: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  listContentEmpty: {
    flex: 1,
  },

  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    overflow: "hidden",
    ...SHADOWS.sm,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  orderCardActive: {
    shadowColor: COLORS.secondary,
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 5,
  },
  pendingAccent: {
    height: 4,
    backgroundColor: "#F59E0B",
  },
  activeAccent: {
    height: 4,
    backgroundColor: COLORS.secondary,
  },
  cardContent: {
    padding: SPACING.md,
  },

  orderHeader: {
    marginBottom: SPACING.md,
  },
  orderIdRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.xs,
  },
  orderIdBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  orderNumber: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    letterSpacing: 0.5,
  },
  orderDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontWeight: "500",
  },

  pendingStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  pendingPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#F59E0B",
  },
  pendingStatusText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#D97706",
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: "700",
  },

  routeContainer: {
    flexDirection: "row",
    marginBottom: SPACING.md,
    backgroundColor: "#F8FAFB",
    borderRadius: 12,
    padding: SPACING.md,
  },
  routeTimeline: {
    alignItems: "center",
    marginRight: SPACING.md,
    paddingTop: 2,
  },
  routeTimelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  routeTimelineLine: {
    flex: 1,
    width: 0,
    borderLeftWidth: 2,
    borderStyle: "dashed",
    borderColor: COLORS.gray[200],
    marginVertical: 2,
  },
  routeDetails: {
    flex: 1,
  },
  routeStop: {},
  routeStopLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.gray[400],
    letterSpacing: 1,
    marginBottom: 2,
  },
  routeStopName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },

  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemsChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  itemsChipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "500",
    flex: 1,
  },
  respondButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.secondary + "12",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  respondButtonText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.secondary,
  },

  manageBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  manageBarText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.white,
    flex: 1,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl * 1.5,
  },
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
    textAlign: "center",
  },
  emptyMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    textAlign: "center",
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  emptyRefreshButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: COLORS.secondary + "30",
    backgroundColor: COLORS.secondary + "08",
  },
  emptyRefreshText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.secondary,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingSpinner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.secondary + "10",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
    fontWeight: "500",
  },
});
