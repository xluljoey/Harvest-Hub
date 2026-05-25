import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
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
  AppNotification,
  NotificationType,
  useNotificationsStore,
} from "@/store/notificationsStore";

type FilterTab = "all" | "unread" | NotificationType;

const FILTERS: {
  key: FilterTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: "all", label: "All", icon: "notifications-outline" },
  { key: "unread", label: "Unread", icon: "mail-unread-outline" },
  { key: "order", label: "Orders", icon: "bag-check-outline" },
  { key: "delivery", label: "Delivery", icon: "bicycle-outline" },
  { key: "message", label: "Messages", icon: "chatbubbles-outline" },
  { key: "system", label: "System", icon: "information-circle-outline" },
  { key: "product", label: "Product", icon: "leaf-outline" },
];

const TYPE_UI: Record<
  NotificationType,
  { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  order: {
    icon: "bag-check-outline",
    color: COLORS.success,
    bg: COLORS.success + "15",
  },
  delivery: {
    icon: "bicycle-outline",
    color: "#3B82F6",
    bg: "#3B82F6" + "15",
  },
  message: {
    icon: "chatbubbles-outline",
    color: COLORS.primary,
    bg: COLORS.primary + "15",
  },
  payout: {
    icon: "cash-outline",
    color: COLORS.success,
    bg: COLORS.success + "15",
  },
  system: {
    icon: "information-circle-outline",
    color: COLORS.info,
    bg: COLORS.info + "15",
  },
  product: {
    icon: "leaf-outline",
    color: "#F59E0B",
    bg: "#F59E0B" + "15",
  },
  verification: {
    icon: "checkmark-circle-outline",
    color: COLORS.success,
    bg: COLORS.success + "15",
  },
  rating: {
    icon: "star-outline",
    color: "#F59E0B",
    bg: "#F59E0B" + "15",
  },
  reminder: {
    icon: "alarm-outline",
    color: COLORS.info,
    bg: COLORS.info + "15",
  },
};

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;

  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export default function BuyerNotificationsScreen() {
  const {
    notifications,
    unreadCount,
    fetchNotifications,
    markAllAsRead,
    markAsRead,
    remove,
  } = useNotificationsStore();

  const [filter, setFilter] = useState<FilterTab>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        await fetchNotifications();
        setInitialLoading(false);
      };
      load();
    }, [fetchNotifications]),
  );

  const data = useMemo(() => {
    if (filter === "all") return notifications;
    if (filter === "unread") return notifications.filter((n) => !n.read);
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const filterCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: notifications.length,
      unread: notifications.filter((n) => !n.read).length,
    };
    FILTERS.forEach((f) => {
      if (f.key !== "all" && f.key !== "unread") {
        counts[f.key] = notifications.filter((n) => n.type === f.key).length;
      }
    });
    return counts;
  }, [notifications]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  };

  const onPressNotification = async (n: AppNotification) => {
    if (!n.read) {
      await markAsRead(n.id);
    }

    switch (n.type) {
      case "order":
      case "delivery": {
        const orderId = n.data?.orderId;
        if (orderId) {
          router.push({
            pathname: "/(buyer)/order/[orderId]",
            params: { orderId },
          });
          return;
        }
        break;
      }
      case "message": {
        router.push("/(buyer)/(tabs)/chat" as any);
        return;
      }
      default:
        break;
    }

    if (n.actionHref) {
      router.push(n.actionHref as any);
    }
  };

  const renderNotificationCard = ({ item }: { item: AppNotification }) => {
    const ui = TYPE_UI[item.type] || TYPE_UI.system;

    return (
      <TouchableOpacity
        style={[styles.card, !item.read && styles.cardUnread]}
        activeOpacity={0.7}
        onPress={() => onPressNotification(item)}
      >
        {!item.read && <View style={styles.unreadBar} />}

        <View style={[styles.iconWrap, { backgroundColor: ui.bg }]}>
          <Ionicons name={ui.icon} size={20} color={ui.color} />
        </View>

        <View style={styles.cardContent}>
          <View style={styles.cardTopRow}>
            <Text
              style={[styles.cardTitle, !item.read && styles.cardTitleUnread]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
          </View>

          <Text style={styles.cardBody} numberOfLines={3}>
            {item.body}
          </Text>

          {(item.type === "delivery" || item.type === "order") &&
            item.data?.riderName && (
              <View style={styles.riderChip}>
                <Ionicons name="bicycle" size={12} color="#3B82F6" />
                <Text style={styles.riderChipText}>
                  Rider: {item.data.riderName}
                </Text>
              </View>
            )}

          {item.data?.reason && (
            <View style={styles.reasonChip}>
              <Ionicons name="alert-circle" size={12} color={COLORS.error} />
              <Text style={styles.reasonChipText}>{item.data.reason}</Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          onPress={() => remove(item.id)}
          style={styles.trashBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="trash-outline" size={16} color={COLORS.gray[400]} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.stickyTop}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.headerBadge}>
                <Text style={styles.headerBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.headerBtn,
              unreadCount === 0 && styles.headerBtnDisabled,
            ]}
            onPress={() => markAllAsRead()}
            disabled={unreadCount === 0}
          >
            <Ionicons
              name="checkmark-done-outline"
              size={22}
              color={unreadCount > 0 ? COLORS.primary : COLORS.gray[300]}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.filterContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScrollContent}
          >
            {FILTERS.map((f) => {
              const count = filterCounts[f.key] ?? 0;
              const isActive = filter === f.key;

              if (count === 0 && f.key !== "all" && f.key !== "unread") {
                return null;
              }

              return (
                <TouchableOpacity
                  key={f.key}
                  style={[
                    styles.filterChip,
                    isActive && styles.filterChipActive,
                  ]}
                  onPress={() => setFilter(f.key)}
                >
                  <Ionicons
                    name={f.icon}
                    size={14}
                    color={isActive ? COLORS.white : COLORS.gray[600]}
                  />
                  <Text
                    style={[
                      styles.filterText,
                      isActive && styles.filterTextActive,
                    ]}
                  >
                    {f.label}
                  </Text>
                  {count > 0 && (
                    <View
                      style={[
                        styles.filterBadge,
                        isActive && styles.filterBadgeActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterBadgeText,
                          isActive && styles.filterBadgeTextActive,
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
        </View>
      </View>

      {initialLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading notifications…</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          renderItem={renderNotificationCard}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.sm }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIconWrap}>
                <Ionicons
                  name="notifications-off-outline"
                  size={56}
                  color={COLORS.gray[300]}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {filter === "unread" ? "All caught up!" : "No notifications"}
              </Text>
              <Text style={styles.emptySub}>
                {filter === "all"
                  ? "Order updates, delivery tracking, and messages will appear here."
                  : filter === "unread"
                    ? "You have no unread notifications."
                    : `No ${FILTERS.find((f) => f.key === filter)?.label.toLowerCase()} notifications yet.`}
              </Text>
              {filter !== "all" && (
                <TouchableOpacity
                  style={styles.viewAllBtn}
                  onPress={() => setFilter("all")}
                >
                  <Text style={styles.viewAllBtnText}>
                    View All Notifications
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  stickyTop: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
    ...SHADOWS.sm,
    zIndex: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[50],
    justifyContent: "center",
    alignItems: "center",
  },
  headerBtnDisabled: {
    opacity: 0.5,
  },
  headerCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  headerBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    minWidth: 24,
    alignItems: "center",
  },
  headerBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.white,
  },
  filterContainer: {
    paddingBottom: SPACING.sm,
  },
  filterScrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.xs,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.gray[50],
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.gray[600],
  },
  filterTextActive: {
    color: COLORS.white,
  },
  filterBadge: {
    backgroundColor: COLORS.gray[200],
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    minWidth: 18,
    alignItems: "center",
  },
  filterBadgeActive: {
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.gray[600],
  },
  filterBadgeTextActive: {
    color: COLORS.white,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    fontWeight: "600",
  },

  list: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
  },

  card: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
    ...SHADOWS.sm,
    overflow: "hidden",
  },
  cardUnread: {
    backgroundColor: COLORS.primary + "05",
  },
  unreadBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: COLORS.primary,
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderBottomLeftRadius: BORDER_RADIUS.lg,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: "center",
    alignItems: "center",
  },
  cardContent: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: 4,
  },
  cardTitle: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  cardTitleUnread: {
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  time: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.gray[400],
  },
  cardBody: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    lineHeight: 18,
  },
  riderChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: SPACING.xs,
    backgroundColor: "#3B82F6" + "10",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: "flex-start",
  },
  riderChipText: {
    fontSize: 11,
    color: "#3B82F6",
    fontWeight: "700",
  },
  reasonChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: SPACING.xs,
    backgroundColor: COLORS.error + "10",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: "flex-start",
  },
  reasonChipText: {
    fontSize: 11,
    color: COLORS.error,
    fontWeight: "600",
  },
  trashBtn: {
    padding: 4,
    alignSelf: "flex-start",
    marginTop: 2,
  },

  empty: {
    alignItems: "center",
    paddingTop: SPACING.xxl * 2,
    paddingHorizontal: SPACING.xl,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[700],
    marginBottom: SPACING.xs,
  },
  emptySub: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 20,
  },
  viewAllBtn: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary + "15",
    borderRadius: BORDER_RADIUS.full,
  },
  viewAllBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
