/* eslint-disable @typescript-eslint/no-unused-vars */

import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

export default function OrderSuccessScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const confettiOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.spring(checkScale, {
        toValue: 1,
        tension: 100,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      delay: 400,
      useNativeDriver: true,
    }).start();

    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 600,
      delay: 400,
      useNativeDriver: true,
    }).start();

    Animated.sequence([
      Animated.timing(confettiOpacity, {
        toValue: 1,
        duration: 300,
        delay: 200,
        useNativeDriver: true,
      }),
      Animated.timing(confettiOpacity, {
        toValue: 0.3,
        duration: 1000,
        delay: 1500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim, fadeAnim, slideAnim, checkScale, confettiOpacity]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Animated.View
          style={[styles.confettiContainer, { opacity: confettiOpacity }]}
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.confettiDot,
                {
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 60}%`,
                  backgroundColor: [
                    COLORS.primary,
                    COLORS.accent,
                    COLORS.success,
                    "#FF6B6B",
                    "#4ECDC4",
                    "#FFD93D",
                  ][i % 6],
                  width: 6 + Math.random() * 8,
                  height: 6 + Math.random() * 8,
                  borderRadius: 10,
                  transform: [{ rotate: `${Math.random() * 360}deg` }],
                },
              ]}
            />
          ))}
        </Animated.View>

        <Animated.View
          style={[styles.iconContainer, { transform: [{ scale: scaleAnim }] }]}
        >
          <View style={styles.iconOuterRing}>
            <View style={styles.iconInnerRing}>
              <Animated.View style={{ transform: [{ scale: checkScale }] }}>
                <Ionicons
                  name="checkmark-sharp"
                  size={48}
                  color={COLORS.white}
                />
              </Animated.View>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.textContent,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.title}>Order Placed!</Text>
          <Text style={styles.subtitle}>
            Your order has been confirmed and is being processed
          </Text>

          <View style={styles.orderIdCard}>
            <View style={styles.orderIdHeader}>
              <Ionicons
                name="receipt-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.orderIdLabel}>Order ID</Text>
            </View>
            <Text style={styles.orderIdValue}>{orderId ?? "N/A"}</Text>
            <View style={styles.orderIdDivider} />
            <View style={styles.orderIdFooter}>
              <Ionicons
                name="time-outline"
                size={14}
                color={COLORS.gray[400]}
              />
              <Text style={styles.orderIdNote}>
                You will receive updates about your order
              </Text>
            </View>
          </View>

          <View style={styles.whatsNextCard}>
            <Text style={styles.whatsNextTitle}>What happens next?</Text>

            <View style={styles.timelineContainer}>
              <View style={styles.timelineItem}>
                <View style={[styles.timelineDot, styles.timelineDotActive]} />
                <View style={styles.timelineLine} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>Order Confirmed</Text>
                  <Text style={styles.timelineDesc}>
                    Payment received successfully
                  </Text>
                </View>
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={COLORS.success}
                />
              </View>

              <View style={styles.timelineItem}>
                <View style={styles.timelineDot} />
                <View style={styles.timelineLine} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>Being Prepared</Text>
                  <Text style={styles.timelineDesc}>
                    Farmer is preparing your order
                  </Text>
                </View>
                <Ionicons
                  name="ellipse-outline"
                  size={20}
                  color={COLORS.gray[300]}
                />
              </View>

              <View style={styles.timelineItem}>
                <View style={styles.timelineDot} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>
                    On its way / Ready for pickup
                  </Text>
                  <Text style={styles.timelineDesc}>
                    You&apos;ll be notified when ready
                  </Text>
                </View>
                <Ionicons
                  name="ellipse-outline"
                  size={20}
                  color={COLORS.gray[300]}
                />
              </View>
            </View>
          </View>
        </Animated.View>
      </View>

      <Animated.View
        style={[
          styles.bottomActions,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {orderId && (
          <TouchableOpacity
            style={styles.trackOrderBtn}
            onPress={() => router.replace(`/(buyer)/order/${orderId}`)}
            activeOpacity={0.8}
          >
            <Ionicons name="location-outline" size={20} color={COLORS.white} />
            <Text style={styles.trackOrderText}>Track Order</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.continueShoppingBtn}
          onPress={() => router.replace("/(buyer)/(tabs)")}
          activeOpacity={0.7}
        >
          <Ionicons
            name="storefront-outline"
            size={20}
            color={COLORS.primary}
          />
          <Text style={styles.continueShoppingText}>Continue Shopping</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.viewOrdersBtn}
          onPress={() => router.replace("/(buyer)/(tabs)/orders")}
          activeOpacity={0.7}
        >
          <Text style={styles.viewOrdersText}>View All Orders</Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  content: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
  },

  confettiContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  confettiDot: {
    position: "absolute",
  },

  iconContainer: {
    marginBottom: SPACING.xl,
  },
  iconOuterRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.success + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  iconInnerRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.success,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.lg,
  },

  textContent: {
    width: "100%",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
    marginBottom: SPACING.xl,
    paddingHorizontal: SPACING.lg,
  },

  orderIdCard: {
    width: "100%",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  orderIdHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  orderIdLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    fontWeight: "500",
  },
  orderIdValue: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.primary,
    letterSpacing: 2,
  },
  orderIdDivider: {
    height: 1,
    backgroundColor: COLORS.gray[200],
    marginVertical: SPACING.md,
  },
  orderIdFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
  },
  orderIdNote: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    flex: 1,
  },

  whatsNextCard: {
    width: "100%",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    ...SHADOWS.sm,
  },
  whatsNextTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },
  timelineContainer: {},
  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: SPACING.md,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.gray[300],
    marginTop: 4,
    marginRight: SPACING.sm,
  },
  timelineDotActive: {
    backgroundColor: COLORS.success,
  },
  timelineLine: {
    position: "absolute",
    left: 5,
    top: 16,
    bottom: -SPACING.md,
    width: 2,
    backgroundColor: COLORS.gray[200],
  },
  timelineContent: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  timelineTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  timelineDesc: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },

  bottomActions: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    gap: SPACING.sm,
  },
  trackOrderBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
    ...SHADOWS.md,
  },
  trackOrderText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
  continueShoppingBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary + "10",
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
  },
  continueShoppingText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },
  viewOrdersBtn: {
    alignItems: "center",
    paddingVertical: SPACING.sm,
  },
  viewOrdersText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    textDecorationLine: "underline",
  },
});
