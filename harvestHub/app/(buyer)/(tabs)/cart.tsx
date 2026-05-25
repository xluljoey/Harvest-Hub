/* eslint-disable react-hooks/exhaustive-deps */
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useCartStore } from "@/store/cartStore";
import { CartItem } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

function formatUnit(unit: string): string {
  const map: Record<string, string> = {
    KG: "kg",
    G: "g",
    BUNCH: "bunch",
    BUNDLE: "bundle",
    PIECE: "piece",
    DOZEN: "dozen",
    CRATE: "crate",
    BAG: "bag",
    BASKET: "basket",
    LITRE: "litre",
    BOTTLE: "bottle",
    TUBER: "tuber",
    BOWL: "bowl",
    OLONKA: "olonka",
  };
  return map[unit] ?? unit.toLowerCase();
}

export default function CartScreen() {
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.syncRemoveItem);
  const updateQuantity = useCartStore((state) => state.syncUpdateQuantity);
  const clearCart = useCartStore((state) => state.syncClearCart);
  const fetchCart = useCartStore((state) => state.fetchCart);
  const getTotalPrice = useCartStore((state) => state.getTotalPrice);
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const isSyncing = useCartStore((state) => state.isSyncing);

  const totalPrice = getTotalPrice();
  const totalItems = getTotalItems();
  const grandTotal = totalPrice;

  const emptyBounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchCart();
  }, []);

  useEffect(() => {
    if (items.length === 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(emptyBounce, {
            toValue: -10,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(emptyBounce, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
  }, [items.length, emptyBounce]);

  const itemsByFarmer = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const farmerId = item.product.farmerId;
        if (!acc[farmerId]) {
          acc[farmerId] = [];
        }
        acc[farmerId].push(item);
        return acc;
      },
      {} as Record<string, CartItem[]>,
    );
  }, [items]);

  const getFarmerName = (item: CartItem): string => {
    return (
      item.product.farmer?.farmName || item.product.farmer?.fullName || "Farm"
    );
  };

  const handleRemoveItem = (productId: string, productName: string) => {
    Alert.alert("Remove Item", `Remove "${productName}" from your cart?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            await removeItem(productId);
            Toast.show({
              type: "success",
              text1: "Item Removed",
              text2: `${productName} removed from cart`,
              visibilityTime: 2000,
            });
          } catch {
            Toast.show({
              type: "error",
              text1: "Error",
              text2: "Failed to remove item. Please try again.",
              visibilityTime: 2500,
            });
          }
        },
      },
    ]);
  };

  const handleClearCart = () => {
    Alert.alert("Clear Cart", "Remove all items from your cart?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All",
        style: "destructive",
        onPress: async () => {
          try {
            await clearCart();
            Toast.show({
              type: "success",
              text1: "Cart Cleared",
              text2: "All items have been removed",
              visibilityTime: 2000,
            });
          } catch {
            Toast.show({
              type: "error",
              text1: "Error",
              text2: "Failed to clear cart",
              visibilityTime: 2500,
            });
          }
        },
      },
    ]);
  };

  const incrementQuantity = async (
    productId: string,
    currentQty: number,
    maxStock: number,
  ) => {
    if (currentQty < maxStock) {
      try {
        await updateQuantity(productId, currentQty + 1);
      } catch {
        Toast.show({
          type: "error",
          text1: "Error",
          text2: "Failed to update quantity",
          visibilityTime: 2000,
        });
      }
    } else {
      Toast.show({
        type: "info",
        text1: "Maximum Stock",
        text2: "You've reached the maximum available quantity",
        visibilityTime: 2000,
      });
    }
  };

  const decrementQuantity = async (
    productId: string,
    currentQty: number,
    productName: string,
  ) => {
    try {
      if (currentQty <= 1) {
        await removeItem(productId);
        Toast.show({
          type: "success",
          text1: "Removed",
          text2: `${productName} removed from cart`,
          visibilityTime: 2000,
        });
      } else {
        await updateQuantity(productId, currentQty - 1);
      }
    } catch {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to update quantity",
        visibilityTime: 2000,
      });
    }
  };

  const renderCartItem = (item: CartItem, isLast: boolean) => {
    const stock = item.product.quantity || 99;
    const unitLabel = formatUnit(item.product.unit);

    return (
      <View
        key={item.product.id}
        style={[styles.cartItem, isLast && styles.cartItemLast]}
      >
        <TouchableOpacity
          onPress={() => router.push(`/(buyer)/product/${item.product.id}`)}
          activeOpacity={0.8}
        >
          <View style={styles.imageWrapper}>
            <Image
              source={{
                uri:
                  item.product.images[0] ?? "https://via.placeholder.com/200",
              }}
              style={styles.itemImage}
            />
            {item.product.quantity <= 5 && item.product.quantity > 0 && (
              <View style={styles.lowStockBadge}>
                <Text style={styles.lowStockText}>
                  {item.product.quantity} left
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <View style={styles.itemInfo}>
          <View style={styles.itemTopRow}>
            <TouchableOpacity
              style={styles.itemNameWrapper}
              onPress={() => router.push(`/(buyer)/product/${item.product.id}`)}
            >
              <Text style={styles.itemName} numberOfLines={2}>
                {item.product.name}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                handleRemoveItem(item.product.id, item.product.name)
              }
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.removeBtn}
            >
              <Ionicons
                name="trash-outline"
                size={18}
                color={COLORS.gray[400]}
              />
            </TouchableOpacity>
          </View>

          {item.product.category && (
            <View style={styles.categoryTag}>
              <Text style={styles.itemCategory}>{item.product.category}</Text>
            </View>
          )}

          <Text style={styles.itemPricePerUnit}>
            GH₵ {item.product.price.toFixed(2)}
            <Text style={styles.itemUnit}> / {unitLabel}</Text>
          </Text>

          <View style={styles.itemBottomRow}>
            <View style={styles.quantityControls}>
              <TouchableOpacity
                style={[
                  styles.qtyBtn,
                  item.quantity <= 1 && styles.qtyBtnDelete,
                ]}
                onPress={() =>
                  decrementQuantity(
                    item.product.id,
                    item.quantity,
                    item.product.name,
                  )
                }
              >
                <Ionicons
                  name={item.quantity <= 1 ? "trash-outline" : "remove"}
                  size={16}
                  color={item.quantity <= 1 ? COLORS.error : COLORS.primary}
                />
              </TouchableOpacity>

              <View style={styles.qtyDisplay}>
                <Text style={styles.qtyText}>{item.quantity}</Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.qtyBtn,
                  item.quantity >= stock && styles.qtyBtnDisabled,
                ]}
                onPress={() =>
                  incrementQuantity(item.product.id, item.quantity, stock)
                }
                disabled={item.quantity >= stock}
              >
                <Ionicons
                  name="add"
                  size={16}
                  color={
                    item.quantity >= stock ? COLORS.gray[300] : COLORS.primary
                  }
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.itemTotal}>
              GH₵ {(item.product.price * item.quantity).toFixed(2)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Cart</Text>
        </View>

        <View style={styles.emptyContainer}>
          <Animated.View
            style={[
              styles.emptyIconWrapper,
              { transform: [{ translateY: emptyBounce }] },
            ]}
          >
            <View style={styles.emptyIconCircle}>
              <Ionicons name="cart-outline" size={64} color={COLORS.primary} />
            </View>
          </Animated.View>

          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtitle}>
            Discover fresh produce from local farmers{"\n"}and fill your cart
            with goodness
          </Text>

          <TouchableOpacity
            style={styles.shopNowBtn}
            onPress={() => router.push("/(buyer)/products")}
            activeOpacity={0.8}
          >
            <Ionicons name="leaf-outline" size={20} color={COLORS.white} />
            <Text style={styles.shopNowText}>Browse Products</Text>
            <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.exploreLink}
            onPress={() => router.push("/(buyer)/(tabs)")}
          >
            <Text style={styles.exploreLinkText}>
              or explore the marketplace
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>My Cart</Text>
          <View style={styles.itemCountBadge}>
            <Text style={styles.itemCountText}>{totalItems}</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.clearBtn}
          onPress={handleClearCart}
          activeOpacity={0.7}
        >
          <Ionicons name="trash-outline" size={16} color={COLORS.error} />
          <Text style={styles.clearText}>Clear all</Text>
        </TouchableOpacity>
      </View>

      {isSyncing && (
        <View style={styles.syncBar}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.syncText}>Syncing cart...</Text>
        </View>
      )}

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {Object.entries(itemsByFarmer).map(([farmerId, farmerItems]) => (
          <View key={farmerId} style={styles.farmerGroup}>
            <TouchableOpacity
              style={styles.farmerHeader}
              onPress={() => router.push(`/(buyer)/farmer/${farmerId}`)}
              activeOpacity={0.7}
            >
              <View style={styles.farmerHeaderLeft}>
                <View style={styles.farmerIconWrapper}>
                  <Ionicons
                    name="storefront"
                    size={16}
                    color={COLORS.primary}
                  />
                </View>
                <View>
                  <View style={styles.farmerNameRow}>
                    <Text style={styles.farmerName}>
                      {getFarmerName(farmerItems[0])}
                    </Text>
                    {farmerItems[0].product.farmer?.verificationStatus ===
                      "verified" && (
                      <Ionicons
                        name="checkmark-circle"
                        size={14}
                        color={COLORS.success}
                      />
                    )}
                  </View>
                  <Text style={styles.farmerItemCount}>
                    {farmerItems.length}{" "}
                    {farmerItems.length === 1 ? "item" : "items"}
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={COLORS.gray[400]}
              />
            </TouchableOpacity>

            <View style={styles.farmerItems}>
              {farmerItems.map((item, index) =>
                renderCartItem(item, index === farmerItems.length - 1),
              )}
            </View>

            <View style={styles.farmerSubtotal}>
              <Text style={styles.subtotalLabel}>Subtotal</Text>
              <Text style={styles.subtotalValue}>
                GH₵{" "}
                {farmerItems
                  .reduce(
                    (sum, item) => sum + item.product.price * item.quantity,
                    0,
                  )
                  .toFixed(2)}
              </Text>
            </View>
          </View>
        ))}
        <TouchableOpacity
          style={styles.continueShoppingBtn}
          onPress={() => router.push("/(buyer)/products")}
          activeOpacity={0.7}
        >
          <Ionicons
            name="add-circle-outline"
            size={20}
            color={COLORS.primary}
          />
          <Text style={styles.continueShoppingText}>Continue Shopping</Text>
        </TouchableOpacity>

        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Ionicons
              name="receipt-outline"
              size={20}
              color={COLORS.gray[700]}
            />
            <Text style={styles.summaryTitle}>Order Summary</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              Subtotal ({totalItems} {totalItems === 1 ? "item" : "items"})
            </Text>
            <Text style={styles.summaryValue}>GH₵ {totalPrice.toFixed(2)}</Text>
          </View>

          <View style={styles.totalDivider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Estimated Total</Text>
            <Text style={styles.totalValue}>GH₵ {grandTotal.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.infoNote}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color={COLORS.gray[400]}
          />
          <Text style={styles.infoNoteText}>
            Delivery fees will be calculated based by the in-app rider or
            external dispatch.
          </Text>
        </View>

        <View style={{ height: 130 }} />
      </ScrollView>
      <View style={styles.checkoutBar}>
        <View style={styles.checkoutBarInner}>
          <View style={styles.checkoutInfo}>
            <Text style={styles.checkoutLabel}>Estimated Total</Text>
            <Text style={styles.checkoutTotal}>
              GH₵ {grandTotal.toFixed(2)}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={() => router.push("/(buyer)/checkout")}
            activeOpacity={0.8}
          >
            <Ionicons name="lock-closed" size={16} color={COLORS.white} />
            <Text style={styles.checkoutBtnText}>Checkout</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray[50],
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  itemCountBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  itemCountText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.white,
  },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    backgroundColor: COLORS.error + "08",
    borderRadius: BORDER_RADIUS.md,
  },
  clearText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
    fontWeight: "600",
  },

  syncBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingVertical: 6,
    backgroundColor: COLORS.primary + "10",
  },
  syncText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "500",
  },

  content: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
  },

  farmerGroup: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.md,
    overflow: "hidden",
    ...SHADOWS.sm,
  },
  farmerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary + "06",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  farmerHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  farmerIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  farmerNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  farmerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  farmerItemCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 1,
  },
  farmerItems: {
    paddingHorizontal: SPACING.md,
  },
  farmerSubtotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.gray[50],
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  subtotalLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    fontWeight: "500",
  },
  subtotalValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },

  cartItem: {
    flexDirection: "row",
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  cartItemLast: {
    borderBottomWidth: 0,
  },
  imageWrapper: {
    position: "relative",
  },
  itemImage: {
    width: 85,
    height: 85,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[100],
  },
  lowStockBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    right: 4,
    backgroundColor: COLORS.accent + "E6",
    borderRadius: BORDER_RADIUS.sm,
    paddingVertical: 2,
    alignItems: "center",
  },
  lowStockText: {
    fontSize: 9,
    fontWeight: "700",
    color: COLORS.white,
  },
  itemInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  itemTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  itemNameWrapper: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  itemName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    lineHeight: 20,
  },
  removeBtn: {
    padding: 4,
  },
  categoryTag: {
    alignSelf: "flex-start",
    backgroundColor: COLORS.primary + "10",
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 4,
  },
  itemCategory: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  itemPricePerUnit: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 4,
  },
  itemUnit: {
    color: COLORS.gray[400],
    fontSize: FONTS.sizes.xs,
  },
  itemBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.sm,
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    padding: 3,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  qtyBtnDelete: {
    backgroundColor: COLORS.error + "10",
  },
  qtyBtnDisabled: {
    backgroundColor: COLORS.gray[50],
    elevation: 0,
    shadowOpacity: 0,
  },
  qtyDisplay: {
    paddingHorizontal: SPACING.md,
    minWidth: 36,
    alignItems: "center",
  },
  qtyText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  itemTotal: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.primary,
  },

  continueShoppingBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.primary + "30",
    borderStyle: "dashed",
  },
  continueShoppingText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },

  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  summaryTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginVertical: SPACING.md,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  summaryLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  summaryValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  summaryNote: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontStyle: "italic",
  },
  totalDivider: {
    height: 1,
    backgroundColor: COLORS.gray[200],
    marginVertical: SPACING.md,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  totalValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.primary,
  },

  infoNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    marginBottom: SPACING.md,
  },
  infoNoteText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    lineHeight: 16,
  },

  checkoutBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },
  checkoutBarInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
  },
  checkoutInfo: {
    flex: 1,
  },
  checkoutLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontWeight: "500",
  },
  checkoutTotal: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
    ...SHADOWS.md,
  },
  checkoutBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
  },
  emptyIconWrapper: {
    marginBottom: SPACING.xl,
  },
  emptyIconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.primary + "20",
    borderStyle: "dashed",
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
  shopNowBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
    ...SHADOWS.md,
  },
  shopNowText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
  exploreLink: {
    marginTop: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  exploreLinkText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    textDecorationLine: "underline",
  },
});
