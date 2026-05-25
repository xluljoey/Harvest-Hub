import {
    BORDER_RADIUS,
    COLORS,
    FONTS,
    SHADOWS,
    SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AboutScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>About</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.logoSection}>
          <View style={styles.logoContainer}>
            <Ionicons name="leaf" size={48} color={COLORS.primary} />
          </View>
          <Text style={styles.appName}>Harvest Hub</Text>
          <Text style={styles.version}>Version 1.0.0</Text>
          <Text style={styles.tagline}>
            Connecting farmers directly with buyers across Ghana
          </Text>
        </View>

        <Text style={styles.copyright}>
          © {new Date().getFullYear()} Harvest Hub. All rights reserved.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  content: { padding: SPACING.lg },
  logoSection: { alignItems: "center", paddingVertical: SPACING.xl },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 25,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  appName: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  version: { fontSize: FONTS.sizes.md, color: COLORS.gray[500], marginTop: 4 },
  tagline: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[600],
    textAlign: "center",
    marginTop: SPACING.md,
    lineHeight: 22,
  },
  linksContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  linkItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  linkText: { fontSize: FONTS.sizes.md, color: COLORS.gray[700] },
  copyright: {
    textAlign: "center",
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: SPACING.xl,
  },
});
