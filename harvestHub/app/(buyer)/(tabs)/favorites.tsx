import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useCartStore } from "@/store/cartStore";
import { FavoriteProduct, useFavoritesStore } from "@/store/favoriteStore";
import { GhanaRegion, Product, ProductCategory, ProductUnit } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const GRID_GAP = SPACING.sm;
const GRID_CARD_WIDTH = (SCREEN_WIDTH - SPACING.lg * 2 - GRID_GAP) / 2;

type SortOption = "recent" | "price_low" | "price_high" | "name";
type ViewMode = "grid" | "list";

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

function favoriteToCartProduct(item: FavoriteProduct): Product {
  const fp = item.farmerProfile;
  const u = fp?.user;
  return {
    id: item.id,
    farmerId: fp?.id ?? "",
    name: item.name,
    description: item.description ?? "",
    category: (item.category ?? "Other") as ProductCategory,
    price: item.price,
    unit: item.unit as ProductUnit,
    quantity: item.quantity,
    images: item.images,
    isAvailable: item.isAvailable,
    createdAt: new Date(),
    farmer: {
      id: u?.id ?? "",
      username: u?.fullName ?? "",
      phone: "",
      fullName: u?.fullName ?? "",
      role: "farmer" as const,
      avatar: u?.avatar ?? undefined,
      createdAt: new Date(),
      farmName: fp?.farmName ?? "",
      location: fp?.location ?? "",
      region: (fp?.region ?? "GREATER_ACCRA") as GhanaRegion,
      verificationStatus:
        fp?.verificationStatus === "VERIFIED" ? "verified" : "pending",
      rating: fp?.rating ?? 0,
      totalSales: 0,
    },
  };
}

export default function FavoritesScreen() {
  const { favorites, removeFavorite } = useFavoritesStore();
  const addToCart = useCartStore((state) => state.addItem);

  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [showSortMenu, setShowSortMenu] = useState(false);

  const sortedFavorites = [...favorites].sort((a, b) => {
    switch (sortBy) {
      case "price_low":
        return a.price - b.price;
      case "price_high":
        return b.price - a.price;
      case "name":
        return a.name.localeCompare(b.name);
      case "recent":
      default:
        return (b.addedAt ?? 0) - (a.addedAt ?? 0);
    }
  });

  const handleRemoveFavorite = (product: FavoriteProduct) => {
    Alert.alert(
      "Remove from Favorites",
      `Remove "${product.name}" from your favorites?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => removeFavorite(product.id),
        },
      ],
    );
  };

  const handleAddToCart = (product: FavoriteProduct) => {
    if (!product.isAvailable) {
      Alert.alert("Out of Stock", "This product is currently unavailable.");
      return;
    }
    addToCart(favoriteToCartProduct(product), 1);
    Alert.alert(
      "Added to Cart",
      `${product.name} has been added to your cart.`,
      [
        { text: "Continue Shopping", style: "cancel" },
        {
          text: "View Cart",
          onPress: () => router.push("/(buyer)/(tabs)/cart"),
        },
      ],
    );
  };

  const getSortLabel = (option: SortOption): string => {
    switch (option) {
      case "recent":
        return "Recently Added";
      case "price_low":
        return "Price: Low to High";
      case "price_high":
        return "Price: High to Low";
      case "name":
        return "Name A-Z";
      default:
        return "Sort";
    }
  };

  const isVerified = (product: FavoriteProduct) =>
    product.farmerProfile?.verificationStatus === "VERIFIED";

  const renderGridItem = ({ item }: { item: FavoriteProduct }) => (
    <View style={styles.gridCard}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => router.push(`/(buyer)/product/${item.id}`)}
      >
        <View style={styles.gridImageContainer}>
          <Image
            source={{
              uri: item.images?.[0] ?? "https://via.placeholder.com/400",
            }}
            style={styles.gridImage}
          />
          {!item.isAvailable && (
            <View style={styles.outOfStockOverlay}>
              <View style={styles.outOfStockBadge}>
                <Text style={styles.outOfStockText}>Out of Stock</Text>
              </View>
            </View>
          )}
          <TouchableOpacity
            style={styles.favoriteBtnGrid}
            onPress={() => handleRemoveFavorite(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="heart" size={18} color={COLORS.error} />
          </TouchableOpacity>
        </View>
        <View style={styles.gridInfo}>
          <Text style={styles.gridCategory} numberOfLines={1}>
            {item.category ?? "Uncategorized"}
          </Text>

          <Text style={styles.gridName} numberOfLines={2}>
            {item.name}
          </Text>

          <View style={styles.gridFarmerRow}>
            {item.farmerProfile?.user?.avatar ? (
              <Image
                source={{ uri: item.farmerProfile.user.avatar }}
                style={styles.gridFarmerAvatar}
              />
            ) : (
              <View
                style={[
                  styles.gridFarmerAvatar,
                  styles.gridFarmerAvatarFallback,
                ]}
              >
                <Text style={styles.gridFarmerInitial}>
                  {(item.farmerProfile?.user?.fullName ?? "F").charAt(0)}
                </Text>
              </View>
            )}
            <Text style={styles.gridFarmerName} numberOfLines={1}>
              {item.farmerProfile?.farmName ?? "Unknown"}
            </Text>
            {isVerified(item) && (
              <Ionicons
                name="checkmark-circle"
                size={12}
                color={COLORS.success}
              />
            )}
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.gridFooter}>
        <View style={styles.gridPriceContainer}>
          <Text style={styles.gridPrice} numberOfLines={1}>
            GH₵ {item.price.toFixed(2)}
          </Text>
          <Text style={styles.gridUnit}>/{formatUnit(item.unit)}</Text>
        </View>
        <TouchableOpacity
          style={[
            styles.gridCartBtn,
            !item.isAvailable && styles.gridCartBtnDisabled,
          ]}
          onPress={() => handleAddToCart(item)}
          disabled={!item.isAvailable}
          activeOpacity={0.7}
        >
          <Ionicons
            name="cart-outline"
            size={16}
            color={item.isAvailable ? COLORS.white : COLORS.gray[400]}
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderListItem = ({ item }: { item: FavoriteProduct }) => (
    <TouchableOpacity
      style={styles.listCard}
      onPress={() => router.push(`/(buyer)/product/${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.listImageContainer}>
        <Image
          source={{
            uri: item.images?.[0] ?? "https://via.placeholder.com/400",
          }}
          style={styles.listImage}
        />
        {!item.isAvailable && (
          <View style={styles.listOutOfStockBanner}>
            <Text style={styles.listOutOfStockText}>Out of Stock</Text>
          </View>
        )}
      </View>

      <View style={styles.listInfo}>
        <View style={styles.listTopRow}>
          <View style={styles.listCategoryBadge}>
            <Text style={styles.listCategoryText} numberOfLines={1}>
              {item.category ?? "Uncategorized"}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => handleRemoveFavorite(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="heart" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
        <Text style={styles.listName} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.listFarmerRow}>
          {item.farmerProfile?.user?.avatar ? (
            <Image
              source={{ uri: item.farmerProfile.user.avatar }}
              style={styles.listFarmerAvatar}
            />
          ) : (
            <View
              style={[styles.listFarmerAvatar, styles.listFarmerAvatarFallback]}
            >
              <Text style={styles.listFarmerInitial}>
                {(item.farmerProfile?.user?.fullName ?? "F").charAt(0)}
              </Text>
            </View>
          )}
          <Text style={styles.listFarmerName} numberOfLines={1}>
            {item.farmerProfile?.farmName ?? "Unknown"}
          </Text>
          {isVerified(item) && (
            <Ionicons
              name="checkmark-circle"
              size={13}
              color={COLORS.success}
            />
          )}
          {item.farmerProfile?.rating > 0 && (
            <View style={styles.listRatingBadge}>
              <Ionicons name="star" size={10} color={COLORS.accent} />
              <Text style={styles.listRatingText}>
                {item.farmerProfile.rating.toFixed(1)}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.listBottomRow}>
          <View>
            <Text style={styles.listPrice}>GH₵ {item.price.toFixed(2)}</Text>
            <Text style={styles.listPriceUnit}>
              per {formatUnit(item.unit)}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.listCartBtn,
              !item.isAvailable && styles.listCartBtnDisabled,
            ]}
            onPress={() => handleAddToCart(item)}
            disabled={!item.isAvailable}
            activeOpacity={0.7}
          >
            <Ionicons
              name={item.isAvailable ? "cart-outline" : "ban-outline"}
              size={16}
              color={item.isAvailable ? COLORS.white : COLORS.gray[400]}
            />
            <Text
              style={[
                styles.listCartBtnText,
                !item.isAvailable && styles.listCartBtnTextDisabled,
              ]}
            >
              {item.isAvailable ? "Add" : "N/A"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Favorites</Text>
          <Text style={styles.headerSubtitle}>
            {sortedFavorites.length}{" "}
            {sortedFavorites.length === 1 ? "item" : "items"} saved
          </Text>
        </View>
        {sortedFavorites.length > 0 && (
          <TouchableOpacity
            style={styles.viewModeBtn}
            onPress={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
          >
            <Ionicons
              name={viewMode === "grid" ? "list-outline" : "grid-outline"}
              size={20}
              color={COLORS.gray[700]}
            />
          </TouchableOpacity>
        )}
      </View>

      {sortedFavorites.length > 0 && (
        <View style={styles.sortBarContainer}>
          <View style={styles.sortBar}>
            <TouchableOpacity
              style={styles.sortButton}
              onPress={() => setShowSortMenu(!showSortMenu)}
              activeOpacity={0.7}
            >
              <Ionicons
                name="swap-vertical-outline"
                size={16}
                color={COLORS.primary}
              />
              <Text style={styles.sortButtonText}>{getSortLabel(sortBy)}</Text>
              <Ionicons
                name={showSortMenu ? "chevron-up" : "chevron-down"}
                size={14}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>

          {showSortMenu && (
            <>
              <TouchableOpacity
                style={styles.sortOverlay}
                onPress={() => setShowSortMenu(false)}
                activeOpacity={1}
              />
              <View style={styles.sortMenu}>
                {(
                  ["recent", "price_low", "price_high", "name"] as SortOption[]
                ).map((option, index, arr) => (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.sortMenuItem,
                      sortBy === option && styles.sortMenuItemActive,
                      index < arr.length - 1 && styles.sortMenuItemBorder,
                    ]}
                    onPress={() => {
                      setSortBy(option);
                      setShowSortMenu(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.sortMenuItemText,
                        sortBy === option && styles.sortMenuItemTextActive,
                      ]}
                    >
                      {getSortLabel(option)}
                    </Text>
                    {sortBy === option && (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={COLORS.primary}
                      />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>
      )}

      {sortedFavorites.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrapper}>
            <View style={styles.emptyIconCircle}>
              <Ionicons
                name="heart-outline"
                size={48}
                color={COLORS.gray[300]}
              />
            </View>
          </View>
          <Text style={styles.emptyTitle}>No favorites yet</Text>
          <Text style={styles.emptySubtitle}>
            Browse products and tap the{" "}
            <Ionicons name="heart-outline" size={14} color={COLORS.error} />{" "}
            icon to save them here
          </Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => router.push("/(buyer)/(tabs)")}
            activeOpacity={0.8}
          >
            <Ionicons name="leaf-outline" size={18} color={COLORS.white} />
            <Text style={styles.browseBtnText}>Browse Products</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={sortedFavorites}
          keyExtractor={(item) => item.id}
          renderItem={viewMode === "grid" ? renderGridItem : renderListItem}
          numColumns={viewMode === "grid" ? 2 : 1}
          key={viewMode}
          contentContainerStyle={
            viewMode === "grid"
              ? styles.gridContainer
              : styles.listContainerStyle
          }
          columnWrapperStyle={viewMode === "grid" ? styles.gridRow : undefined}
          showsVerticalScrollIndicator={false}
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

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    backgroundColor: COLORS.white,
  },
  headerLeft: {},
  headerTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  viewModeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },

  sortBarContainer: {
    backgroundColor: COLORS.white,
    paddingBottom: SPACING.sm,
    zIndex: 100,
  },
  sortBar: {
    paddingHorizontal: SPACING.lg,
  },
  sortButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: COLORS.primary + "12",
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
  },
  sortButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },
  sortOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: -1000,
    zIndex: 999,
  },
  sortMenu: {
    position: "absolute",
    top: 48,
    left: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    paddingVertical: 6,
    minWidth: 200,
    ...SHADOWS.lg,
    zIndex: 1000,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  sortMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  sortMenuItemActive: {
    backgroundColor: COLORS.primary + "08",
  },
  sortMenuItemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.gray[100],
  },
  sortMenuItemText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[600],
  },
  sortMenuItemTextActive: {
    color: COLORS.primary,
    fontWeight: "600",
  },

  gridContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl + 20,
  },
  gridRow: {
    justifyContent: "space-between",
    gap: GRID_GAP,
  },
  gridCard: {
    width: GRID_CARD_WIDTH,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.md,
    overflow: "hidden",
    ...SHADOWS.sm,
  },
  gridImageContainer: {
    position: "relative",
    height: GRID_CARD_WIDTH * 0.85,
    backgroundColor: COLORS.gray[100],
  },
  gridImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  outOfStockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  outOfStockBadge: {
    backgroundColor: COLORS.error,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.md,
  },
  outOfStockText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.white,
    letterSpacing: 0.3,
  },
  favoriteBtnGrid: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  gridInfo: {
    paddingHorizontal: SPACING.sm,
    paddingTop: SPACING.sm,
  },
  gridCategory: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  gridName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginTop: 3,
    lineHeight: 18,
    minHeight: 36,
  },
  gridFarmerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 4,
  },
  gridFarmerAvatar: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  gridFarmerAvatarFallback: {
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  gridFarmerInitial: {
    fontSize: 7,
    fontWeight: "700",
    color: COLORS.primary,
  },
  gridFarmerName: {
    flex: 1,
    fontSize: 11,
    color: COLORS.gray[500],
  },
  gridFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
    paddingTop: 8,
    paddingBottom: SPACING.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.gray[100],
    marginTop: 8,
  },
  gridPriceContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
  },
  gridPrice: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.primary,
  },
  gridUnit: {
    fontSize: 10,
    color: COLORS.gray[400],
    fontWeight: "500",
  },
  gridCartBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  gridCartBtnDisabled: {
    backgroundColor: COLORS.gray[200],
  },

  listContainerStyle: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl + 20,
    gap: SPACING.sm,
  },
  listCard: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
    ...SHADOWS.sm,
    minHeight: 130,
  },
  listImageContainer: {
    position: "relative",
    width: 115,
    backgroundColor: COLORS.gray[100],
  },
  listImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  listOutOfStockBanner: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.error + "E6",
    paddingVertical: 4,
  },
  listOutOfStockText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.white,
    textAlign: "center",
    letterSpacing: 0.3,
  },
  listInfo: {
    flex: 1,
    padding: SPACING.md,
    justifyContent: "space-between",
  },
  listTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  listCategoryBadge: {
    backgroundColor: COLORS.primary + "12",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.sm,
  },
  listCategoryText: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  listName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginTop: 4,
    lineHeight: 20,
  },
  listFarmerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 5,
  },
  listFarmerAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  listFarmerAvatarFallback: {
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  listFarmerInitial: {
    fontSize: 9,
    fontWeight: "700",
    color: COLORS.primary,
  },
  listFarmerName: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
  },
  listRatingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.accent + "18",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    gap: 2,
  },
  listRatingText: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  listBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  listPrice: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.primary,
  },
  listPriceUnit: {
    fontSize: 11,
    color: COLORS.gray[400],
    marginTop: 1,
  },
  listCartBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.lg,
    gap: 5,
  },
  listCartBtnDisabled: {
    backgroundColor: COLORS.gray[200],
  },
  listCartBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.white,
  },
  listCartBtnTextDisabled: {
    color: COLORS.gray[400],
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
  },
  emptyIconWrapper: {
    marginBottom: SPACING.lg,
  },
  emptyIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.gray[50],
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.gray[100],
    borderStyle: "dashed",
  },
  emptyTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "800",
    color: COLORS.gray[800],
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    marginBottom: SPACING.xl,
    lineHeight: 22,
    paddingHorizontal: SPACING.md,
  },
  browseBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
    ...SHADOWS.md,
  },
  browseBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
});
