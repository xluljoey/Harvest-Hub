import {
    BORDER_RADIUS,
    COLORS,
    FONTS,
    SHADOWS,
    SPACING,
} from "@/constants/theme";
import { useFarmerStore } from "@/store/farmerStore";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface VerificationGateProps {
  children: React.ReactNode;
}

export default function VerificationGate({ children }: VerificationGateProps) {
  const { profile, isLoading } = useFarmerStore();
  const status = profile?.verificationStatus;

  if (isLoading || !profile) return null;

  if (status === "VERIFIED") {
    return <>{children}</>;
  }

  const messages: Record<
    string,
    {
      title: string;
      body: string;
      icon: keyof typeof Ionicons.glyphMap;
      color: string;
    }
  > = {
    PENDING: {
      title: "Verification In Progress",
      body: "Your account is being reviewed. You'll be notified once your verification is complete. This usually takes 1-2 business days.",
      icon: "hourglass-outline",
      color: "#F59E0B",
    },
    REJECTED: {
      title: "Verification Rejected",
      body: "Unfortunately, your verification was not approved. Please update your profile with valid documents and resubmit for review.",
      icon: "close-circle-outline",
      color: COLORS.error,
    },
    UNVERIFIED: {
      title: "Account Not Verified",
      body: "You need to submit your verification documents before you can access this feature. Go to your profile to get started.",
      icon: "shield-outline",
      color: COLORS.gray[500],
    },
  };

  const current = messages[status || "PENDING"] || messages.PENDING;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View
          style={[styles.iconCircle, { backgroundColor: current.color + "15" }]}
        >
          <Ionicons name={current.icon} size={48} color={current.color} />
        </View>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.body}>{current.body}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.xl,
  },
  content: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    alignItems: "center",
    width: "100%",
    ...SHADOWS.md,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    textAlign: "center",
    marginBottom: SPACING.sm,
  },
  body: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
  },
});
