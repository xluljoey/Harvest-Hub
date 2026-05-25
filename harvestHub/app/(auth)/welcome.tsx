import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Dimensions,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

const farmerHeroImage = require("@/assets/images/farmer-hero.png");

type UserType = "buyer" | "farmer" | "rider";

interface RegisterOption {
  key: UserType;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  route: string;
}

const REGISTER_OPTIONS: RegisterOption[] = [
  {
    key: "buyer",
    title: "Shop Fresh Produce",
    description: "Browse and buy directly from local farmers",
    icon: "cart-outline",
    color: COLORS.primary,
    route: "/(auth)/register",
  },
  {
    key: "farmer",
    title: "Sell Your Harvest",
    description: "List your products and reach more customers",
    icon: "leaf-outline",
    color: COLORS.success,
    route: "/(auth)/farmer-register",
  },
  {
    key: "rider",
    title: "Become a Rider",
    description: "Deliver fresh produce and earn money",
    icon: "bicycle-outline",
    color: COLORS.secondary,
    route: "/(auth)/rider-register",
  },
];

export default function WelcomeScreen() {
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  const handleRegisterOption = (route: string) => {
    setShowRegisterModal(false);
    router.push(route as any);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topSection}>
        <View style={styles.illustrationContainer}>
          <View style={[styles.bgCircle, styles.bgCircle1]} />
          <View style={[styles.bgCircle, styles.bgCircle2]} />
          <View style={[styles.bgCircle, styles.bgCircle3]} />

          <Image
            source={farmerHeroImage}
            style={styles.mainImage}
            resizeMode="cover"
          />

          <View style={[styles.floatingCard, styles.floatingCard1]}>
            <Text style={styles.floatingEmoji}>🍅</Text>
            <Text style={styles.floatingText}>Fresh Tomatoes</Text>
            <Text style={styles.floatingPrice}>GH₵ 15/kg</Text>
          </View>

          <View style={[styles.floatingCard, styles.floatingCard2]}>
            <Text style={styles.floatingEmoji}>🌽</Text>
            <Text style={styles.floatingText}>Sweet Corn</Text>
            <Text style={styles.floatingPrice}>GH₵ 8/dozen</Text>
          </View>

          <View style={[styles.floatingCard, styles.floatingCard3]}>
            <View style={styles.verifiedBadge}>
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={COLORS.success}
              />
              <Text style={styles.verifiedText}>Verified Farmer</Text>
            </View>
          </View>

          <View style={[styles.floatingCard, styles.floatingCard4]}>
            <View style={styles.riderBadge}>
              <Ionicons name="bicycle" size={16} color={COLORS.secondary} />
              <Text style={styles.riderText}>Fast Delivery</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.bottomSection}>
        <View style={styles.logoContainer}>
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryLight]}
            style={styles.logoGradient}
          >
            <Text style={styles.logoEmoji}>🌾</Text>
          </LinearGradient>
        </View>

        <Text style={styles.title}>Harvest Hub</Text>
        <Text style={styles.subtitle}>
          Fresh produce from verified local farmers,{"\n"}delivered to your
          doorstep
        </Text>

        <View style={styles.featuresRow}>
          <View style={styles.featureItem}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: COLORS.success + "20" },
              ]}
            >
              <Ionicons name="leaf" size={18} color={COLORS.success} />
            </View>
            <Text style={styles.featureText}>Fresh</Text>
          </View>
          <View style={styles.featureItem}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: COLORS.primary + "20" },
              ]}
            >
              <Ionicons
                name="shield-checkmark"
                size={18}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.featureText}>Verified</Text>
          </View>
          <View style={styles.featureItem}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: COLORS.secondary + "20" },
              ]}
            >
              <Ionicons name="bicycle" size={18} color={COLORS.secondary} />
            </View>
            <Text style={styles.featureText}>Fast</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => setShowRegisterModal(true)}
        >
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryDark]}
            style={styles.buttonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.primaryButtonText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.loginText}>
            Already have an account?{" "}
            <Text style={styles.loginLink}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showRegisterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRegisterModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowRegisterModal(false)}
        >
          <TouchableOpacity style={styles.modalContent} activeOpacity={1}>
            <View style={styles.modalHandle} />

            <Text style={styles.modalTitle}>Join Harvest Hub</Text>
            <Text style={styles.modalSubtitle}>
              Choose how you want to use the platform
            </Text>

            <View style={styles.optionsContainer}>
              {REGISTER_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={styles.optionCard}
                  onPress={() => handleRegisterOption(option.route)}
                >
                  <View
                    style={[
                      styles.optionIconContainer,
                      { backgroundColor: option.color + "15" },
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={28}
                      color={option.color}
                    />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={styles.optionTitle}>{option.title}</Text>
                    <Text style={styles.optionDescription}>
                      {option.description}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={COLORS.gray[400]}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowRegisterModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  illustrationContainer: {
    width: width * 0.85,
    height: width * 0.85,
    justifyContent: "center",
    alignItems: "center",
  },
  bgCircle: {
    position: "absolute",
    borderRadius: 1000,
  },
  bgCircle1: {
    width: width * 0.7,
    height: width * 0.7,
    backgroundColor: COLORS.primary + "10",
  },
  bgCircle2: {
    width: width * 0.55,
    height: width * 0.55,
    backgroundColor: COLORS.primary + "15",
  },
  bgCircle3: {
    width: width * 0.4,
    height: width * 0.4,
    backgroundColor: COLORS.primary + "20",
  },
  mainImage: {
    width: width * 0.5,
    height: width * 0.5,
    borderRadius: width * 0.25,
    borderWidth: 4,
    borderColor: COLORS.white,
  },
  floatingCard: {
    position: "absolute",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm,
    ...SHADOWS.md,
  },
  floatingCard1: {
    top: 20,
    right: 10,
  },
  floatingCard2: {
    bottom: 40,
    left: 0,
  },
  floatingCard3: {
    bottom: 20,
    right: 20,
  },
  floatingCard4: {
    top: 60,
    left: 10,
  },
  floatingEmoji: {
    fontSize: 24,
  },
  floatingText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  floatingPrice: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "700",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  verifiedText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.success,
    fontWeight: "600",
  },
  riderBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  riderText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.secondary,
    fontWeight: "600",
  },
  bottomSection: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
    ...SHADOWS.lg,
  },
  logoContainer: {
    alignSelf: "center",
    marginBottom: SPACING.md,
  },
  logoGradient: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  logoEmoji: {
    fontSize: 28,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
    textAlign: "center",
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    marginTop: SPACING.sm,
    lineHeight: 22,
  },
  featuresRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: SPACING.xl,
    marginTop: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  featureItem: {
    alignItems: "center",
    gap: SPACING.xs,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  featureText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    fontWeight: "500",
  },
  primaryButton: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: "hidden",
    marginBottom: SPACING.md,
  },
  buttonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md + 2,
    gap: SPACING.sm,
  },
  primaryButtonText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.white,
  },
  loginButton: {
    marginTop: SPACING.sm,
    alignItems: "center",
  },
  loginText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },
  loginLink: {
    color: COLORS.primary,
    fontWeight: "600",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.gray[300],
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "800",
    color: COLORS.gray[800],
    textAlign: "center",
  },
  modalSubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    marginTop: SPACING.xs,
    marginBottom: SPACING.lg,
  },
  optionsContainer: {
    gap: SPACING.md,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  optionIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  optionTextContainer: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  optionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  optionDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  cancelButton: {
    marginTop: SPACING.lg,
    paddingVertical: SPACING.md,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[500],
  },
});
