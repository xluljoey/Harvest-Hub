import { BORDER_RADIUS, COLORS, FONTS, SPACING } from "@/constants/theme";
import { useFarmerStore } from "@/store/farmerStore";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface Props {
  status: string;
}

export default function VerificationBanner({ status }: Props) {
  const profile = useFarmerStore((s) => s.profile);

  const suspensionReason = profile?.user?.suspensionReason;
  const rejectionReason = profile?.rejectionReason;
  const accountStatus = profile?.user?.accountStatus;

  if (accountStatus === "SUSPENDED") {
    return (
      <View style={[styles.banner, styles.suspendedBanner]}>
        <View style={styles.iconRow}>
          <Ionicons name="ban-outline" size={22} color={COLORS.error} />
          <Text style={styles.suspendedTitle}>Account Suspended</Text>
        </View>
        <Text style={styles.suspendedMessage}>
          Your account has been suspended. You cannot list products or receive
          orders.
        </Text>
        {suspensionReason && (
          <View style={styles.reasonBox}>
            <Text style={styles.reasonLabel}>Reason:</Text>
            <Text style={styles.reasonText}>{suspensionReason}</Text>
          </View>
        )}
        <Text style={styles.contactText}>
          Contact support if you believe this is a mistake.
        </Text>
      </View>
    );
  }
  if (status === "REJECTED") {
    return (
      <View style={[styles.banner, styles.rejectedBanner]}>
        <View style={styles.iconRow}>
          <Ionicons
            name="close-circle-outline"
            size={22}
            color={COLORS.error}
          />
          <Text style={styles.rejectedTitle}>Verification Rejected</Text>
        </View>
        <Text style={styles.rejectedMessage}>
          Your verification application was rejected. Please update your
          documents and try again.
        </Text>
        {rejectionReason && (
          <View style={styles.reasonBox}>
            <Text style={styles.reasonLabel}>Reason:</Text>
            <Text style={styles.reasonText}>{rejectionReason}</Text>
          </View>
        )}
      </View>
    );
  }

  if (status === "VERIFIED") {
    return null;
  }

  return (
    <View style={[styles.banner, styles.pendingBanner]}>
      <View style={styles.iconRow}>
        <Ionicons name="time-outline" size={22} color={COLORS.accent} />
        <Text style={styles.pendingTitle}>Verification Pending</Text>
      </View>
      <Text style={styles.pendingMessage}>
        Your account is being reviewed. This usually takes 1-2 business days.
        You&apos;ll be able to list products once verified.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
  },

  suspendedBanner: {
    backgroundColor: COLORS.error + "08",
    borderColor: COLORS.error + "30",
  },
  suspendedTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.error,
  },
  suspendedMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    marginTop: SPACING.xs,
    lineHeight: 18,
  },

  rejectedBanner: {
    backgroundColor: COLORS.error + "08",
    borderColor: COLORS.error + "30",
  },
  rejectedTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.error,
  },
  rejectedMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    marginTop: SPACING.xs,
    lineHeight: 18,
  },

  pendingBanner: {
    backgroundColor: COLORS.accent + "10",
    borderColor: COLORS.accent + "30",
  },
  pendingTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.accent,
  },
  pendingMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    marginTop: SPACING.xs,
    lineHeight: 18,
  },

  iconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  reasonBox: {
    marginTop: SPACING.sm,
    padding: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
  },
  reasonLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.gray[600],
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  reasonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
    marginTop: 2,
    lineHeight: 18,
  },
  contactText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: SPACING.sm,
    fontStyle: "italic",
  },
});
