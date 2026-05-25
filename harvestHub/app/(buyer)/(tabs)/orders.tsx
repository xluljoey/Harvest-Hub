/* eslint-disable @typescript-eslint/no-unused-vars */

import { getOrders, OrderListItem } from "@/api/orders";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface FarmerOrderStatus {
  farmerId: string;
  farmerName: string;
  farmName: string;
  status: string;
  itemCount: number;
  subtotal: number;
}

interface Segment {
  id: string;
  farmerProfileId: string;
  status: string;
  deliveryStatus: string | null;
  totalAmount: number;
  farmerProfile?: {
    id: string;
    farmName: string;
    location: string;
    user: {
      fullName: string;
    };
  };
}

const STATUS_TABS = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Shipped", value: "SHIPPED" },
  { label: "Delivered", value: "DELIVERED" },
  { label: "Cancelled", value: "CANCELLED" },
];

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
    color: "#06B6D4",
    bg: "#ECFEFF",
    icon: "cube-outline",
  },
  SHIPPED: {
    label: "Shipped",
    color: "#8B5CF6",
    bg: "#F5F3FF",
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

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function groupItemsByFarmer(
  items: OrderListItem["items"],
  segments: OrderListItem["segments"],
) {
  const groups: Map<
    string,
    {
      farmerId: string;
      farmerName: string;
      farmName: string;
      items: typeof items;
      subtotal: number;
    }
  > = new Map();

  items.forEach((item) => {
    const farmerId = item.product.farmerProfileId;
    if (!farmerId) return;

    const segment = segments.find((s) => s.farmerProfileId === farmerId);

    const key = farmerId;
    if (!groups.has(key)) {
      groups.set(key, {
        farmerId: farmerId,
        farmerName: segment?.farmerProfile?.user?.fullName || "Farmer",
        farmName: segment?.farmerProfile?.farmName || "Farm",
        items: [],
        subtotal: 0,
      });
    }

    const group = groups.get(key)!;
    group.items.push(item);
    group.subtotal += item.priceAtPurchase * item.quantity;
  });

  return Array.from(groups.values());
}

function FarmerStatusBadge({
  farmerName,
  farmName,
  status,
  itemCount,
}: {
  farmerName: string;
  farmName: string;
  status: string;
  itemCount: number;
}) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING;

  return (
    <View style={styles.farmerStatusContainer}>
      <View style={styles.farmerStatusLeft}>
        <View style={styles.farmerAvatar}>
          <Text style={styles.farmerAvatarText}>
            {farmerName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.farmerInfo}>
          <Text style={styles.farmerName} numberOfLines={1}>
            {farmName}
          </Text>
          <Text style={styles.farmerItemCount}>
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </Text>
        </View>
      </View>
      <View style={[styles.farmerStatusBadge, { backgroundColor: config.bg }]}>
        <Ionicons name={config.icon} size={12} color={config.color} />
        <Text style={[styles.farmerStatusText, { color: config.color }]}>
          {config.label}
        </Text>
      </View>
    </View>
  );
}

function OrderProgress({
  farmerStatuses,
}: {
  farmerStatuses: FarmerOrderStatus[];
}) {
  const total = farmerStatuses.length;
  const delivered = farmerStatuses.filter(
    (f) => f.status === "DELIVERED",
  ).length;
  const shipped = farmerStatuses.filter((f) => f.status === "SHIPPED").length;
  const confirmed = farmerStatuses.filter(
    (f) => f.status === "CONFIRMED" || f.status === "READY",
  ).length;
  const cancelled = farmerStatuses.filter(
    (f) => f.status === "CANCELLED",
  ).length;

  const progress =
    ((delivered + shipped * 0.75 + confirmed * 0.5) / total) * 100;

  return (
    <View style={styles.progressContainer}>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>
      <Text style={styles.progressText}>
        {delivered}/{total} delivered
        {cancelled > 0 && ` • ${cancelled} cancelled`}
      </Text>
    </View>
  );
}

export default function OrdersScreen() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchOrders = useCallback(
    async (pageNum: number = 1, status: string = activeTab) => {
      try {
        const params: { page: number; limit: number; status?: string } = {
          page: pageNum,
          limit: 10,
        };
        if (status) params.status = status;

        const response = await getOrders(params);

        if (response.success) {
          const newOrders = response.data || [];
          const pagination = response.pagination;

          if (pageNum === 1) {
            setOrders(newOrders);
          } else {
            setOrders((prev) => [...prev, ...newOrders]);
          }

          setHasMore(pagination?.hasNext ?? newOrders.length === 10);
          setPage(pageNum);
        } else {
          if (pageNum === 1) {
            setOrders([]);
          }
          setHasMore(false);
        }
      } catch (error) {
        console.error("Failed to fetch orders:", error);
        if (pageNum === 1) {
          setOrders([]);
        }
        setHasMore(false);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [activeTab],
  );

  useEffect(() => {
    setLoading(true);
    setOrders([]);
    fetchOrders(1, activeTab);
  }, [activeTab, fetchOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders(1);
  };

  const loadMore = () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    fetchOrders(page + 1);
  };

  const renderOrderCard = ({ item }: { item: OrderListItem }) => {
    const overallConfig =
      STATUS_CONFIG[item.overallStatus] ?? STATUS_CONFIG.PENDING;
    const itemCount = item.items.reduce((sum, i) => sum + i.quantity, 0);
    const firstImages = item.items
      .slice(0, 3)
      .map((i) => i.product.images[0])
      .filter(Boolean);

    const segments: Segment[] = item.segments || [];
    const isMultiFarmer = segments.length > 1;

    const farmerStatuses: FarmerOrderStatus[] = segments.map((segment) => {
      const farmerItems = item.items.filter(
        (i) => i.product.farmerProfileId === segment.farmerProfileId,
      );
      const segmentItemCount = farmerItems.reduce(
        (sum, i) => sum + i.quantity,
        0,
      );

      return {
        farmerId: segment.farmerProfileId,
        farmerName: segment.farmerProfile?.user?.fullName || `Farmer`,
        farmName:
          segment.farmerProfile?.farmName ||
          `Farm #${segment.farmerProfileId.slice(-4).toUpperCase()}`,
        status: segment.status.toUpperCase(),
        itemCount: segmentItemCount,
        subtotal: segment.totalAmount,
      };
    });
    const calculateProgress = () => {
      if (!segments.length) return { delivered: 0, total: 0, percentage: 0 };

      const total = segments.length;
      const delivered = segments.filter(
        (s: Segment) => s.status.toLowerCase() === "delivered",
      ).length;
      const shipped = segments.filter(
        (s: Segment) => s.status.toLowerCase() === "shipped",
      ).length;
      const confirmed = segments.filter((s: Segment) =>
        ["confirmed", "ready"].includes(s.status.toLowerCase()),
      ).length;

      const percentage =
        ((delivered + shipped * 0.75 + confirmed * 0.5) / total) * 100;
      return { delivered, total, percentage };
    };

    const progress = calculateProgress();
    return (
      <TouchableOpacity
        style={styles.orderCard}
        onPress={() => router.push(`/(buyer)/order/${item.id}`)}
        activeOpacity={0.7}
      >
        <View style={styles.orderCardHeader}>
          <View>
            <Text style={styles.orderId}>
              Order #{item.id.slice(-8).toUpperCase()}
            </Text>
            <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
          </View>
          {!isMultiFarmer && (
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: overallConfig.bg },
              ]}
            >
              <Ionicons
                name={overallConfig.icon}
                size={14}
                color={overallConfig.color}
              />
              <Text
                style={[styles.statusBadgeText, { color: overallConfig.color }]}
              >
                {overallConfig.label}
              </Text>
            </View>
          )}
        </View>

        {isMultiFarmer && (
          <View style={styles.multiFarmerContainer}>
            <View style={styles.multiFarmerBadge}>
              <Ionicons
                name="people-outline"
                size={14}
                color={COLORS.primary}
              />
              <Text style={styles.multiFarmerText}>
                {segments.length} farmers
              </Text>
            </View>

            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progress.percentage}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {progress.delivered}/{progress.total} delivered
              </Text>
            </View>
          </View>
        )}

        <View style={styles.itemsPreview}>
          <View style={styles.imageStack}>
            {firstImages.map((img, index) => (
              <Image
                key={index}
                source={{ uri: img }}
                style={[
                  styles.stackImage,
                  { marginLeft: index > 0 ? -12 : 0, zIndex: 3 - index },
                ]}
              />
            ))}
            {item.items.length > 3 && (
              <View style={[styles.stackImage, styles.moreImages]}>
                <Text style={styles.moreImagesText}>
                  +{item.items.length - 3}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.itemsInfo}>
            <Text style={styles.itemsCount}>
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </Text>
            <Text style={styles.itemNames} numberOfLines={1}>
              {item.items.map((i) => i.product.name).join(", ")}
            </Text>
          </View>
        </View>

        {isMultiFarmer && (
          <View style={styles.farmerStatusesContainer}>
            <OrderProgress farmerStatuses={farmerStatuses} />
            {farmerStatuses.slice(0, 3).map((farmer) => (
              <FarmerStatusBadge
                key={farmer.farmerId}
                farmerName={farmer.farmerName}
                farmName={farmer.farmName}
                status={farmer.status}
                itemCount={farmer.itemCount}
              />
            ))}
            {farmerStatuses.length > 3 && (
              <Text style={styles.moreFarmersText}>
                +{farmerStatuses.length - 3} more farmers
              </Text>
            )}
          </View>
        )}

        <View style={styles.orderCardFooter}>
          <View style={styles.fulfillmentTag}>
            <Ionicons
              name={
                item.fulfillmentType === "DELIVERY"
                  ? "bicycle-outline"
                  : "storefront-outline"
              }
              size={14}
              color={COLORS.gray[500]}
            />
            <Text style={styles.fulfillmentText}>
              {item.fulfillmentType === "DELIVERY" ? "Delivery" : "Pickup"}
            </Text>
          </View>
          <Text style={styles.orderTotal}>
            GH₵ {item.totalAmount.toFixed(2)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Ionicons name="receipt-outline" size={64} color={COLORS.gray[300]} />
      </View>
      <Text style={styles.emptyTitle}>No orders yet</Text>
      <Text style={styles.emptySubtitle}>
        {activeTab
          ? `You don't have any ${activeTab.toLowerCase()} orders`
          : "Start shopping to see your orders here"}
      </Text>
      {!activeTab && (
        <TouchableOpacity
          style={styles.shopBtn}
          onPress={() => router.push("/(buyer)/products")}
          activeOpacity={0.8}
        >
          <Ionicons name="leaf-outline" size={18} color={COLORS.white} />
          <Text style={styles.shopBtnText}>Browse Products</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Orders</Text>
      </View>

      <View style={styles.tabsWrapper}>
        <FlatList
          data={STATUS_TABS}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
          keyExtractor={(item) => item.value}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.tab, activeTab === item.value && styles.tabActive]}
              onPress={() => setActiveTab(item.value)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === item.value && styles.tabTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrderCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray[50],
  },

  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  headerTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },

  tabsWrapper: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  tabsContent: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  tab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.gray[100],
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[500],
  },
  tabTextActive: {
    color: COLORS.white,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
  },
  loadingMore: {
    paddingVertical: SPACING.lg,
    alignItems: "center",
  },

  listContent: {
    padding: SPACING.md,
    flexGrow: 1,
  },

  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  orderCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: SPACING.sm,
  },
  orderId: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    letterSpacing: 0.5,
  },
  orderDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  statusBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
  },

  multiFarmerBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary + "15",
    marginBottom: SPACING.sm,
  },
  multiFarmerText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.primary,
  },

  itemsPreview: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  imageStack: {
    flexDirection: "row",
    alignItems: "center",
  },
  stackImage: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.white,
    backgroundColor: COLORS.gray[100],
  },
  moreImages: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.gray[200],
    marginLeft: -12,
  },
  moreImagesText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.gray[600],
  },
  itemsInfo: {
    flex: 1,
  },
  itemsCount: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  itemNames: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },

  farmerStatusesContainer: {
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
    gap: SPACING.xs,
  },
  farmerStatusContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  farmerStatusLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: SPACING.sm,
  },
  farmerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  farmerAvatarText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  farmerInfo: {
    flex: 1,
  },
  farmerName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  farmerItemCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },
  farmerStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
  },
  farmerStatusText: {
    fontSize: 10,
    fontWeight: "600",
  },
  moreFarmersText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    textAlign: "center",
    paddingTop: SPACING.xs,
  },

  progressContainer: {
    marginBottom: SPACING.sm,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.gray[200],
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 4,
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  progressText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    textAlign: "right",
  },

  orderCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  fulfillmentTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  fulfillmentText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "500",
  },
  orderTotal: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.primary,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
    paddingTop: 60,
  },
  emptyIcon: {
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
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  shopBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
    ...SHADOWS.md,
  },
  shopBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
  progressSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[200],
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginBottom: SPACING.sm,
  },

  progressLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: SPACING.xs,
    textAlign: "center",
  },
  multiFarmerContainer: {
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
});
