import { getMarketplaceProducts, MarketplaceProduct } from "@/api/products";
import FavoriteButton from "@/components/buyer/FavoriteButton";
import FilterModal, { FilterState } from "@/components/buyer/FilterModal";
import { CATEGORIES } from "@/constants/categories";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const DEFAULT_FILTERS: FilterState = {
  category: null,
  priceRange: [0, 1000],
  sortBy: "recommended",
  verifiedOnly: false,
  location: null,
};

export default function ProductsScreen() {
  const { category, subCategory } = useLocalSearchParams<{
    category?: string;
    subCategory?: string;
  }>();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    category || null,
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(
    subCategory || null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<FilterState>({ ...DEFAULT_FILTERS });
  const [showFilterModal, setShowFilterModal] = useState(false);

  const currentCategory = useMemo(() => {
    if (!selectedCategory) return null;
    return CATEGORIES.find((cat) => cat.name === selectedCategory) || null;
  }, [selectedCategory]);

  const subcategories = useMemo(() => {
    return currentCategory?.subCategories || [];
  }, [currentCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (category) {
      setSelectedCategory(category);
    }
    if (subCategory) {
      setSelectedSubcategory(subCategory);
    }
  }, [category, subCategory]);

  const fetchProducts = useCallback(async () => {
    try {
      const [min, max] = filters.priceRange;

      const params: any = {
        page: 1,
        limit: 50,
        category: selectedCategory ?? filters.category ?? undefined,
        search: debouncedSearch || undefined,
        minPrice: min !== 0 ? min : undefined,
        maxPrice: max !== 1000 ? max : undefined,
        region: filters.location ?? undefined,
        sortBy:
          filters.sortBy === "price_asc" || filters.sortBy === "price_desc"
            ? "price"
            : "createdAt",
        sortOrder: filters.sortBy === "price_desc" ? "desc" : "asc",
      };

      if (selectedSubcategory) {
        params.subCategory = selectedSubcategory;
      }

      
      const res = await getMarketplaceProducts(params);

      if (res.success) {
        setProducts(res.data);
      } else {
        setProducts([]);
      }
    } catch {
      setProducts([]);
    }
  }, [selectedCategory, selectedSubcategory, debouncedSearch, filters]);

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

    if (filters.verifiedOnly) {
      result = result.filter(
        (product) => product.farmerProfile?.verificationStatus === "VERIFIED",
      );
    }

    return result;
  }, [products, selectedCategory, selectedSubcategory, filters.verifiedOnly]);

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

  useEffect(() => {
    setLoading(true);
    fetchProducts().finally(() => setLoading(false));
  }, [fetchProducts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  }, [fetchProducts]);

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

  const clearAllFilters = useCallback(() => {
    setSelectedCategory(null);
    setSelectedSubcategory(null);
    setSearchQuery("");
    setFilters({ ...DEFAULT_FILTERS });
  }, []);

  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
    if (newFilters.category) {
      setSelectedCategory(newFilters.category);
      setSelectedSubcategory(null);
    }
  };

  const renderProduct = ({ item }: { item: MarketplaceProduct }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => router.push(`/(buyer)/product/${item.id}`)}
    >
      <Image
        source={{
          uri: item.images?.[0] ?? "https://via.placeholder.com/400",
        }}
        style={styles.productImage}
      />
      <FavoriteButton
        product={item}
        variant="overlay"
        size={18}
        style={styles.favoriteBtn}
      />
      <View style={styles.productInfo}>
        <View style={styles.productCategoryRow}>
          <Text style={styles.productCategory}>
            {item.category ?? "Uncategorized"}
          </Text>
          {item.subCategory && (
            <Text style={styles.productSubcategory}>• {item.subCategory}</Text>
          )}
        </View>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.farmerRow}>
          <Ionicons
            name="person-circle-outline"
            size={14}
            color={COLORS.gray[500]}
          />
          <Text style={styles.productFarmer} numberOfLines={1}>
            {item.farmerProfile?.farmName ?? "Unknown farm"}
          </Text>
          {item.farmerProfile?.verificationStatus === "VERIFIED" && (
            <Ionicons
              name="checkmark-circle"
              size={14}
              color={COLORS.success}
            />
          )}
        </View>
        <Text style={styles.productPrice}>
          GH₵ {item.price.toFixed(2)}
          <Text style={styles.productUnit}>/{item.unit}</Text>
        </Text>
      </View>
    </TouchableOpacity>
  );

  const ListHeaderComponent = () => (
    <>
      <View style={styles.categoriesSection}>
        <Text style={styles.categoriesSectionTitle}>Categories</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesContainer}
        >
          <TouchableOpacity
            style={[
              styles.categoryChip,
              !selectedCategory && styles.categoryChipActive,
            ]}
            onPress={() => handleCategorySelect(null)}
          >
            <Text
              style={[
                styles.categoryChipText,
                !selectedCategory && styles.categoryChipTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.categoryChip,
                selectedCategory === cat.name && styles.categoryChipActive,
              ]}
              onPress={() => handleCategorySelect(cat.name)}
            >
              <Text style={styles.categoryChipEmoji}>{cat.icon}</Text>
              <Text
                style={[
                  styles.categoryChipText,
                  selectedCategory === cat.name &&
                    styles.categoryChipTextActive,
                ]}
                numberOfLines={1}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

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
                <Text style={styles.activeFilterText}>{selectedCategory}</Text>
                <Ionicons name="close" size={14} color={COLORS.primary} />
              </TouchableOpacity>
            )}
            {selectedSubcategory && (
              <TouchableOpacity
                style={[styles.activeFilterChip, styles.subcategoryFilterChip]}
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
            {filters.verifiedOnly && (
              <TouchableOpacity
                style={styles.activeFilterChip}
                onPress={() => setFilters({ ...filters, verifiedOnly: false })}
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
                <Text style={styles.activeFilterText}>{filters.location}</Text>
                <Ionicons name="close" size={14} color={COLORS.primary} />
              </TouchableOpacity>
            )}
            {(filters.priceRange[0] !== 0 ||
              filters.priceRange[1] !== 1000) && (
              <TouchableOpacity
                style={styles.activeFilterChip}
                onPress={() =>
                  setFilters({ ...filters, priceRange: [0, 1000] })
                }
              >
                <Ionicons
                  name="cash-outline"
                  size={14}
                  color={COLORS.primary}
                />
                <Text style={styles.activeFilterText}>
                  GH₵{filters.priceRange[0]} - GH₵{filters.priceRange[1]}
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

      <View style={styles.resultsContainer}>
        <View style={styles.resultsRow}>
          <Text style={styles.resultsText}>
            {filteredProducts.length} product
            {filteredProducts.length !== 1 ? "s" : ""} found
          </Text>
          {selectedSubcategory && (
            <View style={styles.subcategoryBadge}>
              <Text style={styles.subcategoryBadgeText}>
                {selectedSubcategory}
              </Text>
            </View>
          )}
        </View>
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {selectedSubcategory || selectedCategory || "All Products"} 🥬
        </Text>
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
            color={getActiveFiltersCount() > 0 ? COLORS.white : COLORS.primary}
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

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search-outline" size={20} color={COLORS.gray[400]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor={COLORS.gray[400]}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons
                name="close-circle"
                size={20}
                color={COLORS.gray[400]}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          numColumns={2}
          keyExtractor={(item) => item.id}
          renderItem={renderProduct}
          ListHeaderComponent={ListHeaderComponent}
          contentContainerStyle={styles.listContainer}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name="leaf-outline"
                size={64}
                color={COLORS.gray[300]}
              />
              <Text style={styles.emptyTitle}>No products found</Text>
              <Text style={styles.emptyText}>
                {selectedSubcategory
                  ? `No "${selectedSubcategory}" products available`
                  : selectedCategory
                    ? `No products in "${selectedCategory}" category`
                    : "Try adjusting your search or filters"}
              </Text>
              {(selectedCategory || selectedSubcategory || searchQuery) && (
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={clearAllFilters}
                >
                  <Text style={styles.clearButtonText}>Clear Filters</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}
      <FilterModal
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
        initialFilters={filters}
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
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  headerTitle: {
    flex: 1,
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    textAlign: "center",
    marginHorizontal: SPACING.sm,
  },
  searchContainer: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SPACING.md,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
  },

  categoriesSection: {
    paddingTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  categoriesSectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[600],
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  categoriesContainer: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.xs,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    ...SHADOWS.sm,
  },
  categoryChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryChipEmoji: {
    fontSize: 14,
    marginRight: 4,
  },
  categoryChipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  categoryChipTextActive: {
    color: COLORS.white,
  },

  subcategoriesSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    backgroundColor: COLORS.gray[50],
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
  subcategoriesCategoryIcon: {
    fontSize: 16,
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

  activeFiltersContainer: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  activeFiltersScroll: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.xs,
  },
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
  clearAllText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
    fontWeight: "600",
  },

  resultsContainer: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  resultsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  resultsText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  subcategoryBadge: {
    backgroundColor: COLORS.secondary + "20",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
  },
  subcategoryBadgeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.secondary,
    fontWeight: "600",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: SPACING.xxl * 2,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
  },

  listContainer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  columnWrapper: {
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
  productImage: {
    width: "100%",
    height: 140,
  },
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
  productInfo: {
    padding: SPACING.sm,
  },
  productCategoryRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
  },
  productCategory: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  productSubcategory: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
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

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: SPACING.xxl * 2,
  },
  emptyTitle: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  emptyText: {
    marginTop: SPACING.xs,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
    textAlign: "center",
    paddingHorizontal: SPACING.lg,
  },
  clearButton: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
  },
  clearButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },

  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  filterBtnActive: {
    backgroundColor: COLORS.primary,
  },
  filterBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
