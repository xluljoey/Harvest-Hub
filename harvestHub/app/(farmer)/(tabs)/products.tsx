import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ListRenderItem,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/common/Button";
import VerificationGate from "@/components/farmer/VerificationGate";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { ProductResponse } from "@/services/product.service";
import { useProductStore } from "@/store/useProductStore";

function formatMoney(amount: number) {
  return `GH₵ ${amount.toFixed(2)}`;
}

function formatDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getApprovalInfo(status: string) {
  switch (status) {
    case "APPROVED":
      return {
        label: "Approved",
        color: COLORS.success,
        bg: COLORS.success + "15",
        icon: "checkmark-circle" as const,
      };
    case "REJECTED":
      return {
        label: "Rejected",
        color: COLORS.error,
        bg: COLORS.error + "15",
        icon: "close-circle" as const,
      };
    case "PENDING":
    default:
      return {
        label: "Pending Review",
        color: COLORS.secondary,
        bg: COLORS.secondary + "15",
        icon: "time" as const,
      };
  }
}

export default function FarmerProductsScreen() {
  const {
    myProducts,
    isLoading,
    error,
    totalProducts,
    isTogglingAvailability,
    fetchMyProducts,
    toggleAvailability,
    clearError,
  } = useProductStore();

  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchMyProducts();
    }, [fetchMyProducts]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchMyProducts(1);
    setRefreshing(false);
  };

  const handleToggleAvailability = (productId: string) => {
    toggleAvailability(productId);
  };

  const renderItem: ListRenderItem<ProductResponse> = ({ item }) => {
    const outOfStock = item.quantity <= 0;
    const approvalInfo = getApprovalInfo(item.approvalStatus);
    const isToggling = isTogglingAvailability === item.id;

    return (
      <VerificationGate>
        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: "/(farmer)/edit-product/[id]",
              params: { id: item.id },
            })
          }
        >
          <Image
            source={{
              uri:
                item.images?.[0] ||
                "https://via.placeholder.com/400x200?text=No+Image",
            }}
            style={styles.image}
            resizeMode="cover"
          />

          <View
            style={[styles.approvalBadge, { backgroundColor: approvalInfo.bg }]}
          >
            <Ionicons
              name={approvalInfo.icon}
              size={14}
              color={approvalInfo.color}
            />
            <Text
              style={[styles.approvalBadgeText, { color: approvalInfo.color }]}
            >
              {approvalInfo.label}
            </Text>
          </View>

          <View style={styles.content}>
            <View style={styles.topRow}>
              <View style={styles.nameBlock}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {item.unit}
                </Text>
              </View>

              <View
                style={[
                  styles.statusPill,
                  item.isAvailable ? styles.pillActive : styles.pillInactive,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    item.isAvailable ? styles.textActive : styles.textInactive,
                  ]}
                >
                  {item.isAvailable ? "Active" : "Hidden"}
                </Text>
              </View>
            </View>

            {item.approvalStatus === "REJECTED" && item.rejectionReason ? (
              <View style={styles.rejectionBox}>
                <Ionicons
                  name="information-circle"
                  size={16}
                  color={COLORS.error}
                />
                <Text style={styles.rejectionText} numberOfLines={2}>
                  {item.rejectionReason}
                </Text>
              </View>
            ) : null}

            <View style={styles.midRow}>
              <Text style={styles.price}>
                {formatMoney(item.price)}
                <Text style={styles.unit}>/{item.unit.toLowerCase()}</Text>
              </Text>

              <View
                style={[
                  styles.stockPill,
                  outOfStock ? styles.stockDanger : styles.stockOk,
                ]}
              >
                <Ionicons
                  name={outOfStock ? "alert-circle-outline" : "cube-outline"}
                  size={14}
                  color={outOfStock ? COLORS.error : COLORS.success}
                />
                <Text
                  style={[
                    styles.stockText,
                    { color: outOfStock ? COLORS.error : COLORS.success },
                  ]}
                >
                  {outOfStock ? "Out of stock" : `${item.quantity} in stock`}
                </Text>
              </View>
            </View>

            <View style={styles.bottomRow}>
              <View style={styles.smallInfo}>
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={COLORS.gray[400]}
                />
                <Text style={styles.smallInfoText}>
                  Added {formatDate(item.createdAt)}
                </Text>
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Available</Text>
                {isToggling ? (
                  <ActivityIndicator
                    size="small"
                    color={COLORS.primary}
                    style={{ marginLeft: SPACING.sm }}
                  />
                ) : (
                  <Switch
                    value={item.isAvailable}
                    onValueChange={() => handleToggleAvailability(item.id)}
                    trackColor={{
                      false: COLORS.gray[200],
                      true: COLORS.primary + "55",
                    }}
                    thumbColor={
                      item.isAvailable ? COLORS.primary : COLORS.gray[400]
                    }
                  />
                )}
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </VerificationGate>
    );
  };

  if (isLoading && myProducts.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>My Products</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/(farmer)/add-product")}
          >
            <Ionicons name="add" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your products...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && myProducts.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>My Products</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/(farmer)/add-product")}
          >
            <Ionicons name="add" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.emptyContainer}>
          <View
            style={[styles.emptyIcon, { backgroundColor: COLORS.error + "10" }]}
          >
            <Ionicons
              name="cloud-offline-outline"
              size={60}
              color={COLORS.error}
            />
          </View>
          <Text style={styles.emptyTitle}>Something went wrong</Text>
          <Text style={styles.emptySubtitle}>{error}</Text>
          <Button
            title="Try Again"
            onPress={() => {
              clearError();
              fetchMyProducts();
            }}
            icon={<Ionicons name="refresh" size={20} color={COLORS.white} />}
            style={{ marginTop: SPACING.lg }}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (myProducts.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>My Products</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push("/(farmer)/add-product")}
          >
            <Ionicons name="add" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Ionicons name="leaf-outline" size={60} color={COLORS.gray[300]} />
          </View>
          <Text style={styles.emptyTitle}>No products yet</Text>
          <Text style={styles.emptySubtitle}>
            Add your first product to start selling
          </Text>
          <Button
            title="Add Product"
            onPress={() => router.push("/(farmer)/add-product")}
            icon={<Ionicons name="add" size={20} color={COLORS.white} />}
            style={{ marginTop: SPACING.lg }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Products</Text>
          <Text style={styles.subtitle}>
            {totalProducts || myProducts.length} listed
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push("/(farmer)/add-product")}
        >
          <Ionicons name="add" size={24} color={COLORS.white} />
        </TouchableOpacity>
      </View>
      {error ? (
        <View style={styles.inlineError}>
          <Ionicons name="alert-circle" size={16} color={COLORS.error} />
          <Text style={styles.inlineErrorText}>{error}</Text>
          <TouchableOpacity onPress={clearError}>
            <Ionicons name="close" size={16} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        data={myProducts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={() => (
          <View style={styles.tipBox}>
            <Ionicons name="bulb-outline" size={18} color={COLORS.secondary} />
            <Text style={styles.tipText}>
              Tip: Products need admin approval before they appear to buyers.
              Add clear photos to speed up the process.
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  subtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },

  inlineError: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.error + "10",
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
  },
  inlineErrorText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
    fontWeight: "600",
  },

  tipBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.secondary + "10",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  tipText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
    lineHeight: 18,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
    ...SHADOWS.sm,
  },
  image: { width: "100%", height: 160 },

  approvalBadge: {
    position: "absolute",
    top: SPACING.sm,
    left: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  approvalBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
  },

  content: { padding: SPACING.md },

  topRow: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm },
  nameBlock: { flex: 1 },
  name: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  meta: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  statusPill: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  pillActive: { backgroundColor: COLORS.success + "15" },
  pillInactive: { backgroundColor: COLORS.gray[100] },
  statusText: { fontSize: FONTS.sizes.xs, fontWeight: "700" },
  textActive: { color: COLORS.success },
  textInactive: { color: COLORS.gray[500] },

  rejectionBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    backgroundColor: COLORS.error + "08",
    borderWidth: 1,
    borderColor: COLORS.error + "20",
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    marginTop: SPACING.sm,
  },
  rejectionText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.error,
    lineHeight: 16,
  },

  midRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  price: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "800",
    color: COLORS.primary,
  },
  unit: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "500",
    color: COLORS.gray[500],
  },

  stockPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  stockOk: { backgroundColor: COLORS.success + "10" },
  stockDanger: { backgroundColor: COLORS.error + "10" },
  stockText: { fontSize: FONTS.sizes.xs, fontWeight: "700" },

  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: SPACING.md,
  },
  smallInfo: { flexDirection: "row", alignItems: "center", gap: 6 },
  smallInfoText: { fontSize: FONTS.sizes.xs, color: COLORS.gray[500] },

  switchRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  switchLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "600",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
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
    fontWeight: "600",
    color: COLORS.gray[800],
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
  },
});
