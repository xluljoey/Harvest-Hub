import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

interface Order {
  id: string;
  orderNumber: string;
  date: string;
  status: OrderStatus;
  total: number;
  itemCount: number;
  farmerName: string;
  farmerAvatar: string;
  items: { name: string; image: string; qty: number; price: number }[];
}

const MOCK_ORDERS: Order[] = [
  {
    id: "1",
    orderNumber: "ORD-2024-001",
    date: "Dec 15, 2024",
    status: "delivered",
    total: 75.0,
    itemCount: 3,
    farmerName: "Kofi's Farm",
    farmerAvatar: "https://i.pravatar.cc/150?img=10",
    items: [
      {
        name: "Fresh Tomatoes",
        image:
          "https://images.unsplash.com/photo-1546470427-e26264be0b11?w=200",
        qty: 5,
        price: 15,
      },
      {
        name: "Garden Eggs",
        image:
          "https://images.unsplash.com/photo-1613881553903-4f023a4e6b43?w=200",
        qty: 2,
        price: 10,
      },
    ],
  },
  {
    id: "2",
    orderNumber: "ORD-2024-002",
    date: "Dec 12, 2024",
    status: "shipped",
    total: 24.0,
    itemCount: 2,
    farmerName: "Ama Farms",
    farmerAvatar: "https://i.pravatar.cc/150?img=11",
    items: [
      {
        name: "Ripe Plantains",
        image:
          "https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=200",
        qty: 3,
        price: 8,
      },
    ],
  },
  {
    id: "3",
    orderNumber: "ORD-2024-003",
    date: "Dec 10, 2024",
    status: "pending",
    total: 85.0,
    itemCount: 1,
    farmerName: "Northern Farms",
    farmerAvatar: "https://i.pravatar.cc/150?img=13",
    items: [
      {
        name: "Local Rice",
        image:
          "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200",
        qty: 1,
        price: 85,
      },
    ],
  },
  {
    id: "4",
    orderNumber: "ORD-2024-004",
    date: "Dec 5, 2024",
    status: "cancelled",
    total: 36.0,
    itemCount: 3,
    farmerName: "Kwame Orchards",
    farmerAvatar: "https://i.pravatar.cc/150?img=12",
    items: [
      {
        name: "Fresh Oranges",
        image:
          "https://images.unsplash.com/photo-1547514701-42782101795e?w=200",
        qty: 3,
        price: 12,
      },
    ],
  },
  {
    id: "5",
    orderNumber: "ORD-2024-005",
    date: "Nov 28, 2024",
    status: "delivered",
    total: 42.0,
    itemCount: 2,
    farmerName: "Volta Farms",
    farmerAvatar: "https://i.pravatar.cc/150?img=14",
    items: [
      {
        name: "Fresh Cassava",
        image:
          "https://images.unsplash.com/photo-1598030304671-5aa1d6f21128?w=200",
        qty: 2,
        price: 20,
      },
    ],
  },
];

const STATUS_CONFIG: Record<
  OrderStatus,
  { color: string; bgColor: string; icon: string; label: string }
> = {
  pending: {
    color: "#F59E0B",
    bgColor: "#FEF3C7",
    icon: "time",
    label: "Pending",
  },
  confirmed: {
    color: COLORS.primary,
    bgColor: COLORS.primary + "15",
    icon: "checkmark-circle",
    label: "Confirmed",
  },
  shipped: {
    color: "#3B82F6",
    bgColor: "#DBEAFE",
    icon: "car",
    label: "In Transit",
  },
  delivered: {
    color: "#10B981",
    bgColor: "#D1FAE5",
    icon: "checkmark-done-circle",
    label: "Delivered",
  },
  cancelled: {
    color: "#EF4444",
    bgColor: "#FEE2E2",
    icon: "close-circle",
    label: "Cancelled",
  },
};

type TabKey = "all" | OrderStatus;

const VALID_TABS: TabKey[] = [
  "all",
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

interface Tab {
  key: TabKey;
  label: string;
  icon: string;
}

export default function OrderHistoryScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();

  const getInitialTab = (): TabKey => {
    if (tab && VALID_TABS.includes(tab as TabKey)) {
      return tab as TabKey;
    }
    return "all";
  };

  const [activeTab, setActiveTab] = useState<TabKey>(getInitialTab);

  useEffect(() => {
    if (tab && VALID_TABS.includes(tab as TabKey)) {
      setActiveTab(tab as TabKey);
    }
  }, [tab]);

  const tabs: Tab[] = [
    { key: "all", label: "All", icon: "grid-outline" },
    { key: "pending", label: "Pending", icon: "time-outline" },
    { key: "shipped", label: "In Transit", icon: "car-outline" },
    {
      key: "delivered",
      label: "Delivered",
      icon: "checkmark-done-circle-outline",
    },
    { key: "cancelled", label: "Cancelled", icon: "close-circle-outline" },
  ];

  const orderCounts = useMemo(() => {
    const counts: Record<string, number> = { all: MOCK_ORDERS.length };
    MOCK_ORDERS.forEach((order) => {
      counts[order.status] = (counts[order.status] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredOrders =
    activeTab === "all"
      ? MOCK_ORDERS
      : MOCK_ORDERS.filter((o) => o.status === activeTab);

  const renderProgressSteps = (status: OrderStatus) => {
    const steps = ["confirmed", "shipped", "delivered"];
    const currentStep = steps.indexOf(status);

    if (status === "cancelled" || status === "pending") return null;

    return (
      <View style={styles.progressContainer}>
        {steps.map((step, index) => (
          <React.Fragment key={step}>
            <View style={styles.progressStep}>
              <View
                style={[
                  styles.progressDot,
                  index <= currentStep
                    ? styles.progressDotActive
                    : styles.progressDotInactive,
                ]}
              >
                {index <= currentStep && (
                  <Ionicons name="checkmark" size={10} color={COLORS.white} />
                )}
              </View>
              <Text
                style={[
                  styles.progressLabel,
                  index <= currentStep && styles.progressLabelActive,
                ]}
              >
                {step === "confirmed"
                  ? "Confirmed"
                  : step === "shipped"
                    ? "In Transit"
                    : "Delivered"}
              </Text>
            </View>
            {index < steps.length - 1 && (
              <View
                style={[
                  styles.progressLine,
                  index < currentStep
                    ? styles.progressLineActive
                    : styles.progressLineInactive,
                ]}
              />
            )}
          </React.Fragment>
        ))}
      </View>
    );
  };

  const renderOrder = ({ item }: { item: Order }) => {
    const statusConfig = STATUS_CONFIG[item.status];

    return (
      <TouchableOpacity style={styles.orderCard} activeOpacity={0.7}>
        <View style={styles.orderHeader}>
          <View style={styles.orderHeaderLeft}>
            <View
              style={[
                styles.orderIconContainer,
                { backgroundColor: statusConfig.bgColor },
              ]}
            >
              <Ionicons
                name={statusConfig.icon as any}
                size={22}
                color={statusConfig.color}
              />
            </View>
            <View>
              <Text style={styles.orderNumber}>{item.orderNumber}</Text>
              <Text style={styles.orderDate}>{item.date}</Text>
            </View>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusConfig.bgColor },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: statusConfig.color },
              ]}
            />
            <Text style={[styles.statusText, { color: statusConfig.color }]}>
              {statusConfig.label}
            </Text>
          </View>
        </View>

        {renderProgressSteps(item.status)}

        <View style={styles.divider} />

        <TouchableOpacity
          style={styles.orderFarmer}
          onPress={() => router.push(`/(buyer)/farmer/${item.id}`)}
        >
          <Image
            source={{ uri: item.farmerAvatar }}
            style={styles.orderFarmerAvatar}
          />
          <Text style={styles.orderFarmerName}>{item.farmerName}</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.gray[400]} />
        </TouchableOpacity>

        <View style={styles.orderItems}>
          {item.items.map((product, idx) => (
            <View
              key={idx}
              style={[
                styles.orderItem,
                idx < item.items.length - 1 && styles.orderItemBorder,
              ]}
            >
              <Image
                source={{ uri: product.image }}
                style={styles.orderItemImage}
              />
              <View style={styles.orderItemInfo}>
                <Text style={styles.orderItemName}>{product.name}</Text>
                <Text style={styles.orderItemQty}>
                  Qty: {product.qty} × GH₵ {product.price.toFixed(2)}
                </Text>
              </View>
              <Text style={styles.orderItemPrice}>
                GH₵ {(product.price * product.qty).toFixed(2)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.orderFooter}>
          <View>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.orderTotal}>GH₵ {item.total.toFixed(2)}</Text>
          </View>

          <View style={styles.footerActions}>
            {item.status === "delivered" && (
              <>
                <TouchableOpacity style={styles.reviewBtn}>
                  <Ionicons
                    name="star-outline"
                    size={16}
                    color={COLORS.accent}
                  />
                  <Text style={styles.reviewBtnText}>Review</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.reorderBtn}>
                  <Ionicons name="refresh" size={16} color={COLORS.primary} />
                  <Text style={styles.reorderText}>Reorder</Text>
                </TouchableOpacity>
              </>
            )}
            {item.status === "shipped" && (
              <TouchableOpacity style={styles.trackBtn}>
                <Ionicons name="navigate" size={16} color={COLORS.white} />
                <Text style={styles.trackText}>Track Order</Text>
              </TouchableOpacity>
            )}
            {item.status === "pending" && (
              <TouchableOpacity style={styles.cancelBtn}>
                <Ionicons name="close-outline" size={16} color={COLORS.error} />
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>My Orders</Text>
          <Text style={styles.headerSubtitle}>{MOCK_ORDERS.length} orders</Text>
        </View>
        <TouchableOpacity style={styles.searchBtn}>
          <Ionicons name="search-outline" size={22} color={COLORS.gray[700]} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabBarContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBarScroll}
        >
          {tabs.map((tabItem) => {
            const isActive = activeTab === tabItem.key;
            const count = orderCounts[tabItem.key] || 0;

            return (
              <TouchableOpacity
                key={tabItem.key}
                style={[styles.tab, isActive && styles.tabActive]}
                onPress={() => setActiveTab(tabItem.key)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={
                    (isActive
                      ? tabItem.icon.replace("-outline", "")
                      : tabItem.icon) as any
                  }
                  size={18}
                  color={isActive ? COLORS.white : COLORS.gray[600]}
                />
                <Text
                  style={[styles.tabText, isActive && styles.tabTextActive]}
                >
                  {tabItem.label}
                </Text>
                {count > 0 && (
                  <View
                    style={[styles.tabBadge, isActive && styles.tabBadgeActive]}
                  >
                    <Text
                      style={[
                        styles.tabBadgeText,
                        isActive && styles.tabBadgeTextActive,
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      {activeTab === "all" && (
        <View style={styles.summaryContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.summaryScroll}
          >
            {[
              {
                label: "Active Orders",
                value: MOCK_ORDERS.filter(
                  (o) => o.status === "pending" || o.status === "shipped",
                ).length.toString(),
                icon: "time",
                color: "#F59E0B",
              },
              {
                label: "Completed",
                value: MOCK_ORDERS.filter(
                  (o) => o.status === "delivered",
                ).length.toString(),
                icon: "checkmark-done-circle",
                color: "#10B981",
              },
            ].map((stat, index) => (
              <View key={index} style={styles.summaryCard}>
                <View
                  style={[
                    styles.summaryIcon,
                    { backgroundColor: stat.color + "15" },
                  ]}
                >
                  <Ionicons
                    name={stat.icon as any}
                    size={20}
                    color={stat.color}
                  />
                </View>
                <Text style={styles.summaryValue}>{stat.value}</Text>
                <Text style={styles.summaryLabel}>{stat.label}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
              <Ionicons
                name="receipt-outline"
                size={64}
                color={COLORS.gray[300]}
              />
            </View>
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptySubtitle}>
              {activeTab === "all"
                ? "You haven't placed any orders yet"
                : `You have no ${activeTab} orders`}
            </Text>
            <TouchableOpacity
              style={styles.shopBtn}
              onPress={() => router.push("/(buyer)/(tabs)")}
            >
              <Text style={styles.shopBtnText}>Start Shopping</Text>
              <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },

  tabBarContainer: {
    backgroundColor: COLORS.white,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
    ...SHADOWS.sm,
  },
  tabBarScroll: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.xl,
    backgroundColor: COLORS.gray[100],
    gap: 6,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  tabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    ...SHADOWS.sm,
  },
  tabText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  tabTextActive: {
    color: COLORS.white,
  },
  tabBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.gray[300],
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  tabBadgeActive: {
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.white,
  },
  tabBadgeTextActive: {
    color: COLORS.white,
  },

  summaryContainer: {
    paddingVertical: SPACING.md,
  },
  summaryScroll: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    width: 130,
    alignItems: "center",
    ...SHADOWS.sm,
  },
  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  summaryValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  summaryLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  orderIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  orderNumber: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  orderDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
  },

  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.sm,
  },
  progressStep: {
    alignItems: "center",
  },
  progressDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  progressDotActive: {
    backgroundColor: COLORS.primary,
  },
  progressDotInactive: {
    backgroundColor: COLORS.gray[200],
    borderWidth: 2,
    borderColor: COLORS.gray[300],
  },
  progressLine: {
    height: 3,
    flex: 1,
    marginBottom: 18,
    marginHorizontal: 4,
    borderRadius: 2,
  },
  progressLineActive: {
    backgroundColor: COLORS.primary,
  },
  progressLineInactive: {
    backgroundColor: COLORS.gray[200],
  },
  progressLabel: {
    fontSize: 9,
    color: COLORS.gray[400],
    fontWeight: "500",
  },
  progressLabelActive: {
    color: COLORS.primary,
    fontWeight: "600",
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginVertical: SPACING.md,
  },

  orderFarmer: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  orderFarmerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  orderFarmerName: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: "500",
    color: COLORS.gray[700],
  },

  orderItems: {
    marginTop: SPACING.sm,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
  },
  orderItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
  },
  orderItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  orderItemImage: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.gray[100],
  },
  orderItemInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  orderItemName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  orderItemQty: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  orderItemPrice: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[800],
  },

  orderFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  totalLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
  },
  orderTotal: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: 2,
  },
  footerActions: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  reviewBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accent + "10",
  },
  reviewBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.accent,
  },
  reorderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  reorderText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },
  trackBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    ...SHADOWS.sm,
  },
  trackText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },
  cancelBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + "10",
  },
  cancelBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.error,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: SPACING.xxl * 2,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    marginTop: SPACING.xs,
    marginBottom: SPACING.xl,
  },
  shopBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.sm,
  },
  shopBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
});
