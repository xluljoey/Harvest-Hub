/* eslint-disable @typescript-eslint/no-unused-vars */

import FilterModal, { FilterState } from "@/components/buyer/FilterModal";
import { CATEGORIES } from "@/constants/categories";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useNotificationsStore } from "@/store/notificationsStore";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import { getProfile } from "@/api/auth";

import { getVerifiedFarmers, VerifiedFarmer } from "@/api/farmer";
import { getMarketplaceProducts, MarketplaceProduct } from "@/api/products";
import FavoriteButton from "@/components/buyer/FavoriteButton";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORY_LIMIT = 5;
const FARMER_LIMIT = 4;
const PRODUCT_LIMIT = 4;

function SuspendedScreen({
  user,
  unreadCount,
  refreshing,
  onRefresh,
}: {
  user: any;
  unreadCount: number;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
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
          <View>
            <Text style={styles.greeting}>Hello 👋</Text>
            <Text style={styles.headerTitle}>{user?.fullName || "User"}</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => router.push("/(buyer)/notifications")}
          >
            <Ionicons
              name="notifications-outline"
              size={24}
              color={COLORS.gray[700]}
            />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={suspendedStyles.container}>
          <View style={suspendedStyles.card}>
            <View style={suspendedStyles.iconContainer}>
              <Ionicons name="ban-outline" size={48} color={COLORS.error} />
            </View>
            <Text style={suspendedStyles.title}>Account Suspended</Text>
            <Text style={suspendedStyles.message}>
              Your account has been suspended. You cannot browse products, place
              orders, or send messages while your account is suspended.
            </Text>

            {user?.suspensionReason && (
              <View style={suspendedStyles.reasonBox}>
                <View style={suspendedStyles.reasonHeader}>
                  <Ionicons
                    name="information-circle"
                    size={16}
                    color={COLORS.error}
                  />
                  <Text style={suspendedStyles.reasonLabel}>
                    Reason for Suspension
                  </Text>
                </View>
                <Text style={suspendedStyles.reasonText}>
                  {user.suspensionReason}
                </Text>
              </View>
            )}

            {user?.suspendedAt && (
              <Text style={suspendedStyles.dateText}>
                Suspended on{" "}
                {new Date(user.suspendedAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </Text>
            )}
          </View>

          <View style={suspendedStyles.refreshHint}>
            <Ionicons
              name="refresh-outline"
              size={16}
              color={COLORS.gray[400]}
            />
            <Text style={suspendedStyles.refreshHintText}>
              Pull down to check if your account has been reactivated
            </Text>
          </View>

          <View style={suspendedStyles.helpCard}>
            <Text style={suspendedStyles.helpTitle}>What can you do?</Text>
            <View style={suspendedStyles.helpItem}>
              <View style={suspendedStyles.helpDot} />
              <Text style={suspendedStyles.helpText}>
                Contact support to appeal the suspension
              </Text>
            </View>
            <View style={suspendedStyles.helpItem}>
              <View style={suspendedStyles.helpDot} />
              <Text style={suspendedStyles.helpText}>
                View your profile and update your information
              </Text>
            </View>
          </View>

          <Text style={suspendedStyles.contactTitle}>Contact Support</Text>

          <TouchableOpacity
            style={suspendedStyles.contactBtn}
            onPress={() => Linking.openURL("tel:+233545821284")}
          >
            <Ionicons name="call-outline" size={20} color={COLORS.primary} />
            <Text style={suspendedStyles.contactBtnText}>Call Support</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.gray[400]}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={suspendedStyles.contactBtn}
            onPress={() => Linking.openURL("mailto:support@harvesthub.com")}
          >
            <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
            <Text style={suspendedStyles.contactBtnText}>Email Support</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.gray[400]}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={suspendedStyles.contactBtn}
            onPress={() => Linking.openURL("https://wa.me/233545821284")}
          >
            <Ionicons name="logo-whatsapp" size={20} color={COLORS.success} />
            <Text style={suspendedStyles.contactBtnText}>WhatsApp Support</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.gray[400]}
            />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const DEFAULT_FILTERS: FilterState = {
  category: null,
  priceRange: [0, 1000],
  sortBy: "recommended",
  verifiedOnly: false,
  location: null,
};

export default function BuyerHomeScreen() {
  const { user, updateUser } = useAuthStore();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(
    null,
  );
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<FilterState>({ ...DEFAULT_FILTERS });

  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);

  const [farmers, setFarmers] = useState<VerifiedFarmer[]>([]);
  const [farmersLoading, setFarmersLoading] = useState(false);
  const [totalFarmers, setTotalFarmers] = useState(0);

  const { unreadCount, fetchNotifications } = useNotificationsStore();

  const currentCategory = useMemo(() => {
    if (!selectedCategory) return null;
    return CATEGORIES.find((cat) => cat.name === selectedCategory) || null;
  }, [selectedCategory]);

  const subcategories = useMemo(() => {
    return currentCategory?.subCategories || [];
  }, [currentCategory]);

  const refreshProfile = useCallback(async () => {
    try {
      const freshUser = await getProfile();
      if (freshUser) {
        updateUser(freshUser);
      }
    } catch (error: any) {
      const status = error?.response?.status;
      const data = error?.response?.data;

      if (status === 403 && data?.accountStatus === "SUSPENDED") {
        updateUser({
          ...user,
          accountStatus: "SUSPENDED",
          suspensionReason: data.suspensionReason || user?.suspensionReason,
          suspendedAt: data.suspendedAt || user?.suspendedAt,
        });
      } else if (status === 403) {
        updateUser({
          ...user,
          accountStatus: "SUSPENDED",
        });
      } else {
        console.error("Failed to refresh user profile:", error.message);
      }
    }
  }, [user, updateUser]);

  const fetchProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const [min, max] = filters.priceRange;

      const res = await getMarketplaceProducts({
        page: 1,
        limit: 50,
        category: selectedCategory ?? filters.category ?? undefined,
        subCategory: selectedSubcategory ?? undefined,
        minPrice: min !== 0 ? min : undefined,
        maxPrice: max !== 1000 ? max : undefined,
        region: filters.location ?? undefined,
        sortBy:
          filters.sortBy === "price_asc" || filters.sortBy === "price_desc"
            ? "price"
            : "createdAt",
        sortOrder: filters.sortBy === "price_desc" ? "desc" : "asc",
      });

      if (res.success) setProducts(res.data);
      else setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, [filters, selectedCategory, selectedSubcategory]);

  const fetchFarmers = useCallback(async () => {
    setFarmersLoading(true);
    try {
      const res = await getVerifiedFarmers({
        page: 1,
        limit: 10,
        sortBy: "rating",
        sortOrder: "desc",
      });

      if (res.success) {
        setFarmers(res.data);
        setTotalFarmers(res.pagination.total);
      } else {
        setFarmers([]);
      }
    } catch (error) {
      console.error("Failed to fetch farmers:", error);
      setFarmers([]);
    } finally {
      setFarmersLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  React.useEffect(() => {
    fetchFarmers();
  }, [fetchFarmers]);

  useFocusEffect(
    useCallback(() => {
      refreshProfile();
      fetchNotifications().catch(() => {});
    }, [refreshProfile, fetchNotifications]),
  );

  const isSuspended = user?.accountStatus === "SUSPENDED";

  const clearAllFilters = useCallback(() => {
    setSelectedCategory(null);
    setSelectedSubcategory(null);
    setFilters({ ...DEFAULT_FILTERS });
  }, []);

  const handleCategorySelect = useCallback((categoryName: string | null) => {
    setSelectedCategory((prev) => {
      const newCategory = prev === categoryName ? null : categoryName;
      if (newCategory !== prev) {
        setSelectedSubcategory(null);
      }
      return newCategory;
    });
  }, []);

  const handleSubcategorySelect = useCallback((subcategoryName: string) => {
    setSelectedSubcategory((prev) =>
      prev === subcategoryName ? null : subcategoryName,
    );
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refreshProfile(),
      fetchNotifications().catch(() => {}),
      fetchProducts(),
      fetchFarmers(),
    ]);
    setRefreshing(false);
  }, [refreshProfile, fetchNotifications, fetchProducts, fetchFarmers]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (selectedCategory) count++;
    if (selectedSubcategory) count++;
    if (filters.category) count++;
    if (filters.priceRange[0] !== 0 || filters.priceRange[1] !== 1000) count++;
    if (filters.sortBy !== "recommended") count++;
    if (filters.verifiedOnly) count++;
    if (filters.location) count++;
    return count;
  };

  const displayedCategories = CATEGORIES.slice(0, CATEGORY_LIMIT);
  const displayedFarmers = farmers.slice(0, FARMER_LIMIT);

  const filteredProducts = useMemo(() => {
    let result = products;

    if (selectedCategory) {
      result = result.filter((product) => {
        const productCategory = product.category?.toLowerCase().trim();
        const selected = selectedCategory.toLowerCase().trim();
        return productCategory === selected;
      });
    }

    if (selectedSubcategory) {
      result = result.filter((product) => {
        const productSubCategory = product.subCategory?.toLowerCase().trim();
        const selected = selectedSubcategory.toLowerCase().trim();
        const productName = product.name?.toLowerCase().trim() || "";

        return (
          productSubCategory === selected || productName.includes(selected)
        );
      });
    }

    return result;
  }, [products, selectedCategory, selectedSubcategory]);

  const displayedProducts = filteredProducts.slice(0, PRODUCT_LIMIT);

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    if (newFilters.category) {
      setSelectedCategory(null);
      setSelectedSubcategory(null);
    }
  };

  if (isSuspended) {
    return (
      <SuspendedScreen
        user={user}
        unreadCount={unreadCount}
        refreshing={refreshing}
        onRefresh={onRefresh}
      />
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
          <View>
            <Text style={styles.greeting}>{getGreeting()}! 👋</Text>
            <Text style={styles.headerTitle}>Find Fresh Produce</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => router.push("/(buyer)/notifications")}
          >
            <Ionicons
              name="notifications-outline"
              size={24}
              color={COLORS.gray[700]}
            />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <TouchableOpacity
            style={styles.searchInputContainer}
            onPress={() => router.push("/(buyer)/search")}
            activeOpacity={0.7}
          >
            <Ionicons
              name="search-outline"
              size={20}
              color={COLORS.gray[400]}
            />
            <Text style={styles.searchPlaceholder}>
              Search products, farmers...
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterBtn,
              getActiveFiltersCount() > 0 && styles.filterBtnActive,
            ]}
            onPress={() => setShowFilterModal(true)}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={
                getActiveFiltersCount() > 0 ? COLORS.white : COLORS.primary
              }
            />
            {getActiveFiltersCount() > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>
                  {getActiveFiltersCount()}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {getActiveFiltersCount() > 0 && (
          <View style={styles.activeFiltersContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.activeFiltersScroll}
            >
              {selectedCategory && (
                <TouchableOpacity
                  style={styles.activeFilterChip}
                  onPress={() => {
                    setSelectedCategory(null);
                    setSelectedSubcategory(null);
                  }}
                >
                  <Text style={styles.activeFilterText}>
                    {selectedCategory}
                  </Text>
                  <Ionicons name="close" size={14} color={COLORS.primary} />
                </TouchableOpacity>
              )}
              {selectedSubcategory && (
                <TouchableOpacity
                  style={[
                    styles.activeFilterChip,
                    styles.subcategoryFilterChip,
                  ]}
                  onPress={() => setSelectedSubcategory(null)}
                >
                  <Ionicons
                    name="pricetag-outline"
                    size={12}
                    color={COLORS.secondary}
                  />
                  <Text
                    style={[
                      styles.activeFilterText,
                      styles.subcategoryFilterText,
                    ]}
                  >
                    {selectedSubcategory}
                  </Text>
                  <Ionicons name="close" size={14} color={COLORS.secondary} />
                </TouchableOpacity>
              )}
              {filters.category && (
                <TouchableOpacity
                  style={styles.activeFilterChip}
                  onPress={() => setFilters({ ...filters, category: null })}
                >
                  <Text style={styles.activeFilterText}>
                    {filters.category}
                  </Text>
                  <Ionicons name="close" size={14} color={COLORS.primary} />
                </TouchableOpacity>
              )}
              {filters.verifiedOnly && (
                <TouchableOpacity
                  style={styles.activeFilterChip}
                  onPress={() =>
                    setFilters({ ...filters, verifiedOnly: false })
                  }
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={14}
                    color={COLORS.success}
                  />
                  <Text style={styles.activeFilterText}>Verified</Text>
                  <Ionicons name="close" size={14} color={COLORS.primary} />
                </TouchableOpacity>
              )}
              {filters.location && (
                <TouchableOpacity
                  style={styles.activeFilterChip}
                  onPress={() => setFilters({ ...filters, location: null })}
                >
                  <Ionicons
                    name="location-outline"
                    size={14}
                    color={COLORS.primary}
                  />
                  <Text style={styles.activeFilterText}>
                    {filters.location}
                  </Text>
                  <Ionicons name="close" size={14} color={COLORS.primary} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.clearAllButton}
                onPress={clearAllFilters}
              >
                <Text style={styles.clearAllText}>Clear All</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <TouchableOpacity onPress={() => router.push("/(buyer)/categories")}>
            <Text style={styles.seeAll}>See All ({CATEGORIES.length})</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesContainer}
        >
          {displayedCategories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryCard,
                selectedCategory === category.name && styles.categoryCardActive,
              ]}
              onPress={() =>
                setSelectedCategory(
                  selectedCategory === category.name ? null : category.name,
                )
              }
            >
              <View
                style={[
                  styles.categoryIcon,
                  { backgroundColor: category.color + "20" },
                ]}
              >
                <Text style={styles.categoryEmoji}>{category.icon}</Text>
              </View>
              <Text
                style={[
                  styles.categoryName,
                  selectedCategory === category.name &&
                    styles.categoryNameActive,
                ]}
              >
                {category.name}
              </Text>
            </TouchableOpacity>
          ))}
          {CATEGORIES.length > CATEGORY_LIMIT && (
            <TouchableOpacity
              style={styles.showMoreCard}
              onPress={() => router.push("/(buyer)/categories")}
            >
              <View style={styles.showMoreIcon}>
                <Ionicons
                  name="arrow-forward"
                  size={24}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.showMoreText}>
                +{CATEGORIES.length - CATEGORY_LIMIT} more
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        {selectedCategory && subcategories.length > 0 && (
          <View style={styles.subcategoriesSection}>
            <View style={styles.subcategoriesHeader}>
              <View style={styles.subcategoriesHeaderLeft}>
                <Text style={styles.subcategoriesCategoryIcon}>
                  {currentCategory?.icon}
                </Text>
                <Text style={styles.subcategoriesTitle}>
                  {selectedCategory} Types
                </Text>
              </View>
              {selectedSubcategory && (
                <TouchableOpacity
                  onPress={() => setSelectedSubcategory(null)}
                  style={styles.clearSubcategoryBtn}
                >
                  <Text style={styles.clearSubcategoryText}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.subcategoriesContainer}
            >
              {subcategories.map((subcategory, index) => (
                <TouchableOpacity
                  key={`${selectedCategory}-${subcategory}-${index}`}
                  style={[
                    styles.subcategoryChip,
                    selectedSubcategory === subcategory &&
                      styles.subcategoryChipActive,
                  ]}
                  onPress={() => handleSubcategorySelect(subcategory)}
                >
                  <Text
                    style={[
                      styles.subcategoryChipText,
                      selectedSubcategory === subcategory &&
                        styles.subcategoryChipTextActive,
                    ]}
                  >
                    {subcategory}
                  </Text>
                  {selectedSubcategory === subcategory && (
                    <Ionicons
                      name="checkmark"
                      size={14}
                      color={COLORS.white}
                      style={styles.subcategoryCheckmark}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Farmers 🌟</Text>
          <TouchableOpacity onPress={() => router.push("/(buyer)/farmers")}>
            <Text style={styles.seeAll}>See All ({totalFarmers})</Text>
          </TouchableOpacity>
        </View>

        {farmersLoading ? (
          <View style={styles.farmersLoadingContainer}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.farmersLoadingText}>Loading farmers...</Text>
          </View>
        ) : displayedFarmers.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.farmersContainer}
          >
            {displayedFarmers.map((farmer) => (
              <TouchableOpacity
                key={farmer.id}
                style={styles.farmerCard}
                onPress={() => router.push(`/(buyer)/farmer/${farmer.id}`)}
              >
                <Image
                  source={{
                    uri:
                      farmer.user.avatar ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(farmer.user.fullName)}&background=2D6A4F&color=fff&size=120`,
                  }}
                  style={styles.farmerAvatar}
                />
                <View style={styles.verifiedBadge}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={COLORS.success}
                  />
                </View>
                <Text style={styles.farmerName} numberOfLines={1}>
                  {farmer.user.fullName}
                </Text>
                <Text style={styles.farmerFarmName} numberOfLines={1}>
                  {farmer.farmName}
                </Text>
                <Text style={styles.farmerLocation}>{farmer.region}</Text>
                <View style={styles.farmerStatsRow}>
                  <View style={styles.ratingContainer}>
                    <Ionicons name="star" size={12} color={COLORS.accent} />
                    <Text style={styles.ratingText}>
                      {farmer.rating?.toFixed(1) || "New"}
                    </Text>
                  </View>
                  <Text style={styles.farmerProductCount}>
                    {farmer.totalProducts} items
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
            {totalFarmers > FARMER_LIMIT && (
              <TouchableOpacity
                style={styles.showMoreFarmerCard}
                onPress={() => router.push("/(buyer)/farmers")}
              >
                <View style={styles.showMoreFarmerIcon}>
                  <Ionicons
                    name="people-outline"
                    size={24}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.showMoreFarmerText}>
                  View all {totalFarmers} farmers
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        ) : (
          <View style={styles.emptyFarmers}>
            <Ionicons
              name="people-outline"
              size={32}
              color={COLORS.gray[300]}
            />
            <Text style={styles.emptyFarmersText}>No verified farmers yet</Text>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Fresh Arrivals 🥬</Text>
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/(buyer)/products",
                params: selectedCategory ? { category: selectedCategory } : {},
              })
            }
          >
            <Text style={styles.seeAll}>
              See All ({filteredProducts.length})
            </Text>
          </TouchableOpacity>
        </View>

        {displayedProducts.length > 0 ? (
          <View style={styles.productsGrid}>
            {displayedProducts.map((product) => (
              <TouchableOpacity
                key={product.id}
                style={styles.productCard}
                onPress={() => router.push(`/(buyer)/product/${product.id}`)}
              >
                <Image
                  source={{
                    uri:
                      product.images?.[0] ?? "https://via.placeholder.com/400",
                  }}
                  style={styles.productImage}
                />
                <FavoriteButton
                  product={product}
                  variant="overlay"
                  size={18}
                  style={styles.favoriteBtn}
                />
                <View style={styles.productInfo}>
                  <Text style={styles.productCategory}>{product.category}</Text>
                  <Text style={styles.productName} numberOfLines={2}>
                    {product.name}
                  </Text>
                  <View style={styles.farmerRow}>
                    <Ionicons
                      name="person-circle-outline"
                      size={14}
                      color={COLORS.gray[500]}
                    />
                    <Text style={styles.productFarmer} numberOfLines={1}>
                      {product.farmerProfile?.farmName ?? "Unknown farm"}
                    </Text>
                    {product.farmerProfile?.verificationStatus ===
                      "VERIFIED" && (
                      <Ionicons
                        name="checkmark-circle"
                        size={14}
                        color={COLORS.success}
                      />
                    )}
                  </View>
                  <Text style={styles.productPrice}>
                    GH₵ {product.price.toFixed(2)}
                    <Text style={styles.productUnit}>/{product.unit}</Text>
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.emptyProducts}>
            <Ionicons name="leaf-outline" size={48} color={COLORS.gray[300]} />
            <Text style={styles.emptyText}>No products match your filters</Text>
            <TouchableOpacity
              style={styles.clearFiltersBtn}
              onPress={clearAllFilters}
            >
              <Text style={styles.clearFiltersBtnText}>Clear Filters</Text>
            </TouchableOpacity>
          </View>
        )}

        {filteredProducts.length > PRODUCT_LIMIT && (
          <TouchableOpacity
            style={styles.viewMoreProducts}
            onPress={() =>
              router.push({
                pathname: "/(buyer)/products",
                params: selectedCategory ? { category: selectedCategory } : {},
              })
            }
          >
            <Text style={styles.viewMoreText}>
              View {filteredProducts.length - PRODUCT_LIMIT} more products
            </Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
          </TouchableOpacity>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      <FilterModal
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
        initialFilters={filters}
      />
    </SafeAreaView>
  );
}

const suspendedStyles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    alignItems: "center",
    ...SHADOWS.md,
    borderWidth: 1,
    borderColor: COLORS.error + "20",
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.error + "10",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "800",
    color: COLORS.error,
    marginBottom: SPACING.sm,
  },
  message: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    textAlign: "center",
    lineHeight: 20,
  },
  reasonBox: {
    marginTop: SPACING.md,
    width: "100%",
    padding: SPACING.md,
    backgroundColor: COLORS.error + "08",
    borderRadius: BORDER_RADIUS.lg,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
  },
  refreshHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  refreshHintText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontStyle: "italic",
  },
  reasonHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginBottom: 4,
  },
  reasonLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.error,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  reasonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
    lineHeight: 20,
  },
  dateText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontStyle: "italic",
  },
  helpCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginTop: SPACING.lg,
    ...SHADOWS.sm,
  },
  helpTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },
  helpItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  helpDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 6,
  },
  helpText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },
  contactTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },
  contactBtnText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  greeting: { fontSize: FONTS.sizes.md, color: COLORS.gray[500] },
  headerTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  notificationBtn: {
    position: "relative",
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
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.error,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.white,
  },
  searchContainer: {
    flexDirection: "row",
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
    gap: SPACING.sm,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    ...SHADOWS.sm,
  },
  searchPlaceholder: {
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
  },
  filterBtn: {
    width: 50,
    height: 50,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  filterBtnActive: { backgroundColor: COLORS.primary },
  filterBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
  },
  filterBadgeText: { fontSize: 10, fontWeight: "700", color: COLORS.primary },
  activeFiltersContainer: { marginTop: SPACING.md },
  activeFiltersScroll: { paddingHorizontal: SPACING.lg, gap: SPACING.xs },
  activeFilterChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary + "15",
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
    marginRight: SPACING.xs,
  },
  activeFilterText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "500",
  },

  clearAllText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
    fontWeight: "600",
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
  categoriesContainer: { paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  categoryCard: {
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginRight: SPACING.sm,
    ...SHADOWS.sm,
  },
  categoryCardActive: { backgroundColor: COLORS.primary },
  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryEmoji: { fontSize: 24 },
  categoryName: {
    marginTop: SPACING.xs,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  categoryNameActive: { color: COLORS.white },
  showMoreCard: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary + "10",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary + "30",
    borderStyle: "dashed",
  },
  showMoreIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  showMoreText: {
    marginTop: SPACING.xs,
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },

  farmersContainer: { paddingHorizontal: SPACING.lg },
  farmersLoadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xl,
    gap: SPACING.sm,
  },
  farmersLoadingText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  emptyFarmers: {
    alignItems: "center",
    paddingVertical: SPACING.xl,
    gap: SPACING.sm,
  },
  emptyFarmersText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
  },
  farmerCard: {
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginRight: SPACING.md,
    width: 120,
    ...SHADOWS.sm,
  },
  farmerAvatar: { width: 60, height: 60, borderRadius: 30 },
  verifiedBadge: {
    position: "absolute",
    top: SPACING.md + 45,
    right: 28,
    backgroundColor: COLORS.white,
    borderRadius: 10,
  },
  farmerName: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  farmerFarmName: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "500",
    marginTop: 1,
  },
  farmerLocation: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 1,
  },
  farmerStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.xs,
    gap: SPACING.sm,
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingText: {
    marginLeft: 2,
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  farmerProductCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },
  showMoreFarmerCard: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary + "10",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    width: 120,
    borderWidth: 1,
    borderColor: COLORS.primary + "30",
    borderStyle: "dashed",
  },
  showMoreFarmerIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  showMoreFarmerText: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "600",
    textAlign: "center",
  },

  productsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: SPACING.lg,
    justifyContent: "space-between",
  },
  productCard: {
    width: "48%",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    overflow: "hidden",
    ...SHADOWS.sm,
  },
  productImage: { width: "100%", height: 140 },
  favoriteBtn: {
    position: "absolute",
    top: SPACING.sm,
    right: SPACING.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  productInfo: { padding: SPACING.sm },
  productCategory: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  productName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginTop: 2,
  },
  farmerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.xs,
    gap: 4,
  },
  productFarmer: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
  },
  productPrice: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  productUnit: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "400",
    color: COLORS.gray[500],
  },
  emptyProducts: {
    alignItems: "center",
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.lg,
  },
  emptyText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
  },
  clearFiltersBtn: {
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
  },
  clearFiltersBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },
  viewMoreProducts: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.primary + "10",
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.xs,
  },
  viewMoreText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },

  subcategoryFilterChip: {
    backgroundColor: COLORS.secondary + "15",
  },
  subcategoryFilterText: {
    color: COLORS.secondary,
  },
  clearAllButton: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    flex: 1,
  },
  filterIndicator: {
    backgroundColor: COLORS.primary + "15",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
  },
  filterIndicatorText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "600",
  },
  subcategoriesSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    marginHorizontal: SPACING.lg,
  },
  subcategoriesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.sm,
  },
  subcategoriesHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
  },
  subcategoriesTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  clearSubcategoryBtn: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  clearSubcategoryText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "600",
  },

  subcategoriesCategoryIcon: {
    fontSize: 16,
  },
  subcategoriesContainer: {
    gap: SPACING.xs,
  },
  subcategoryChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    marginRight: SPACING.xs,
    ...SHADOWS.sm,
  },
  subcategoryChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  subcategoryChipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  subcategoryChipTextActive: {
    color: COLORS.white,
  },
  subcategoryCheckmark: {
    marginLeft: 4,
  },
});
