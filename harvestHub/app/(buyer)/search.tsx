/* eslint-disable react-hooks/exhaustive-deps */
import { getMarketplaceProducts, MarketplaceProduct } from "@/api/products";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const RECENT_SEARCHES_KEY = "recent_searches";
const MAX_RECENT_SEARCHES = 8;

const POPULAR_SEARCHES = [
  "Tomatoes",
  "Rice",
  "Plantains",
  "Oranges",
  "Cassava",
  "Yam",
  "Pepper",
  "Mangoes",
];

export default function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const inputRef = useRef<TextInput>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 100);
    loadRecentSearches();
  }, []);

  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (searchQuery.trim().length === 0) {
      setDebouncedQuery("");
      setProducts([]);
      setHasSearched(false);
      setCurrentPage(1);
      return;
    }

    debounceTimer.current = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 400);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [searchQuery]);

  useEffect(() => {
    if (debouncedQuery.length > 0) {
      searchProducts(debouncedQuery, 1, false);
    }
  }, [debouncedQuery]);

  const loadRecentSearches = async () => {
    try {
      const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Failed to load recent searches:", error);
    }
  };

  const saveRecentSearch = async (query: string) => {
    try {
      const trimmed = query.trim();
      if (!trimmed) return;

      const updated = [
        trimmed,
        ...recentSearches.filter(
          (s) => s.toLowerCase() !== trimmed.toLowerCase(),
        ),
      ].slice(0, MAX_RECENT_SEARCHES);

      setRecentSearches(updated);
      await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error("Failed to save recent search:", error);
    }
  };

  const clearRecentSearches = async () => {
    setRecentSearches([]);
    try {
      await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch (error) {
      console.error("Failed to clear recent searches:", error);
    }
  };

  const removeRecentSearch = async (search: string) => {
    const updated = recentSearches.filter((s) => s !== search);
    setRecentSearches(updated);
    try {
      await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error("Failed to remove recent search:", error);
    }
  };

  const searchProducts = useCallback(
    async (query: string, page: number, append: boolean) => {
      if (page === 1) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      try {
        const response = await getMarketplaceProducts({
          search: query,
          page,
          limit: 15,
        });

        const newProducts = response.data || [];

        if (append) {
          setProducts((prev) => [...prev, ...newProducts]);
        } else {
          setProducts(newProducts);
        }

        setCurrentPage(page);
        setTotalPages(response.pagination?.totalPages || 1);
        setHasSearched(true);
      } catch (error) {
        console.error("Search error:", error);
        if (!append) {
          setProducts([]);
        }
        setHasSearched(true);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [],
  );

  const handleSubmitSearch = () => {
    const trimmed = searchQuery.trim();
    if (trimmed) {
      saveRecentSearch(trimmed);
      searchProducts(trimmed, 1, false);
    }
    Keyboard.dismiss();
  };

  const handleSelectSearch = (query: string) => {
    setSearchQuery(query);
    saveRecentSearch(query);
  };

  const handleLoadMore = () => {
    if (
      !isLoadingMore &&
      !isLoading &&
      currentPage < totalPages &&
      debouncedQuery
    ) {
      searchProducts(debouncedQuery, currentPage + 1, true);
    }
  };

  const handleProductPress = (product: MarketplaceProduct) => {
    saveRecentSearch(searchQuery.trim());
    router.push(`/(buyer)/product/${product.id}`);
  };

  const renderProductItem = ({ item }: { item: MarketplaceProduct }) => (
    <TouchableOpacity
      style={styles.resultItem}
      onPress={() => handleProductPress(item)}
      activeOpacity={0.7}
    >
      <Image
        source={{
          uri: item.images[0] || "https://via.placeholder.com/100",
        }}
        style={styles.resultImage}
      />
      <View style={styles.resultInfo}>
        <Text style={styles.resultName} numberOfLines={1}>
          {item.name}
        </Text>
        <View style={styles.farmerRow}>
          <Text style={styles.resultSubtitle} numberOfLines={1}>
            {item.farmerProfile.farmName}
          </Text>
          {item.farmerProfile.verificationStatus === "VERIFIED" && (
            <Ionicons
              name="checkmark-circle"
              size={14}
              color={COLORS.success}
            />
          )}
        </View>
        <Text style={styles.categoryText}>
          {item.category}
          {item.subCategory ? ` • ${item.subCategory}` : ""}
        </Text>
        <View style={styles.priceRatingRow}>
          <Text style={styles.resultPrice}>
            GH₵ {item.price.toFixed(2)}/{item.unit}
          </Text>
          {item.farmerProfile.rating > 0 && (
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={12} color={COLORS.accent} />
              <Text style={styles.ratingText}>
                {item.farmerProfile.rating.toFixed(1)}
              </Text>
            </View>
          )}
        </View>
        {!item.isAvailable && (
          <View style={styles.unavailableBadge}>
            <Text style={styles.unavailableText}>Out of Stock</Text>
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.gray[400]} />
    </TouchableOpacity>
  );

  const renderEmptyState = () => {
    if (isLoading) return null;

    if (!hasSearched) return null;

    return (
      <View style={styles.noResults}>
        <Ionicons name="search-outline" size={64} color={COLORS.gray[300]} />
        <Text style={styles.noResultsTitle}>No results found</Text>
        <Text style={styles.noResultsText}>
          No products found for &ldquo;{debouncedQuery}&rdquo;.{"\n"}
          Try a different search term.
        </Text>
      </View>
    );
  };

  const renderFooter = () => {
    if (!isLoadingMore) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={COLORS.primary} />
        <Text style={styles.loadingMoreText}>Loading more...</Text>
      </View>
    );
  };

  const renderSearchSuggestions = () => (
    <FlatList
      data={[]}
      renderItem={null}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <>
          {recentSearches.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent Searches</Text>
                <TouchableOpacity onPress={clearRecentSearches}>
                  <Text style={styles.clearText}>Clear All</Text>
                </TouchableOpacity>
              </View>
              {recentSearches.map((search, index) => (
                <TouchableOpacity
                  key={`recent-${index}`}
                  style={styles.recentItem}
                  onPress={() => handleSelectSearch(search)}
                >
                  <Ionicons
                    name="time-outline"
                    size={20}
                    color={COLORS.gray[400]}
                  />
                  <Text style={styles.recentText}>{search}</Text>
                  <TouchableOpacity
                    onPress={() => removeRecentSearch(search)}
                    hitSlop={{
                      top: 10,
                      bottom: 10,
                      left: 10,
                      right: 10,
                    }}
                  >
                    <Ionicons name="close" size={18} color={COLORS.gray[400]} />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Popular Searches</Text>
            <View style={styles.popularContainer}>
              {POPULAR_SEARCHES.map((search, index) => (
                <TouchableOpacity
                  key={`popular-${index}`}
                  style={styles.popularChip}
                  onPress={() => handleSelectSearch(search)}
                >
                  <Ionicons
                    name="trending-up"
                    size={14}
                    color={COLORS.primary}
                  />
                  <Text style={styles.popularChipText}>{search}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </>
      }
    />
  );

  const renderSearchResults = () => (
    <>
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Searching products...</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderProductItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.resultsList}
          ListHeaderComponent={
            products.length > 0 ? (
              <View style={styles.resultsHeader}>
                <Text style={styles.resultsCount}>
                  {products.length} product
                  {products.length !== 1 ? "s" : ""} found
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={renderEmptyState}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
        />
      )}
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
        <View style={styles.searchInputContainer}>
          <Ionicons name="search-outline" size={20} color={COLORS.gray[400]} />
          <TextInput
            ref={inputRef}
            style={styles.searchInput}
            placeholder="Search products, farmers..."
            placeholderTextColor={COLORS.gray[400]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSubmitSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery("");
                setProducts([]);
                setHasSearched(false);
                inputRef.current?.focus();
              }}
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={COLORS.gray[400]}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {searchQuery.trim().length === 0
        ? renderSearchSuggestions()
        : renderSearchResults()}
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
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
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
  searchInputContainer: {
    flex: 1,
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
  section: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginBottom: SPACING.sm,
  },
  clearText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "500",
  },
  recentItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  recentText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
  },
  popularContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  popularChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    ...SHADOWS.sm,
  },
  popularChipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: SPACING.xxl * 2,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },
  resultsHeader: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  resultsCount: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    fontWeight: "500",
  },
  resultsList: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  resultImage: {
    width: 64,
    height: 64,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.gray[100],
  },
  resultInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  resultName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  farmerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  resultSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  categoryText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  priceRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  resultPrice: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  ratingText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "500",
    color: COLORS.gray[600],
  },
  unavailableBadge: {
    marginTop: 4,
    alignSelf: "flex-start",
    backgroundColor: COLORS.gray[100],
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  unavailableText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "500",
  },
  noResults: {
    alignItems: "center",
    paddingVertical: SPACING.xxl * 2,
    paddingHorizontal: SPACING.lg,
  },
  noResultsTitle: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  noResultsText: {
    marginTop: SPACING.xs,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
    textAlign: "center",
    lineHeight: 22,
  },
  loadingMore: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.lg,
    gap: SPACING.sm,
  },
  loadingMoreText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
});
