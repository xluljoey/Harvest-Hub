import {
  getMarketplaceProductById,
  MarketplaceProductDetail,
  RelatedProduct,
} from "@/api/products";
import { getProductReviews } from "@/api/review";
import FavoriteButton from "@/components/buyer/FavoriteButton";
import StarRating from "@/components/common/StarRating";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useCartStore } from "@/store/cartStore";
import { GhanaRegion, Product, ProductCategory, ProductUnit } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

const { width } = Dimensions.get("window");

interface ProductReviewItem {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  buyer: {
    user: {
      fullName: string;
      avatar?: string;
    };
  };
}

interface RatingBreakdown {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

interface ProductReviewsData {
  product: {
    id: string;
    name: string;
    averageRating: number;
    totalReviews: number;
  };
  ratingBreakdown: RatingBreakdown;
  reviews: ProductReviewItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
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

function formatReviewDate(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30)
    return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? "s" : ""} ago`;
  if (diffDays < 365)
    return `${Math.floor(diffDays / 30)} month${Math.floor(diffDays / 30) > 1 ? "s" : ""} ago`;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [product, setProduct] = useState<MarketplaceProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"description" | "reviews">(
    "description",
  );
  const scrollY = useRef(new Animated.Value(0)).current;

  const [reviewsData, setReviewsData] = useState<ProductReviewsData | null>(
    null,
  );
  const [reviews, setReviews] = useState<ProductReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [hasMoreReviews, setHasMoreReviews] = useState(false);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);

  const syncAddItem = useCartStore((state) => state.syncAddItem);
  const isAddingToCart = useCartStore((state) => state.isAddingToCart);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      if (viewableItems.length > 0) {
        setActiveImageIndex(viewableItems[0].index ?? 0);
      }
    },
  ).current;

  const fetchProduct = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getMarketplaceProductById(id);
      if (res.success) {
        setProduct(res.data);
      } else {
        setError("Product not found");
      }
    } catch {
      setError("Failed to load product");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchReviews = useCallback(
    async (page: number = 1, append: boolean = false) => {
      if (!id) return;

      if (page === 1) {
        setReviewsLoading(true);
      } else {
        setLoadingMoreReviews(true);
      }

      try {
        const response = await getProductReviews(id, page, 10);
        if (response.success) {
          const data = response.data as ProductReviewsData;
          setReviewsData(data);

          if (append) {
            setReviews((prev) => [...prev, ...data.reviews]);
          } else {
            setReviews(data.reviews);
          }

          setReviewsPage(data.pagination.page);
          setHasMoreReviews(data.pagination.page < data.pagination.totalPages);
        }
      } catch {
      } finally {
        setReviewsLoading(false);
        setLoadingMoreReviews(false);
      }
    },
    [id],
  );

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  useEffect(() => {
    if (id) {
      fetchReviews(1);
    }
  }, [id, fetchReviews]);

  const handleLoadMoreReviews = () => {
    if (!loadingMoreReviews && hasMoreReviews) {
      fetchReviews(reviewsPage + 1, true);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading product...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={64}
            color={COLORS.gray[300]}
          />
          <Text style={styles.errorTitle}>{error ?? "Product not found"}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchProduct}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.goBackBtn}
            onPress={() => router.back()}
          >
            <Text style={styles.goBackBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const farmer = product.farmerProfile;
  const user = farmer?.user;
  const unitDisplay = formatUnit(product.unit);
  const maxOrder = Math.min(product.quantity, 20);
  const isVerified = farmer?.verificationStatus === "VERIFIED";

  const averageRating =
    reviewsData?.product?.averageRating ?? product.averageRating ?? 0;
  const totalReviews =
    reviewsData?.product?.totalReviews ?? product.totalReviews ?? 0;
  const ratingBreakdown = reviewsData?.ratingBreakdown ?? {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out ${product.name} from ${farmer?.farmName ?? "Harvest Hub"} on Harvest Hub! GH₵ ${product.price.toFixed(2)}/${unitDisplay}`,
        title: product.name,
      });
    } catch {}
  };

  const handleAddToCart = async () => {
    if (isAddingToCart) return;

    const productToAdd: Product = {
      id: product.id,
      farmerId: farmer?.id ?? "",
      name: product.name,
      description: product.description ?? "",
      category: (product.category ?? "Other") as ProductCategory,
      price: product.price,
      unit: product.unit as ProductUnit,
      quantity: product.quantity,
      images: product.images,
      isAvailable: product.isAvailable,
      createdAt: new Date(),
      farmer: {
        id: user?.id ?? "",
        username: user?.fullName ?? "",
        phone: "",
        fullName: user?.fullName ?? "",
        role: "farmer" as const,
        avatar: user?.avatar ?? undefined,
        createdAt: new Date(),
        farmName: farmer?.farmName ?? "",
        location: farmer?.location ?? "",
        region: (farmer?.region ?? "GREATER_ACCRA") as GhanaRegion,
        verificationStatus: isVerified ? "verified" : "pending",
        rating: farmer?.rating ?? 0,
        totalSales: farmer?.totalSales ?? 0,
      },
    };

    try {
      await syncAddItem(productToAdd, quantity);
      Toast.show({
        type: "success",
        text1: "Added to Cart",
        text2: `${quantity} × ${product.name} added to your cart`,
        visibilityTime: 2500,
        position: "top",
      });
      setTimeout(() => {
        router.push("/(buyer)/(tabs)/cart");
      }, 800);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not add item to cart";

      Toast.show({
        type: "error",
        text1: "Failed to Add",
        text2: message,
        visibilityTime: 3000,
        position: "top",
      });
    }
  };

  const incrementQuantity = () => {
    if (quantity < maxOrder) setQuantity(quantity + 1);
  };

  const decrementQuantity = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const renderImageItem = ({ item }: { item: string }) => (
    <Image source={{ uri: item }} style={styles.productImage} />
  );

  const images =
    product.images.length > 0
      ? product.images
      : ["https://via.placeholder.com/800x400?text=No+Image"];

  return (
    <View style={styles.container}>
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
      >
        <View style={styles.imageContainer}>
          <FlatList
            data={images}
            renderItem={renderImageItem}
            keyExtractor={(_, index) => index.toString()}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
          />
          <View style={styles.imageIndicators}>
            {images.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.indicator,
                  activeImageIndex === index && styles.indicatorActive,
                ]}
              />
            ))}
          </View>
          <SafeAreaView style={styles.headerButtons} edges={["top"]}>
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
            </TouchableOpacity>
            <View style={styles.headerRightBtns}>
              <TouchableOpacity style={styles.headerBtn} onPress={handleShare}>
                <Ionicons
                  name="share-outline"
                  size={24}
                  color={COLORS.gray[800]}
                />
              </TouchableOpacity>
              <FavoriteButton product={product} variant="detail" size={24} />
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.infoCard}>
          <View style={styles.categoryRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>
                {product.category ?? "Produce"}
              </Text>
            </View>
            <View style={styles.stockBadge}>
              <View
                style={[
                  styles.stockDot,
                  {
                    backgroundColor:
                      product.quantity > 10 ? COLORS.success : COLORS.accent,
                  },
                ]}
              />
              <Text style={styles.stockText}>
                {product.quantity > 10
                  ? "In Stock"
                  : product.quantity > 0
                    ? `Only ${product.quantity} left`
                    : "Out of Stock"}
              </Text>
            </View>
          </View>

          <Text style={styles.productName}>{product.name}</Text>

          {product.subCategory && (
            <Text style={styles.subCategory}>{product.subCategory}</Text>
          )}
          {totalReviews > 0 && (
            <TouchableOpacity
              style={styles.ratingInline}
              onPress={() => setActiveTab("reviews")}
              activeOpacity={0.7}
            >
              <StarRating rating={averageRating} size={16} />
              <Text style={styles.ratingInlineText}>
                {averageRating.toFixed(1)}
              </Text>
              <Text style={styles.ratingInlineCount}>
                ({totalReviews} review{totalReviews !== 1 ? "s" : ""})
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.priceRow}>
            <Text style={styles.price}>
              GH₵ {product.price.toFixed(2)}
              <Text style={styles.priceUnit}>/{unitDisplay}</Text>
            </Text>
          </View>
          <TouchableOpacity
            style={styles.farmerCard}
            onPress={() =>
              router.push(`/(buyer)/farmer/${farmer?.id ?? "unknown"}`)
            }
          >
            {user?.avatar ? (
              <Image
                source={{ uri: user.avatar }}
                style={styles.farmerAvatar}
              />
            ) : (
              <View style={[styles.farmerAvatar, styles.farmerAvatarFallback]}>
                <Text style={styles.farmerAvatarInitial}>
                  {(user?.fullName ?? "F").charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.farmerInfo}>
              <View style={styles.farmerNameRow}>
                <Text style={styles.farmerName}>
                  {farmer?.farmName ?? "Unknown Farm"}
                </Text>
                {isVerified && (
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={COLORS.success}
                  />
                )}
              </View>
              <View style={styles.farmerLocationRow}>
                <Ionicons
                  name="location-outline"
                  size={14}
                  color={COLORS.gray[500]}
                />
                <Text style={styles.farmerLocation}>
                  {farmer?.location ?? "Unknown"}
                </Text>
              </View>
              <View style={styles.farmerRatingRow}>
                <Ionicons name="star" size={12} color={COLORS.accent} />
                <Text style={styles.farmerRating}>
                  {farmer?.rating?.toFixed(1) ?? "0.0"} rating
                </Text>
                {farmer?.totalSales > 0 && (
                  <Text style={styles.farmerSales}>
                    • {farmer.totalSales} sales
                  </Text>
                )}
              </View>
            </View>
            <TouchableOpacity
              style={styles.chatBtn}
              onPress={() =>
                router.push(`/(buyer)/chat/${user?.id ?? "unknown"}`)
              }
            >
              <Ionicons
                name="chatbubble-outline"
                size={20}
                color={COLORS.primary}
              />
            </TouchableOpacity>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={COLORS.gray[400]}
            />
          </TouchableOpacity>

          {farmer?.bio && (
            <View style={styles.bioCard}>
              <Text style={styles.bioText}>{farmer.bio}</Text>
            </View>
          )}

          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === "description" && styles.tabActive,
              ]}
              onPress={() => setActiveTab("description")}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === "description" && styles.tabTextActive,
                ]}
              >
                Details
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === "reviews" && styles.tabActive]}
              onPress={() => setActiveTab("reviews")}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === "reviews" && styles.tabTextActive,
                ]}
              >
                Reviews{totalReviews > 0 ? ` (${totalReviews})` : ""}
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === "description" ? (
            <View style={styles.tabContent}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{product.description}</Text>

              <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>
                Product Info
              </Text>
              <View style={styles.specificationsGrid}>
                <View style={styles.specItem}>
                  <Text style={styles.specLabel}>Category</Text>
                  <Text style={styles.specValue}>
                    {product.category ?? "N/A"}
                  </Text>
                </View>
                {product.subCategory && (
                  <View style={styles.specItem}>
                    <Text style={styles.specLabel}>Sub Category</Text>
                    <Text style={styles.specValue}>{product.subCategory}</Text>
                  </View>
                )}
                <View style={styles.specItem}>
                  <Text style={styles.specLabel}>Unit</Text>
                  <Text style={styles.specValue}>{unitDisplay}</Text>
                </View>
                <View style={styles.specItem}>
                  <Text style={styles.specLabel}>Available Quantity</Text>
                  <Text style={styles.specValue}>{product.quantity}</Text>
                </View>
                <View style={styles.specItem}>
                  <Text style={styles.specLabel}>Region</Text>
                  <Text style={styles.specValue}>
                    {farmer?.region?.replace(/_/g, " ") ?? "N/A"}
                  </Text>
                </View>
                <View style={[styles.specItem, { borderBottomWidth: 0 }]}>
                  <Text style={styles.specLabel}>Farm</Text>
                  <Text style={styles.specValue}>
                    {farmer?.farmName ?? "N/A"}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.tabContent}>
              <View style={styles.reviewsSummary}>
                <View style={styles.reviewsOverallSection}>
                  <Text style={styles.overallRating}>
                    {averageRating.toFixed(1)}
                  </Text>
                  <StarRating rating={averageRating} size={18} />
                  <Text style={styles.totalReviewsText}>
                    {totalReviews} review{totalReviews !== 1 ? "s" : ""}
                  </Text>
                </View>

                <View style={styles.ratingBreakdown}>
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count =
                      ratingBreakdown[star as keyof RatingBreakdown] ?? 0;
                    const percentage =
                      totalReviews > 0 ? (count / totalReviews) * 100 : 0;

                    return (
                      <View key={star} style={styles.breakdownRow}>
                        <Text style={styles.breakdownStar}>{star}</Text>
                        <Ionicons name="star" size={10} color="#F59E0B" />
                        <View style={styles.breakdownBarBg}>
                          <View
                            style={[
                              styles.breakdownBarFill,
                              { width: `${percentage}%` },
                            ]}
                          />
                        </View>
                        <Text style={styles.breakdownCount}>{count}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>

              {reviewsLoading && reviews.length === 0 && (
                <View style={styles.reviewsLoadingContainer}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.reviewsLoadingText}>
                    Loading reviews...
                  </Text>
                </View>
              )}
              {!reviewsLoading && reviews.length === 0 && (
                <View style={styles.noReviewsContainer}>
                  <Ionicons
                    name="chatbubble-outline"
                    size={40}
                    color={COLORS.gray[300]}
                  />
                  <Text style={styles.noReviewsTitle}>No reviews yet</Text>
                  <Text style={styles.noReviewsSubtitle}>
                    Be the first to review this product after purchasing it.
                  </Text>
                </View>
              )}
              {reviews.map((review) => (
                <View key={review.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    {review.buyer.user.avatar ? (
                      <Image
                        source={{ uri: review.buyer.user.avatar }}
                        style={styles.reviewAvatar}
                      />
                    ) : (
                      <View
                        style={[
                          styles.reviewAvatar,
                          styles.reviewAvatarFallback,
                        ]}
                      >
                        <Text style={styles.reviewAvatarInitial}>
                          {review.buyer.user.fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View style={styles.reviewUserInfo}>
                      <Text style={styles.reviewUser}>
                        {review.buyer.user.fullName}
                      </Text>
                      <View style={styles.reviewMeta}>
                        <StarRating rating={review.rating} size={12} />
                        <Text style={styles.reviewDate}>
                          {formatReviewDate(review.createdAt)}
                        </Text>
                      </View>
                    </View>
                  </View>
                  {review.comment && (
                    <Text style={styles.reviewComment}>{review.comment}</Text>
                  )}
                </View>
              ))}

              {hasMoreReviews && (
                <TouchableOpacity
                  style={styles.loadMoreBtn}
                  onPress={handleLoadMoreReviews}
                  disabled={loadingMoreReviews}
                  activeOpacity={0.7}
                >
                  {loadingMoreReviews ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <>
                      <Text style={styles.loadMoreText}>Load more reviews</Text>
                      <Ionicons
                        name="chevron-down"
                        size={16}
                        color={COLORS.primary}
                      />
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          )}

          {product.relatedProducts && product.relatedProducts.length > 0 && (
            <View style={styles.relatedSection}>
              <Text style={styles.sectionTitle}>You May Also Like</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.relatedScroll}
              >
                {product.relatedProducts.map((item: RelatedProduct) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.relatedCard}
                    onPress={() => router.push(`/(buyer)/product/${item.id}`)}
                  >
                    <Image
                      source={{
                        uri:
                          item.images?.[0] ?? "https://via.placeholder.com/400",
                      }}
                      style={styles.relatedImage}
                    />
                    <View style={styles.relatedInfo}>
                      <Text style={styles.relatedName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {item.category && (
                        <Text style={styles.relatedCategory}>
                          {item.category}
                        </Text>
                      )}
                      <Text style={styles.relatedPrice}>
                        GH₵ {item.price.toFixed(2)}
                        <Text style={styles.relatedUnit}>
                          /{formatUnit(item.unit)}
                        </Text>
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={{ height: 140 }} />
      </Animated.ScrollView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomBarInner}>
          <View
            style={[
              styles.quantityContainer,
              isAddingToCart && styles.quantityContainerDisabled,
            ]}
          >
            <TouchableOpacity
              style={[
                styles.quantityBtn,
                (quantity <= 1 || isAddingToCart) && styles.quantityBtnDisabled,
              ]}
              onPress={decrementQuantity}
              disabled={quantity <= 1 || isAddingToCart}
            >
              <Ionicons
                name="remove"
                size={20}
                color={
                  quantity <= 1 || isAddingToCart
                    ? COLORS.gray[300]
                    : COLORS.primary
                }
              />
            </TouchableOpacity>
            <View style={styles.quantityDisplay}>
              <Text style={styles.quantityText}>{quantity}</Text>
              <Text style={styles.quantityUnit}>{unitDisplay}</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.quantityBtn,
                (quantity >= maxOrder || isAddingToCart) &&
                  styles.quantityBtnDisabled,
              ]}
              onPress={incrementQuantity}
              disabled={quantity >= maxOrder || isAddingToCart}
            >
              <Ionicons
                name="add"
                size={20}
                color={
                  quantity >= maxOrder || isAddingToCart
                    ? COLORS.gray[300]
                    : COLORS.primary
                }
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.addToCartBtn,
              (product.quantity <= 0 || isAddingToCart) &&
                styles.addToCartBtnDisabled,
            ]}
            onPress={handleAddToCart}
            disabled={product.quantity <= 0 || isAddingToCart}
            activeOpacity={0.8}
          >
            <View style={styles.cartIconWrapper}>
              {isAddingToCart ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Ionicons name="cart" size={20} color={COLORS.white} />
              )}
            </View>
            <View style={styles.cartTextWrapper}>
              <Text style={styles.addToCartLabel}>
                {isAddingToCart
                  ? "Adding..."
                  : product.quantity <= 0
                    ? "Out of Stock"
                    : "Add to Cart"}
              </Text>
              {product.quantity > 0 && !isAddingToCart && (
                <Text style={styles.addToCartPrice}>
                  GH₵ {(product.price * quantity).toFixed(2)}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
  },
  errorTitle: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[600],
    textAlign: "center",
  },
  retryBtn: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
  },
  retryBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  goBackBtn: {
    marginTop: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  goBackBtnText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },

  imageContainer: {
    position: "relative",
    height: 350,
    backgroundColor: COLORS.gray[100],
  },
  productImage: {
    width: width,
    height: 350,
    resizeMode: "cover",
  },
  imageIndicators: {
    position: "absolute",
    bottom: SPACING.md + 24,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  indicatorActive: {
    width: 24,
    backgroundColor: COLORS.white,
  },
  headerButtons: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  headerRightBtns: {
    flexDirection: "row",
    gap: SPACING.sm,
  },

  infoCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    marginTop: -24,
    padding: SPACING.lg,
    paddingTop: SPACING.xl,
  },
  categoryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryBadge: {
    backgroundColor: COLORS.primary + "15",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  categoryText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.primary,
    textTransform: "uppercase",
  },
  stockBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stockDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stockText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
  },
  productName: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginTop: SPACING.md,
  },
  subCategory: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 4,
  },

  ratingInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: SPACING.sm,
  },
  ratingInlineText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  ratingInlineCount: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },

  priceRow: {
    marginTop: SPACING.md,
  },
  price: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.primary,
  },
  priceUnit: {
    fontSize: FONTS.sizes.md,
    fontWeight: "400",
    color: COLORS.gray[500],
  },

  farmerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.lg,
  },
  farmerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  farmerAvatarFallback: {
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  farmerAvatarInitial: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.primary,
  },
  farmerInfo: {
    flex: 1,
    marginLeft: SPACING.md,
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
  farmerLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    gap: 2,
  },
  farmerLocation: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  farmerRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    gap: 2,
  },
  farmerRating: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
  },
  farmerSales: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
  },
  chatBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.sm,
  },
  bioCard: {
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.sm,
  },
  bioText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
    fontStyle: "italic",
  },

  tabContainer: {
    flexDirection: "row",
    marginTop: SPACING.lg,
    backgroundColor: COLORS.gray[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: "center",
    borderRadius: BORDER_RADIUS.md,
  },
  tabActive: {
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
  },
  tabText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[500],
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  tabContent: {
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },
  description: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[600],
    lineHeight: 24,
  },
  specificationsGrid: {
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  specItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  specLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  specValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },

  reviewsSummary: {
    flexDirection: "row",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    gap: SPACING.lg,
  },
  reviewsOverallSection: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 80,
  },
  overallRating: {
    fontSize: 32,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  totalReviewsText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 4,
  },
  ratingBreakdown: {
    flex: 1,
    gap: 4,
  },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  breakdownStar: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.gray[600],
    width: 12,
    textAlign: "center",
  },
  breakdownBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.gray[200],
    borderRadius: 3,
    overflow: "hidden",
  },
  breakdownBarFill: {
    height: "100%",
    backgroundColor: "#F59E0B",
    borderRadius: 3,
  },
  breakdownCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    width: 20,
    textAlign: "right",
  },

  reviewCard: {
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  reviewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  reviewAvatarFallback: {
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewAvatarInitial: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.primary,
  },
  reviewUserInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  reviewUser: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  reviewMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginTop: 2,
  },
  reviewDate: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
  },
  reviewComment: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },

  reviewsLoadingContainer: {
    alignItems: "center",
    paddingVertical: SPACING.xl,
    gap: SPACING.sm,
  },
  reviewsLoadingText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
  },
  noReviewsContainer: {
    alignItems: "center",
    paddingVertical: SPACING.xl,
    gap: SPACING.sm,
  },
  noReviewsTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  noReviewsSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    textAlign: "center",
    lineHeight: 20,
  },

  loadMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.sm,
  },
  loadMoreText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.primary,
  },

  relatedSection: {
    marginTop: SPACING.xl,
  },
  relatedScroll: {
    gap: SPACING.sm,
  },
  relatedCard: {
    width: 140,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    overflow: "hidden",
  },
  relatedImage: {
    width: "100%",
    height: 100,
  },
  relatedInfo: {
    padding: SPACING.sm,
  },
  relatedName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  relatedCategory: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  relatedPrice: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: SPACING.xs,
  },
  relatedUnit: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "400",
    color: COLORS.gray[500],
  },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },
  bottomBarInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
  },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    padding: 4,
  },
  quantityContainerDisabled: {
    opacity: 0.5,
  },
  quantityBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  quantityBtnDisabled: {
    backgroundColor: COLORS.gray[50],
    elevation: 0,
    shadowOpacity: 0,
  },
  quantityDisplay: {
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
    minWidth: 44,
  },
  quantityText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  quantityUnit: {
    fontSize: 10,
    color: COLORS.gray[400],
    marginTop: -2,
  },
  addToCartBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    ...SHADOWS.md,
  },
  addToCartBtnDisabled: {
    backgroundColor: COLORS.gray[300],
  },
  cartIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  cartTextWrapper: {
    flex: 1,
  },
  addToCartLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
  addToCartPrice: {
    fontSize: FONTS.sizes.sm,
    color: "rgba(255,255,255,0.8)",
    marginTop: 1,
  },
});
