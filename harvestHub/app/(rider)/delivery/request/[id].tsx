/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
    Alert,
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

export default function DeliveryRequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { availableDeliveries, acceptDelivery, declineDelivery, isLoading } =
    useRiderStore();

  const [accepting, setAccepting] = useState(false);
  const [countdown, setCountdown] = useState(60);

  const delivery = useMemo(
    () => availableDeliveries.find((d) => d.id === id),
    [availableDeliveries, id],
  );

  useEffect(() => {
    if (countdown <= 0) {
      handleDecline();
      return;
    }

    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown]);

  const handleAccept = async () => {
    if (!delivery) return;

    setAccepting(true);
    const success = await acceptDelivery(delivery.id);
    setAccepting(false);

    if (success) {
      router.replace({
        pathname: "/(rider)/delivery/[id]",
        params: { id: delivery.id },
      });
    } else {
      Alert.alert("Error", "Failed to accept delivery. Please try again.");
    }
  };

  const handleDecline = () => {
    if (!delivery) return;
    declineDelivery(delivery.id);
    router.back();
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  if (!delivery) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notFoundContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={48}
            color={COLORS.gray[400]}
          />
          <Text style={styles.notFoundText}>Delivery request not found</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <LinearGradient
        colors={[COLORS.secondary, COLORS.secondary + "DD"]}
        style={styles.header}
      >
        <TouchableOpacity style={styles.closeButton} onPress={handleDecline}>
          <Ionicons name="close" size={24} color={COLORS.white} />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>New Delivery Request</Text>
          <Text style={styles.headerSubtitle}>{delivery.orderNumber}</Text>
        </View>

        <View style={styles.timerContainer}>
          <View style={styles.timerCircle}>
            <Text style={styles.timerText}>{countdown}</Text>
            <Text style={styles.timerLabel}>sec</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.earningsCard}>
          
          <View style={styles.earningsDetails}>
            <View style={styles.earningsDetailItem}>
              <Ionicons name="navigate" size={18} color={COLORS.gray[500]} />
              <Text style={styles.earningsDetailText}>
                {delivery.distance} km
              </Text>
            </View>
            <View style={styles.earningsDetailItem}>
              <Ionicons name="time" size={18} color={COLORS.gray[500]} />
              <Text style={styles.earningsDetailText}>
                ~{delivery.estimatedTime} min
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.routeCard}>
          <Text style={styles.cardTitle}>Route Details</Text>

          <View style={styles.locationItem}>
            <View style={styles.locationIconContainer}>
              <View
                style={[
                  styles.locationIcon,
                  { backgroundColor: COLORS.success + "15" },
                ]}
              >
                <Ionicons name="arrow-up" size={20} color={COLORS.success} />
              </View>
              <View style={styles.locationLine} />
            </View>

            <View style={styles.locationContent}>
              <Text style={styles.locationLabel}>PICKUP</Text>
              <Text style={styles.locationName}>
                {delivery.pickup.farmName}
              </Text>
              <Text style={styles.locationAddress}>
                {delivery.pickup.address}
              </Text>
              <View style={styles.contactRow}>
                <Text style={styles.contactName}>
                  {delivery.pickup.farmerName}
                </Text>
                <TouchableOpacity
                  style={styles.callButton}
                  onPress={() => handleCall(delivery.pickup.phone)}
                >
                  <Ionicons name="call" size={16} color={COLORS.success} />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.locationItem}>
            <View style={styles.locationIconContainer}>
              <View
                style={[
                  styles.locationIcon,
                  { backgroundColor: COLORS.primary + "15" },
                ]}
              >
                <Ionicons name="arrow-down" size={20} color={COLORS.primary} />
              </View>
            </View>

            <View style={styles.locationContent}>
              <Text style={styles.locationLabel}>DROPOFF</Text>
              <Text style={styles.locationName}>
                {delivery.dropoff.buyerName}
              </Text>
              <Text style={styles.locationAddress}>
                {delivery.dropoff.address}
              </Text>
              <TouchableOpacity
                style={styles.callButton}
                onPress={() => handleCall(delivery.dropoff.phone)}
              >
                <Ionicons name="call" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.itemsCard}>
          <Text style={styles.cardTitle}>Items to Deliver</Text>
          <View style={styles.itemsList}>
            {delivery.items.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                <View style={styles.itemIcon}>
                  <Ionicons name="cube" size={16} color={COLORS.secondary} />
                </View>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemQuantity}>
                  {item.quantity} {item.unit}
                </Text>
              </View>
            ))}
          </View>
          <View style={styles.itemsSummary}>
            <Ionicons name="cube-outline" size={16} color={COLORS.gray[500]} />
            <Text style={styles.itemsSummaryText}>
              {delivery.items.length} item{delivery.items.length > 1 ? "s" : ""}{" "}
              total
            </Text>
          </View>
        </View>
        <View style={styles.instructionsCard}>
          <View style={styles.instructionRow}>
            <Ionicons name="information-circle" size={20} color={COLORS.info} />
            <Text style={styles.instructionText}>
              Please ensure all items are properly handled during transit.
              Contact the farmer if any items appear damaged.
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={styles.declineButton}
          onPress={handleDecline}
          disabled={accepting}
        >
          <Ionicons name="close" size={20} color={COLORS.error} />
          <Text style={styles.declineButtonText}>Decline</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.acceptButton}
          onPress={handleAccept}
          disabled={accepting}
        >
          <LinearGradient
            colors={[COLORS.success, COLORS.success + "DD"]}
            style={styles.acceptButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            {accepting ? (
              <Text style={styles.acceptButtonText}>Accepting...</Text>
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color={COLORS.white} />
                <Text style={styles.acceptButtonText}>Accept Delivery</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  notFoundContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.xl,
  },
  notFoundText: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.gray[600],
    marginTop: SPACING.md,
  },
  backButton: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
  },
  backButtonText: {
    color: COLORS.white,
    fontWeight: "600",
  },

  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "flex-end",
  },
  headerContent: {
    alignItems: "center",
    marginTop: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "800",
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.md,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
  },
  timerContainer: {
    alignItems: "center",
    marginTop: SPACING.lg,
  },
  timerCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 3,
    borderColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
  },
  timerText: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "800",
    color: COLORS.white,
  },
  timerLabel: {
    fontSize: FONTS.sizes.xs,
    color: "rgba(255,255,255,0.8)",
    marginTop: -4,
  },

  content: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
  },

  earningsCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  earningsMain: {
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  earningsLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginBottom: 4,
  },
  earningsAmount: {
    fontSize: 36,
    fontWeight: "900",
    color: COLORS.success,
  },
  earningsDetails: {
    flexDirection: "row",
    justifyContent: "center",
    gap: SPACING.xl,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  earningsDetailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
  },
  earningsDetailText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[600],
    fontWeight: "600",
  },

  routeCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  cardTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },
  locationItem: {
    flexDirection: "row",
    gap: SPACING.md,
  },
  locationIconContainer: {
    alignItems: "center",
  },
  locationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  locationLine: {
    width: 2,
    flex: 1,
    backgroundColor: COLORS.gray[200],
    marginVertical: SPACING.xs,
  },
  locationContent: {
    flex: 1,
    paddingBottom: SPACING.md,
  },
  locationLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.gray[500],
    letterSpacing: 1,
    marginBottom: 4,
  },
  locationName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  locationAddress: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.sm,
  },
  contactName: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  callButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },

  itemsCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  itemsList: {
    gap: SPACING.sm,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.secondary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  itemName: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    fontWeight: "500",
  },
  itemQuantity: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[600],
    fontWeight: "600",
  },
  itemsSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  itemsSummaryText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },

  instructionsCard: {
    backgroundColor: COLORS.info + "10",
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  instructionRow: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  instructionText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.info,
    lineHeight: 20,
  },

  actionContainer: {
    flexDirection: "row",
    gap: SPACING.md,
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },
  declineButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.error + "10",
    borderWidth: 1,
    borderColor: COLORS.error + "30",
  },
  declineButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.error,
  },
  acceptButton: {
    flex: 2,
    borderRadius: BORDER_RADIUS.lg,
    overflow: "hidden",
  },
  acceptButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
  },
  acceptButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
});
