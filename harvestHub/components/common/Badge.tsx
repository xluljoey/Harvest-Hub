import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { BORDER_RADIUS, COLORS, FONTS, SPACING } from "../../theme";
import { VerificationStatus } from "../../types";

interface BadgeProps {
  status: VerificationStatus;
}

export const VerificationBadge: React.FC<BadgeProps> = ({ status }) => {
  const getStatusConfig = () => {
    switch (status) {
      case "verified":
        return {
          backgroundColor: COLORS.success + "20",
          color: COLORS.success,
          text: "✓ Verified",
        };
      case "pending":
        return {
          backgroundColor: COLORS.warning + "20",
          color: COLORS.warning,
          text: "⏳ Pending",
        };
      case "rejected":
        return {
          backgroundColor: COLORS.error + "20",
          color: COLORS.error,
          text: "✗ Rejected",
        };
    }
  };

  const config = getStatusConfig();

  return (
    <View style={[styles.badge, { backgroundColor: config.backgroundColor }]}>
      <Text style={[styles.text, { color: config.color }]}>{config.text}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  text: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
  },
});
