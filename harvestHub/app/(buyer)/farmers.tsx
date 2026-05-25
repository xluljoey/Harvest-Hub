import { getVerifiedFarmers, VerifiedFarmer } from "@/api/farmer";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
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

type SortOption = "rating" | "totalSales" | "newest" | "name";

const REGIONS: { label: string; value: string }[] = [
  { label: "All Regions", value: "" },
  { label: "Greater Accra", value: "GREATER_ACCRA" },
  { label: "Ashanti", value: "ASHANTI" },
  { label: "Western", value: "WESTERN" },
  { label: "Eastern", value: "EASTERN" },
  { label: "Central", value: "CENTRAL" },
  { label: "Volta", value: "VOLTA" },
  { label: "Northern", value: "NORTHERN" },
  { label: "Upper East", value: "UPPER_EAST" },
  { label: "Upper West", value: "UPPER_WEST" },
  { label: "Brong Ahafo", value: "BRONG_AHAFO" },
  { label: "Western North", value: "WESTERN_NORTH" },
  { label: "Ahafo", value: "AHAFO" },
  { label: "Bono East", value: "BONO_EAST" },
  { label: "Oti", value: "OTI" },
  { label: "North East", value: "NORTH_EAST" },
  { label: "Savannah", value: "SAVANNAH" },
];

export default function FarmersScreen() {
  const [farmers, setFarmers] = useState<VerifiedFarmer[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("rating");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [showRegionFilter, setShowRegionFilter] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [total, setTotal] = useState(0);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialMount = useRef(true);

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(text);
    }, 500);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  const fetchData = useCallback(
    async (pageNum: number = 1, isRefresh: boolean = false) => {
      try {
        const res = await getVerifiedFarmers({
          page: pageNum,
          limit: 20,
          search: debouncedSearch.trim() || undefined,
          sortBy,
          sortOrder: sortBy === "name" ? "asc" : "desc",
          region: selectedRegion || undefined,
        });

        if (res.success) {
          if (isRefresh || pageNum === 1) {
            setFarmers(res.data);
          } else {
            setFarmers((prev) => [...prev, ...res.data]);
          }
          setTotal(res.pagination.total);
          setHasMore(res.pagination.hasNext);
          setPage(pageNum);
        }
      } catch (error) {
        console.error("Failed to fetch farmers:", error);
      }
    },
    [debouncedSearch, sortBy, selectedRegion],
  );

  useEffect(() => {
    setInitialLoading(true);
    fetchData(1).finally(() => {
      setInitialLoading(false);
      isInitialMount.current = false;
    });
  }, [fetchData]);

  useEffect(() => {
    if (isInitialMount.current) return;

    setSearching(true);
    fetchData(1).finally(() => setSearching(false));
  }, [debouncedSearch, sortBy, selectedRegion, fetchData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData(1, true);
    setRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    await fetchData(page + 1);
    setLoadingMore(false);
  };

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    setDebouncedSearch("");
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
  }, []);

  const sortOptions: { label: string; value: SortOption; icon: string }[] = [
    { label: "Rating", value: "rating", icon: "star" },
    { label: "Sales", value: "totalSales", icon: "trending-up" },
    { label: "Newest", value: "newest", icon: "time" },
    { label: "Name", value: "name", icon: "text" },
  ];

  const getRegionLabel = (value: string): string => {
    const region = REGIONS.find((r) => r.value === value);
    return region?.label || "All Regions";
  };

  const renderFarmer = useCallback(
    ({ item }: { item: VerifiedFarmer }) => (
      <TouchableOpacity
        style={styles.farmerCard}
        onPress={() => router.push(`/(buyer)/farmer/${item.id}`)}
      >
        <View style={styles.farmerHeader}>
          <Image
            source={{
              uri:
                item.user.avatar ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(item.user.fullName)}&background=2D6A4F&color=fff&size=140`,
            }}
            style={styles.farmerAvatar}
          />
          <View style={styles.verifiedBadge}>
            <Ionicons
              name="checkmark-circle"
              size={20}
              color={COLORS.success}
            />
          </View>
        </View>

        <View style={styles.farmerInfo}>
          <Text style={styles.farmerName}>{item.user.fullName}</Text>

          <Text style={styles.farmName}>{item.farmName}</Text>

          <View style={styles.locationRow}>
            <Ionicons
              name="location-outline"
              size={14}
              color={COLORS.gray[500]}
            />
            <Text style={styles.farmerLocation} numberOfLines={1}>
              {item.location}, {item.region}
            </Text>
          </View>

          {item.bio && (
            <Text style={styles.bio} numberOfLines={1}>
              {item.bio}
            </Text>
          )}

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="star" size={14} color={COLORS.accent} />
              <Text style={styles.statText}>
                {item.rating?.toFixed(1) || "New"}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="leaf-outline" size={14} color={COLORS.primary} />
              <Text style={styles.statText}>{item.totalProducts}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons
                name="bag-check-outline"
                size={14}
                color={COLORS.gray[600]}
              />
              <Text style={styles.statText}>{item.totalSales}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.viewButton}
          onPress={() => router.push(`/(buyer)/farmer/${item.id}`)}
        >
          <Text style={styles.viewButtonText}>View</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
        </TouchableOpacity>
      </TouchableOpacity>
    ),
    [],
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingMore}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
  };

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Top Farmers 🌟</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading farmers...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Top Farmers 🌟</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.filtersWrapper}>
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color={COLORS.gray[400]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search farmers by name, farm, or location..."
            placeholderTextColor={COLORS.gray[400]}
            value={searchQuery}
            onChangeText={handleSearchChange}
            returnKeyType="search"
            autoCorrect={false}
            blurOnSubmit={false}
          />
          {searching && (
            <ActivityIndicator
              size="small"
              color={COLORS.primary}
              style={{ marginRight: 8 }}
            />
          )}
          {searchQuery.length > 0 && !searching && (
            <TouchableOpacity onPress={handleClearSearch}>
              <Ionicons
                name="close-circle"
                size={20}
                color={COLORS.gray[400]}
              />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortContainer}
          keyboardShouldPersistTaps="handled"
        >
          {sortOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.sortChip,
                sortBy === option.value && styles.sortChipActive,
              ]}
              onPress={() => setSortBy(option.value)}
            >
              <Ionicons
                name={option.icon as any}
                size={14}
                color={
                  sortBy === option.value ? COLORS.white : COLORS.gray[600]
                }
              />
              <Text
                style={[
                  styles.sortChipText,
                  sortBy === option.value && styles.sortChipTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.regionFilterContainer}>
          <TouchableOpacity
            style={styles.regionFilterButton}
            onPress={() => setShowRegionFilter(!showRegionFilter)}
          >
            <Ionicons name="location" size={16} color={COLORS.primary} />
            <Text style={styles.regionFilterText}>
              {getRegionLabel(selectedRegion)}
            </Text>
            <Ionicons
              name={showRegionFilter ? "chevron-up" : "chevron-down"}
              size={16}
              color={COLORS.gray[500]}
            />
          </TouchableOpacity>

          {selectedRegion !== "" && (
            <TouchableOpacity
              style={styles.clearRegionButton}
              onPress={() => setSelectedRegion("")}
            >
              <Ionicons name="close" size={14} color={COLORS.gray[500]} />
            </TouchableOpacity>
          )}
        </View>
        {showRegionFilter && (
          <View style={styles.regionDropdown}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.regionScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {REGIONS.map((region) => (
                <TouchableOpacity
                  key={region.value}
                  style={[
                    styles.regionChip,
                    selectedRegion === region.value && styles.regionChipActive,
                  ]}
                  onPress={() => {
                    setSelectedRegion(region.value);
                    setShowRegionFilter(false);
                  }}
                >
                  <Text
                    style={[
                      styles.regionChipText,
                      selectedRegion === region.value &&
                        styles.regionChipTextActive,
                    ]}
                  >
                    {region.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <Text style={styles.resultsCount}>
          {total} verified farmer{total !== 1 ? "s" : ""}
          {debouncedSearch ? ` matching "${debouncedSearch}"` : ""}
          {selectedRegion ? ` in ${getRegionLabel(selectedRegion)}` : ""}
        </Text>
      </View>

      <FlatList
        data={farmers}
        keyExtractor={(item) => item.id}
        renderItem={renderFarmer}
        ListFooterComponent={renderFooter}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.3}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="people-outline"
              size={48}
              color={COLORS.gray[300]}
            />
            <Text style={styles.emptyTitle}>No farmers found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || selectedRegion
                ? "Try a different search or filter"
                : "Check back later for verified farmers"}
            </Text>
            {(searchQuery || selectedRegion) && (
              <TouchableOpacity
                style={styles.clearSearchBtn}
                onPress={() => {
                  handleClearSearch();
                  setSelectedRegion("");
                }}
              >
                <Text style={styles.clearSearchText}>Clear Filters</Text>
              </TouchableOpacity>
            )}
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
    backgroundColor: COLORS.background,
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
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },

  filtersWrapper: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    backgroundColor: COLORS.background,
  },

  listContainer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    paddingVertical: 4,
  },

  sortContainer: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
    paddingRight: SPACING.sm,
  },
  sortChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  sortChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  sortChipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  sortChipTextActive: {
    color: COLORS.white,
  },

  regionFilterContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  regionFilterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  regionFilterText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
    fontWeight: "500",
  },
  clearRegionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  regionDropdown: {
    marginBottom: SPACING.md,
  },
  regionScrollContent: {
    gap: SPACING.xs,
    paddingVertical: SPACING.xs,
  },
  regionChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  regionChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  regionChipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  regionChipTextActive: {
    color: COLORS.white,
  },

  resultsCount: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginBottom: SPACING.sm,
  },

  farmerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  farmerHeader: {
    position: "relative",
  },
  farmerAvatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
  },
  verifiedBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: 10,
  },
  farmerInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  farmerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  farmName: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "500",
    marginTop: 1,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    gap: 4,
  },
  farmerLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    flex: 1,
  },
  bio: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontStyle: "italic",
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.sm,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  statText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  statDivider: {
    width: 1,
    height: 12,
    backgroundColor: COLORS.gray[200],
    marginHorizontal: SPACING.sm,
  },
  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.primary + "15",
    borderRadius: BORDER_RADIUS.md,
  },
  viewButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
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
  loadingMore: {
    paddingVertical: SPACING.lg,
    alignItems: "center",
  },

  emptyContainer: {
    alignItems: "center",
    paddingVertical: SPACING.xxl,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[600],
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: SPACING.xs,
    textAlign: "center",
  },
  clearSearchBtn: {
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
  },
  clearSearchText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },
});
