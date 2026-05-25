import { getRiderById } from "@/api/rider";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

interface RiderDetail {
  id: string;
  vehicleType: string;
  vehicleNumber: string;
  licenseNumber: string;
  location: string;
  region: string;
  isAvailable: boolean;
  rating: number;
  totalDeliveries: number;
  verificationStatus: string;
  riderImages?: string[];
  bio?: string | null;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    username?: string;
    avatar: string | null;
    phone?: string;
    createdAt: string;
  };
}

function getMemberSince(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function getDefaultAvatar(name: string): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2D6A4F&color=fff&size=200`;
}

function getVehicleIcon(vehicleType: string): string {
  switch (vehicleType?.toLowerCase()) {
    case "motorcycle":
      return "bicycle";
    case "bicycle":
      return "bicycle";
    case "car":
      return "car";
    case "van":
      return "bus";
    case "truck":
      return "bus";
    default:
      return "car";
  }
}

function getVehicleCover(vehicleType: string): string {
  switch (vehicleType?.toLowerCase()) {
    case "motorcycle":
      return "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800";
    case "bicycle":
      return "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800";
    case "car":
      return "https://images.unsplash.com/photo-1449965408869-ecd309d45e5e?w=800";
    default:
      return "https://images.unsplash.com/photo-1519003722824-194d4455a60c?w=800";
  }
}

export default function RiderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [rider, setRider] = useState<RiderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRider = useCallback(async () => {
    if (!id) return;

    try {
      setError(null);
      const response = await getRiderById(id);
      const data = response.data ?? response;
      setRider(data);
    } catch (err: any) {
      console.error("Failed to fetch rider:", err);
      const message =
        err.response?.data?.message ||
        err.message ||
        "Failed to load rider details";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchRider();
  }, [fetchRider]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchRider();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingHeader}>
          <TouchableOpacity
            style={styles.backButtonSimple}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading rider details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !rider) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingHeader}>
          <TouchableOpacity
            style={styles.backButtonSimple}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <View style={styles.errorIconContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={48}
              color={COLORS.error}
            />
          </View>
          <Text style={styles.errorTitle}>Rider Not Found</Text>
          <Text style={styles.errorMessage}>
            {error || "This rider profile could not be loaded."}
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchRider}>
            <Ionicons name="refresh" size={18} color={COLORS.white} />
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.goBackButton}
            onPress={() => router.back()}
          >
            <Text style={styles.goBackText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const coverImage =
    rider.riderImages && rider.riderImages.length > 0
      ? rider.riderImages[0]
      : getVehicleCover(rider.vehicleType);
  const avatarUri = rider.user.avatar || getDefaultAvatar(rider.user.fullName);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.coverContainer}>
          <Image source={{ uri: coverImage }} style={styles.coverImage} />
          <View style={styles.coverOverlay} />

          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <View style={styles.headerRightButtons}>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="share-outline" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
            {rider.verificationStatus === "VERIFIED" && (
              <View style={styles.verifiedBadge}>
                <Ionicons
                  name="checkmark-circle"
                  size={24}
                  color={COLORS.success}
                />
              </View>
            )}
            <View
              style={[
                styles.availabilityDotAvatar,
                {
                  backgroundColor: rider.isAvailable
                    ? COLORS.success
                    : COLORS.gray[400],
                },
              ]}
            />
          </View>

          <Text style={styles.riderName}>{rider.user.fullName}</Text>

          <View
            style={[
              styles.availabilityBadgeLarge,
              {
                backgroundColor: rider.isAvailable
                  ? COLORS.success + "15"
                  : COLORS.gray[100],
              },
            ]}
          >
            <View
              style={[
                styles.availabilityDotSmall,
                {
                  backgroundColor: rider.isAvailable
                    ? COLORS.success
                    : COLORS.gray[400],
                },
              ]}
            />
            <Text
              style={[
                styles.availabilityBadgeText,
                {
                  color: rider.isAvailable ? COLORS.success : COLORS.gray[500],
                },
              ]}
            >
              {rider.isAvailable ? "Available for Delivery" : "Currently Busy"}
            </Text>
          </View>

          <View style={styles.vehicleInfoRow}>
            <Ionicons
              name={getVehicleIcon(rider.vehicleType) as any}
              size={16}
              color={COLORS.primary}
            />
            <Text style={styles.vehicleTypeLabel}>{rider.vehicleType}</Text>
            <Text style={styles.vehicleNumberLabel}>
              • {rider.vehicleNumber}
            </Text>
          </View>

          <View style={styles.locationRow}>
            <Ionicons
              name="location-outline"
              size={16}
              color={COLORS.gray[500]}
            />
            <Text style={styles.location}>
              {rider.location}, {rider.region}
            </Text>
          </View>

          <View style={styles.ratingRow}>
            <View style={styles.ratingStars}>
              {[...Array(5)].map((_, index) => (
                <Ionicons
                  key={index}
                  name={
                    index < Math.floor(rider.rating || 0)
                      ? "star"
                      : index < Math.ceil(rider.rating || 0)
                        ? "star-half"
                        : "star-outline"
                  }
                  size={16}
                  color={COLORS.accent}
                />
              ))}
            </View>
            <Text style={styles.ratingText}>
              {rider.rating?.toFixed(1) || "New"}
            </Text>
          </View>

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{rider.totalDeliveries}</Text>
              <Text style={styles.statLabel}>Deliveries</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {rider.rating?.toFixed(1) || "New"}
              </Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {getMemberSince(rider.user.createdAt)}
              </Text>
              <Text style={styles.statLabel}>Joined</Text>
            </View>
          </View>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.messageButton}
              onPress={() => router.push(`/(farmer)/chat/${rider.user.id}`)}
            >
              <Ionicons
                name="chatbubble-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.messageButtonText}>Message</Text>
            </TouchableOpacity>

            {rider.user.phone && (
              <TouchableOpacity
                style={styles.callButton}
                onPress={async () => {
                  const phoneUrl = `tel:${rider.user.phone}`;
                  const canOpen = await Linking.canOpenURL(phoneUrl);
                  if (canOpen) {
                    Linking.openURL(phoneUrl);
                  } else {
                    Alert.alert(
                      "Cannot Make Call",
                      `Phone number: ${rider.user.phone}`,
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Copy Number",
                          onPress: () => {},
                        },
                      ],
                    );
                  }
                }}
              >
                <Ionicons name="call-outline" size={20} color={COLORS.white} />
                <Text style={styles.callButtonText}>Call</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.detailsContainer}>
          {rider.bio ? (
            <View style={styles.detailCard}>
              <View style={styles.detailCardHeader}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.detailCardTitle}>About the Rider</Text>
              </View>
              <Text style={styles.bioText}>{rider.bio}</Text>
            </View>
          ) : null}

          <View style={styles.detailCard}>
            <View style={styles.detailCardHeader}>
              <Ionicons name="car-outline" size={18} color={COLORS.primary} />
              <Text style={styles.detailCardTitle}>Vehicle Details</Text>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name={getVehicleIcon(rider.vehicleType) as any}
                size={16}
                color={COLORS.gray[500]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Vehicle Type</Text>
                <Text style={styles.detailValue}>{rider.vehicleType}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="card-outline"
                size={16}
                color={COLORS.gray[500]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Vehicle Number</Text>
                <Text style={styles.detailValue}>{rider.vehicleNumber}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="document-text-outline"
                size={16}
                color={COLORS.gray[500]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>License Number</Text>
                <Text style={styles.detailValue}>{rider.licenseNumber}</Text>
              </View>
            </View>
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailCardHeader}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.detailCardTitle}>Rider Information</Text>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="location-outline"
                size={16}
                color={COLORS.gray[500]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Operating Area</Text>
                <Text style={styles.detailValue}>
                  {rider.location}, {rider.region}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="calendar-outline"
                size={16}
                color={COLORS.gray[500]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Member Since</Text>
                <Text style={styles.detailValue}>
                  {getMemberSince(rider.user.createdAt)}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="shield-checkmark-outline"
                size={16}
                color={COLORS.success}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Verification</Text>
                <Text style={[styles.detailValue, { color: COLORS.success }]}>
                  Verified Rider ✓
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="radio-button-on"
                size={16}
                color={rider.isAvailable ? COLORS.success : COLORS.gray[400]}
              />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Current Status</Text>
                <Text
                  style={[
                    styles.detailValue,
                    {
                      color: rider.isAvailable
                        ? COLORS.success
                        : COLORS.gray[500],
                    },
                  ]}
                >
                  {rider.isAvailable
                    ? "Available for Delivery"
                    : "Currently Busy"}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.detailCard}>
            <View style={styles.detailCardHeader}>
              <Ionicons
                name="stats-chart-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.detailCardTitle}>Performance</Text>
            </View>

            <View style={styles.performanceGrid}>
              <View style={styles.performanceItem}>
                <View
                  style={[
                    styles.performanceIcon,
                    { backgroundColor: COLORS.primary + "15" },
                  ]}
                >
                  <Ionicons name="bicycle" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.performanceValue}>
                  {rider.totalDeliveries}
                </Text>
                <Text style={styles.performanceLabel}>Deliveries</Text>
              </View>

              <View style={styles.performanceItem}>
                <View
                  style={[
                    styles.performanceIcon,
                    { backgroundColor: COLORS.accent + "15" },
                  ]}
                >
                  <Ionicons name="star" size={20} color={COLORS.accent} />
                </View>
                <Text style={styles.performanceValue}>
                  {rider.rating?.toFixed(1) || "New"}
                </Text>
                <Text style={styles.performanceLabel}>Rating</Text>
              </View>

              <View style={styles.performanceItem}>
                <View
                  style={[
                    styles.performanceIcon,
                    { backgroundColor: COLORS.success + "15" },
                  ]}
                >
                  <Ionicons
                    name="checkmark-done"
                    size={20}
                    color={COLORS.success}
                  />
                </View>
                <Text style={styles.performanceValue}>
                  {rider.verificationStatus === "VERIFIED" ? "Yes" : "No"}
                </Text>
                <Text style={styles.performanceLabel}>Verified</Text>
              </View>
            </View>
          </View>

          {rider.riderImages && rider.riderImages.length > 0 && (
            <View style={styles.detailCard}>
              <View style={styles.detailCardHeader}>
                <Ionicons
                  name="images-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.detailCardTitle}>
                  Photos ({rider.riderImages.length})
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.riderImagesScroll}
              >
                {rider.riderImages.map((img, idx) => (
                  <Image
                    key={idx}
                    source={{ uri: img }}
                    style={styles.riderImageThumbnail}
                  />
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  loadingHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backButtonSimple: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.error + "10",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  errorTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.xs,
  },
  errorMessage: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.lg,
  },
  retryButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  goBackButton: {
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  goBackText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
    fontWeight: "600",
  },

  coverContainer: {
    position: "relative",
    height: 200,
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  headerButtons: {
    position: "absolute",
    top: 50,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerRightButtons: {
    flexDirection: "row",
    gap: SPACING.sm,
  },

  profileCard: {
    backgroundColor: COLORS.white,
    marginTop: -50,
    marginHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    alignItems: "center",
    ...SHADOWS.md,
  },
  avatarContainer: {
    position: "relative",
    marginTop: -60,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: COLORS.white,
  },
  verifiedBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: 12,
  },
  availabilityDotAvatar: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: COLORS.white,
  },
  riderName: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  availabilityBadgeLarge: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  availabilityDotSmall: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  availabilityBadgeText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
  },
  vehicleInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.sm,
    gap: 4,
  },
  vehicleTypeLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  vehicleNumberLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.xs,
    gap: 4,
  },
  location: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.sm,
    gap: SPACING.xs,
  },
  ratingStars: {
    flexDirection: "row",
  },
  ratingText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.lg,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    textAlign: "center",
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.gray[200],
  },
  actionButtons: {
    flexDirection: "row",
    marginTop: SPACING.lg,
    gap: SPACING.md,
    width: "100%",
  },
  messageButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    gap: SPACING.xs,
  },
  messageButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },
  callButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary,
    gap: SPACING.xs,
  },
  callButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },

  detailsContainer: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.lg,
  },
  detailCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  detailCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  detailCardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  bioText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[600],
    lineHeight: 22,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    fontWeight: "500",
    marginTop: 2,
  },

  performanceGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  performanceItem: {
    alignItems: "center",
  },
  performanceIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  performanceValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  performanceLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  riderImagesScroll: {
    gap: SPACING.sm,
  },
  riderImageThumbnail: {
    width: 140,
    height: 100,
    borderRadius: BORDER_RADIUS.lg,
  },
});
