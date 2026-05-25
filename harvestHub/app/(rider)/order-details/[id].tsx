/* eslint-disable react-hooks/exhaustive-deps */

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useRiderStore } from "@/store/riderStore";
import { Delivery, DeliveryStatus } from "@/types";

const getStatusConfig = (status: DeliveryStatus) => {
  switch (status) {
    case "DELIVERED":
      return {
        label: "Delivered",
        color: COLORS.success,
        bgColor: COLORS.success + "15",
        icon: "checkmark-done-circle" as const,
        gradient: [COLORS.success, COLORS.success + "CC"] as const,
      };
    case "CANCELLED":
      return {
        label: "Cancelled",
        color: COLORS.error,
        bgColor: COLORS.error + "15",
        icon: "close-circle" as const,
        gradient: [COLORS.error, COLORS.error + "CC"] as const,
      };
    default:
      return {
        label: status,
        color: COLORS.gray[500],
        bgColor: COLORS.gray[100],
        icon: "help-circle" as const,
        gradient: [COLORS.gray[500], COLORS.gray[400]] as const,
      };
  }
};

const formatDate = (date: Date | string): string => {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatTime = (date: Date | string): string => {
  const d = new Date(date);
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

const formatDateTime = (date: Date | string): string => {
  return `${formatDate(date)} at ${formatTime(date)}`;
};

const formatDuration = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
};

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { completedDeliveries, cancelledDeliveries } = useRiderStore();
  const [order, setOrder] = useState<Delivery | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadOrderDetails();
  }, [id]);

  const loadOrderDetails = async () => {
    setIsLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 500));

      let foundOrder = completedDeliveries.find((d) => d.id === id);
      if (!foundOrder) {
        foundOrder = cancelledDeliveries.find((d) => d.id === id);
      }

      setOrder(foundOrder || null);
    } catch (error) {
      console.error("Error loading order details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  const handleOpenMaps = (address: string) => {
    const encodedAddress = encodeURIComponent(address);
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`,
    );
  };

  const handleContactSupport = () => {
    router.push("/(rider)/chat/3" as any);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.secondary} />
          <Text style={styles.loadingText}>Loading order details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Details</Text>
          <View style={styles.headerPlaceholder} />
        </View>
        <View style={styles.errorContainer}>
          <Ionicons
            name="document-text-outline"
            size={64}
            color={COLORS.gray[300]}
          />
          <Text style={styles.errorTitle}>Order Not Found</Text>
          <Text style={styles.errorText}>
            This order may have been removed or doesn&apos;t exist.
          </Text>
          <TouchableOpacity
            style={styles.backButtonLarge}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusConfig = getStatusConfig(order.status);

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Details</Text>
        <TouchableOpacity style={styles.shareButton} onPress={() => {}}>
          <Ionicons name="share-outline" size={22} color={COLORS.gray[600]} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={statusConfig.gradient}
          style={styles.statusBanner}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.statusIconContainer}>
            <Ionicons name={statusConfig.icon} size={48} color={COLORS.white} />
          </View>
          <Text style={styles.statusLabel}>{statusConfig.label}</Text>
          <Text style={styles.orderNumber}>{order.orderNumber}</Text>
          <Text style={styles.orderDate}>
            {formatDateTime(order.createdAt)}
          </Text>
        </LinearGradient>

        {order.status === "DELIVERED" && order.riderRating && (
          <View style={styles.ratingCard}>
            <View style={styles.ratingHeader}>
              <Text style={styles.ratingTitle}>Customer Rating</Text>
              <View style={styles.ratingStars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name={star <= order.riderRating! ? "star" : "star-outline"}
                    size={24}
                    color={COLORS.warning}
                  />
                ))}
              </View>
            </View>
            {order.riderReview && (
              <View style={styles.reviewContainer}>
                <Ionicons
                  name="chatbubble-outline"
                  size={18}
                  color={COLORS.gray[500]}
                />
                <Text style={styles.reviewText}>
                  &qout;{order.riderReview}&qout;
                </Text>
              </View>
            )}
          </View>
        )}
        {order.status === "CANCELLED" && order.cancellationReason && (
          <View style={styles.cancellationCard}>
            <View style={styles.cancellationHeader}>
              <Ionicons
                name="information-circle"
                size={24}
                color={COLORS.error}
              />
              <Text style={styles.cancellationTitle}>Cancellation Reason</Text>
            </View>
            <Text style={styles.cancellationText}>
              {order.cancellationReason}
            </Text>
            {order.cancelledAt && (
              <Text style={styles.cancellationDate}>
                Cancelled on {formatDateTime(order.cancelledAt)}
              </Text>
            )}
          </View>
        )}

        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <View
              style={[
                styles.statIcon,
                { backgroundColor: COLORS.primary + "15" },
              ]}
            >
              <Ionicons name="navigate" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.statValue}>{order.distance} km</Text>
            <Text style={styles.statLabel}>Distance</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <View
              style={[
                styles.statIcon,
                { backgroundColor: COLORS.secondary + "15" },
              ]}
            >
              <Ionicons name="time" size={20} color={COLORS.secondary} />
            </View>
            <Text style={styles.statValue}>
              {order.actualTime
                ? formatDuration(order.actualTime)
                : formatDuration(order.estimatedTime)}
            </Text>
            <Text style={styles.statLabel}>
              {order.actualTime ? "Actual Time" : "Est. Time"}
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <View
              style={[
                styles.statIcon,
                { backgroundColor: COLORS.success + "15" },
              ]}
            >
              <Ionicons name="cash" size={20} color={COLORS.success} />
            </View>
           
          </View>
        </View>
        <View style={styles.timelineCard}>
          <Text style={styles.cardTitle}>Delivery Timeline</Text>

          <View style={styles.timelineContainer}>
            <View style={styles.timelineItem}>
              <View style={styles.timelineIconContainer}>
                <View
                  style={[styles.timelineDot, styles.timelineDotCompleted]}
                />
                <View style={styles.timelineLine} />
              </View>
              <View style={styles.timelineContent}>
                <Text style={styles.timelineLabel}>Order Created</Text>
                <Text style={styles.timelineTime}>
                  {formatDateTime(order.createdAt)}
                </Text>
              </View>
            </View>
            {order.acceptedAt && (
              <View style={styles.timelineItem}>
                <View style={styles.timelineIconContainer}>
                  <View
                    style={[styles.timelineDot, styles.timelineDotCompleted]}
                  />
                  <View style={styles.timelineLine} />
                </View>
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>Order Accepted</Text>
                  <Text style={styles.timelineTime}>
                    {formatDateTime(order.acceptedAt)}
                  </Text>
                </View>
              </View>
            )}

            {order.pickedUpAt && (
              <View style={styles.timelineItem}>
                <View style={styles.timelineIconContainer}>
                  <View
                    style={[styles.timelineDot, styles.timelineDotCompleted]}
                  />
                  <View style={styles.timelineLine} />
                </View>
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineLabel}>Picked Up</Text>
                  <Text style={styles.timelineTime}>
                    {formatDateTime(order.pickedUpAt)}
                  </Text>
                </View>
              </View>
            )}

            {order.deliveredAt && (
              <View style={styles.timelineItem}>
                <View style={styles.timelineIconContainer}>
                  <View
                    style={[styles.timelineDot, styles.timelineDotSuccess]}
                  />
                </View>
                <View style={styles.timelineContent}>
                  <Text
                    style={[styles.timelineLabel, styles.timelineLabelSuccess]}
                  >
                    Delivered
                  </Text>
                  <Text style={styles.timelineTime}>
                    {formatDateTime(order.deliveredAt)}
                  </Text>
                </View>
              </View>
            )}

            {order.cancelledAt && (
              <View style={styles.timelineItem}>
                <View style={styles.timelineIconContainer}>
                  <View style={[styles.timelineDot, styles.timelineDotError]} />
                </View>
                <View style={styles.timelineContent}>
                  <Text
                    style={[styles.timelineLabel, styles.timelineLabelError]}
                  >
                    Cancelled
                  </Text>
                  <Text style={styles.timelineTime}>
                    {formatDateTime(order.cancelledAt)}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
        <View style={styles.locationCard}>
          <View style={styles.locationHeader}>
            <View
              style={[
                styles.locationBadge,
                { backgroundColor: COLORS.success + "15" },
              ]}
            >
              <Ionicons
                name="arrow-up-circle"
                size={20}
                color={COLORS.success}
              />
            </View>
            <Text style={styles.locationTitle}>Pickup Location</Text>
          </View>

          <View style={styles.locationDetails}>
            <View style={styles.locationRow}>
              <Ionicons name="storefront" size={18} color={COLORS.gray[500]} />
              <Text style={styles.locationText}>{order.pickup.farmName}</Text>
            </View>
            <View style={styles.locationRow}>
              <Ionicons name="person" size={18} color={COLORS.gray[500]} />
              <Text style={styles.locationText}>{order.pickup.farmerName}</Text>
            </View>
            <View style={styles.locationRow}>
              <Ionicons name="location" size={18} color={COLORS.gray[500]} />
              <Text style={styles.locationText}>{order.pickup.address}</Text>
            </View>
          </View>

          <View style={styles.locationActions}>
            <TouchableOpacity
              style={styles.locationActionButton}
              onPress={() => handleCall(order.pickup.phone)}
            >
              <Ionicons name="call" size={18} color={COLORS.primary} />
              <Text style={styles.locationActionText}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.locationActionButton}
              onPress={() => handleOpenMaps(order.pickup.address)}
            >
              <Ionicons name="map" size={18} color={COLORS.primary} />
              <Text style={styles.locationActionText}>Map</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.locationCard}>
          <View style={styles.locationHeader}>
            <View
              style={[
                styles.locationBadge,
                { backgroundColor: COLORS.error + "15" },
              ]}
            >
              <Ionicons
                name="arrow-down-circle"
                size={20}
                color={COLORS.error}
              />
            </View>
            <Text style={styles.locationTitle}>Dropoff Location</Text>
          </View>

          <View style={styles.locationDetails}>
            <View style={styles.locationRow}>
              <Ionicons name="person" size={18} color={COLORS.gray[500]} />
              <Text style={styles.locationText}>{order.dropoff.buyerName}</Text>
            </View>
            <View style={styles.locationRow}>
              <Ionicons name="location" size={18} color={COLORS.gray[500]} />
              <Text style={styles.locationText}>{order.dropoff.address}</Text>
            </View>
          </View>

          <View style={styles.locationActions}>
            <TouchableOpacity
              style={styles.locationActionButton}
              onPress={() => handleCall(order.dropoff.phone)}
            >
              <Ionicons name="call" size={18} color={COLORS.primary} />
              <Text style={styles.locationActionText}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.locationActionButton}
              onPress={() => handleOpenMaps(order.dropoff.address)}
            >
              <Ionicons name="map" size={18} color={COLORS.primary} />
              <Text style={styles.locationActionText}>Map</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.itemsCard}>
          <Text style={styles.cardTitle}>Items Delivered</Text>

          {order.items.map((item, index) => (
            <View
              key={index}
              style={[
                styles.itemRow,
                index < order.items.length - 1 && styles.itemRowBorder,
              ]}
            >
              <View style={styles.itemIconContainer}>
                <Ionicons name="cube" size={18} color={COLORS.secondary} />
              </View>
              <View style={styles.itemDetails}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemQuantity}>
                  {item.quantity} {item.unit}
                </Text>
              </View>
            </View>
          ))}
        </View>
        {order.deliveryPhoto && (
          <View style={styles.photoCard}>
            <Text style={styles.cardTitle}>Delivery Photo</Text>
            <Image
              source={{ uri: order.deliveryPhoto }}
              style={styles.deliveryPhoto}
              resizeMode="cover"
            />
          </View>
        )}
        {order.deliveryNote && (
          <View style={styles.noteCard}>
            <Text style={styles.cardTitle}>Delivery Note</Text>
            <Text style={styles.noteText}>{order.deliveryNote}</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.supportButton}
          onPress={handleContactSupport}
        >
          <Ionicons name="headset-outline" size={20} color={COLORS.secondary} />
          <Text style={styles.supportButtonText}>
            Need help with this order?
          </Text>
          <Ionicons name="chevron-forward" size={20} color={COLORS.gray[400]} />
        </TouchableOpacity>

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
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
    color: COLORS.gray[500],
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.xl,
  },
  errorTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginTop: SPACING.md,
  },
  errorText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    marginTop: SPACING.sm,
  },
  backButtonLarge: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.lg,
  },
  backButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  headerPlaceholder: {
    width: 40,
  },
  shareButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },

  content: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
  },

  statusBanner: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  statusIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  statusLabel: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "800",
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  orderNumber: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: "rgba(255,255,255,0.9)",
  },
  orderDate: {
    fontSize: FONTS.sizes.sm,
    color: "rgba(255,255,255,0.7)",
    marginTop: SPACING.xs,
  },

  ratingCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  ratingHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ratingTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  ratingStars: {
    flexDirection: "row",
    gap: 4,
  },
  reviewContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    gap: SPACING.sm,
  },
  reviewText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[600],
    fontStyle: "italic",
    lineHeight: 22,
  },

  cancellationCard: {
    backgroundColor: COLORS.error + "10",
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.error + "20",
  },
  cancellationHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  cancellationTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.error,
  },
  cancellationText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    lineHeight: 22,
  },
  cancellationDate: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: SPACING.sm,
  },

  statsCard: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  statValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.gray[200],
    marginVertical: SPACING.sm,
  },

  timelineCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  cardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },
  timelineContainer: {
    paddingLeft: SPACING.xs,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: SPACING.md,
  },
  timelineIconContainer: {
    alignItems: "center",
    marginRight: SPACING.md,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.gray[300],
  },
  timelineDotCompleted: {
    backgroundColor: COLORS.secondary,
  },
  timelineDotSuccess: {
    backgroundColor: COLORS.success,
  },
  timelineDotError: {
    backgroundColor: COLORS.error,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.gray[200],
    marginTop: 4,
    marginBottom: -SPACING.md + 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: SPACING.sm,
  },
  timelineLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  timelineLabelSuccess: {
    color: COLORS.success,
  },
  timelineLabelError: {
    color: COLORS.error,
  },
  timelineTime: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  locationCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  locationHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  locationBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  locationTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  locationDetails: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
  },
  locationText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    lineHeight: 22,
  },
  locationActions: {
    flexDirection: "row",
    gap: SPACING.sm,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  locationActionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary + "10",
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.xs,
  },
  locationActionText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.primary,
  },

  itemsCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
  },
  itemRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  itemIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.secondary + "15",
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.md,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  itemQuantity: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  photoCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  deliveryPhoto: {
    width: "100%",
    height: 200,
    borderRadius: BORDER_RADIUS.lg,
  },

  noteCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  noteText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    lineHeight: 22,
  },

  supportButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
    ...SHADOWS.sm,
  },
  supportButtonText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: "500",
    color: COLORS.gray[700],
  },
});
