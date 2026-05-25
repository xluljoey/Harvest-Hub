/* eslint-disable @typescript-eslint/no-unused-vars */
import { getMyFarmerReviews } from "@/api/review";
import StarRating from "@/components/common/StarRating";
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

interface ReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  buyerName: string | null;
  buyerAvatar: string | null;
  productName: string | null;
  productImage: string | null;
  orderId: string;
}
interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  distribution: Record<number, number>;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function FarmerReviewsScreen() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchReviews = useCallback(async (page = 1, isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else if (page === 1) setLoading(true);
      else setLoadingMore(true);

      const response = await getMyFarmerReviews(page, 15);

      if (response.success) {
        if (page === 1) {
          setReviews(response.data.reviews);
        } else {
          setReviews((prev) => [...prev, ...response.data.reviews]);
        }
        setStats(response.data.stats);
        setPagination(response.data.pagination);
      }
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const onRefresh = () => fetchReviews(1, true);

  const onEndReached = () => {
    if (!loadingMore && pagination && pagination.page < pagination.totalPages) {
      fetchReviews(pagination.page + 1);
    }
  };

  const renderStatsCard = () => {
    if (!stats) return null;

    const maxCount = Math.max(...Object.values(stats.distribution), 1);

    return (
      <View style={styles.statsCard}>
        <View style={styles.statsOverview}>
          <View style={styles.statsMain}>
            <Text style={styles.statsAverage}>
              {stats.averageRating.toFixed(1)}
            </Text>
            <StarRating rating={stats.averageRating} size={20} />
            <Text style={styles.statsTotal}>
              {stats.totalReviews} review{stats.totalReviews !== 1 ? "s" : ""}
            </Text>
          </View>

          <View style={styles.statsDistribution}>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.distribution[star] || 0;
              const percentage =
                stats.totalReviews > 0 ? (count / stats.totalReviews) * 100 : 0;

              return (
                <View key={star} style={styles.distributionRow}>
                  <Text style={styles.distributionStar}>{star}</Text>
                  <Ionicons name="star" size={12} color="#F59E0B" />
                  <View style={styles.distributionBarBg}>
                    <View
                      style={[
                        styles.distributionBarFill,
                        { width: `${percentage}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.distributionCount}>{count}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const renderReview = ({ item }: { item: ReviewItem }) => {
    const buyerName = item.buyerName || "Unknown Buyer";
    const productName = item.productName || "Unknown Product";

    return (
      <View style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <View style={styles.reviewerInfo}>
            {item.buyerAvatar ? (
              <Image
                source={{ uri: item.buyerAvatar }}
                style={styles.reviewerAvatar}
              />
            ) : (
              <View style={styles.reviewerAvatarPlaceholder}>
                <Text style={styles.reviewerAvatarText}>
                  {buyerName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.reviewerName}>{buyerName}</Text>
              <Text style={styles.reviewDate}>
                {formatDate(item.createdAt)}
              </Text>
            </View>
          </View>
          <StarRating rating={item.rating} size={14} />
        </View>

        {item.comment && (
          <Text style={styles.reviewComment}>&ldquo;{item.comment}&rdquo;</Text>
        )}

        <View style={styles.reviewProduct}>
          {item.productImage && (
            <Image
              source={{ uri: item.productImage }}
              style={styles.reviewProductImage}
            />
          )}
          <Text style={styles.reviewProductName} numberOfLines={1}>
            {productName}
          </Text>
        </View>
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Ionicons name="star-outline" size={48} color={COLORS.gray[300]} />
      </View>
      <Text style={styles.emptyTitle}>No Reviews Yet</Text>
      <Text style={styles.emptySubtitle}>
        Reviews from buyers will appear here once they rate your products.
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reviews & Ratings</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading reviews...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reviews & Ratings</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={reviews}
        keyExtractor={(item) => item.id}
        renderItem={renderReview}
        ListHeaderComponent={renderStatsCard}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
          />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : null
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
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[50],
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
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
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
    flexGrow: 1,
  },

  statsCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  statsOverview: {
    flexDirection: "row",
    gap: SPACING.lg,
  },
  statsMain: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 80,
  },
  statsAverage: {
    fontSize: 36,
    fontWeight: "900",
    color: COLORS.gray[800],
  },
  statsTotal: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: SPACING.xs,
  },
  statsDistribution: {
    flex: 1,
    gap: 6,
  },
  distributionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  distributionStar: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.gray[600],
    width: 12,
    textAlign: "center",
  },
  distributionBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.gray[100],
    borderRadius: 4,
    overflow: "hidden",
  },
  distributionBarFill: {
    height: "100%",
    backgroundColor: "#F59E0B",
    borderRadius: 4,
  },
  distributionCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    width: 24,
    textAlign: "right",
  },

  reviewCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  reviewerInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    flex: 1,
  },
  reviewerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  reviewerAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewerAvatarText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.primary,
  },
  reviewerName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  reviewDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  reviewComment: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontStyle: "italic",
    marginTop: SPACING.sm,
    lineHeight: 20,
  },
  reviewProduct: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  reviewProductImage: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.gray[100],
  },
  reviewProductName: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "600",
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: SPACING.xxl * 2,
  },
  emptyIcon: {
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
    fontWeight: "700",
    color: COLORS.gray[600],
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
    textAlign: "center",
    paddingHorizontal: SPACING.xl,
    lineHeight: 22,
  },
  loadingMore: {
    paddingVertical: SPACING.lg,
    alignItems: "center",
  },
});
