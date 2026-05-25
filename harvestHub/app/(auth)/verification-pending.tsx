import { Button } from "@/components/common/Button";
import { BORDER_RADIUS, COLORS, FONTS, SPACING } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function VerificationPendingScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <View style={styles.iconCircle}>
            <Ionicons name="time-outline" size={60} color={COLORS.primary} />
          </View>
        </View>

        <Text style={styles.title}>Application Submitted!</Text>

        <Text style={styles.description}>
          Thank you for registering as a farmer on Harvest Hub Ghana. Your
          application is now under review.
        </Text>

        <View style={styles.timeline}>
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, styles.timelineDotCompleted]}>
              <Ionicons name="checkmark" size={16} color={COLORS.white} />
            </View>
            <View style={styles.timelineContent}>
              <Text style={styles.timelineTitle}>Application Received</Text>
              <Text style={styles.timelineText}>
                We have received your documents
              </Text>
            </View>
          </View>

          <View style={styles.timelineLine} />

          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, styles.timelineDotActive]}>
              <Ionicons name="search-outline" size={16} color={COLORS.white} />
            </View>
            <View style={styles.timelineContent}>
              <Text style={styles.timelineTitle}>Under Review</Text>
              <Text style={styles.timelineText}>
                Our team is verifying your details
              </Text>
            </View>
          </View>

          <View style={styles.timelineLine} />

          <View style={styles.timelineItem}>
            <View style={styles.timelineDot}>
              <Ionicons
                name="checkmark-circle-outline"
                size={16}
                color={COLORS.gray[400]}
              />
            </View>
            <View style={styles.timelineContent}>
              <Text style={[styles.timelineTitle, styles.timelinePending]}>
                Verification Complete
              </Text>
              <Text style={styles.timelineText}>
                You&apos;ll be notified once approved
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Ionicons
            name="notifications-outline"
            size={24}
            color={COLORS.secondary}
          />
          <View style={styles.infoCardContent}>
            <Text style={styles.infoCardTitle}>We&apos;ll notify you!</Text>
            <Text style={styles.infoCardText}>
              You&apos;ll receive an SMS notification within 24-48 hours once
              your account is verified.
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.bottomSection}>
        <Button
          title="Back to Home"
          onPress={() => router.replace("/(auth)/welcome")}
          fullWidth
          size="lg"
        />

        <Text style={styles.supportText}>
          Need help? <Text style={styles.supportLink}>Contact Support</Text>
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  iconContainer: {
    marginBottom: SPACING.xl,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
    textAlign: "center",
    marginBottom: SPACING.md,
  },
  description: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
    marginBottom: SPACING.xl,
    paddingHorizontal: SPACING.md,
  },
  timeline: {
    width: "100%",
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.xl,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  timelineDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.md,
  },
  timelineDotCompleted: {
    backgroundColor: COLORS.success,
  },
  timelineDotActive: {
    backgroundColor: COLORS.primary,
  },
  timelineLine: {
    width: 2,
    height: 30,
    backgroundColor: COLORS.gray[200],
    marginLeft: 15,
    marginVertical: SPACING.xs,
  },
  timelineContent: {
    flex: 1,
    paddingTop: 4,
  },
  timelineTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  timelinePending: {
    color: COLORS.gray[400],
  },
  timelineText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: COLORS.secondary + "15",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    width: "100%",
  },
  infoCardContent: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  infoCardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.secondary,
  },
  infoCardText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    marginTop: 4,
    lineHeight: 18,
  },
  bottomSection: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  supportText: {
    textAlign: "center",
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  supportLink: {
    color: COLORS.primary,
    fontWeight: "600",
  },
});
