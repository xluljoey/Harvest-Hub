/* eslint-disable @typescript-eslint/no-unused-vars */

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useRiderNotificationsStore } from "@/store/riderNotificationStore";
import { useRiderStore } from "@/store/riderStore";

const VEHICLE_LABELS: Record<string, string> = {
  BICYCLE: "Bicycle",
  MOTORCYCLE: "Motorcycle",
  CAR: "Car",
  VAN: "Van",
  TRUCK: "Truck",
};

const REGION_LABELS: Record<string, string> = {
  GREATER_ACCRA: "Greater Accra",
  ASHANTI: "Ashanti",
  WESTERN: "Western",
  EASTERN: "Eastern",
  CENTRAL: "Central",
  VOLTA: "Volta",
  NORTHERN: "Northern",
  UPPER_EAST: "Upper East",
  UPPER_WEST: "Upper West",
  BONO: "Bono",
  BONO_EAST: "Bono East",
  AHAFO: "Ahafo",
  SAVANNAH: "Savannah",
  NORTH_EAST: "North East",
  WESTERN_NORTH: "Western North",
  OTI: "Oti",
};

const VERIFICATION_CONFIG = {
  VERIFIED: {
    label: "Verified",
    color: COLORS.success,
    bg: COLORS.success + "15",
    icon: "checkmark-circle" as const,
  },
  PENDING: {
    label: "Pending Review",
    color: COLORS.warning,
    bg: COLORS.warning + "15",
    icon: "time" as const,
  },
  REJECTED: {
    label: "Rejected",
    color: COLORS.error,
    bg: COLORS.error + "15",
    icon: "close-circle" as const,
  },
  UNVERIFIED: {
    label: "Not Submitted",
    color: COLORS.gray[500],
    bg: COLORS.gray[200],
    icon: "alert-circle" as const,
  },
};

interface StatItem {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

interface MenuItem {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  badge?: string;
  badgeColor?: string;
  badgeBg?: string;
  onPress: () => void;
  showChevron?: boolean;
  rightElement?: React.ReactNode;
  disabled?: boolean;
}

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const { profile, isOnline, isLoading, toggleOnline, fetchProfile } =
    useRiderStore();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);

  const { unreadCount } = useRiderNotificationsStore();

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [fetchProfile]),
  );

  const verificationStatus = profile?.verificationStatus || "UNVERIFIED";
  const isVerified = verificationStatus === "VERIFIED";
  const isPending = verificationStatus === "PENDING";
  const isRejected = verificationStatus === "REJECTED";
  const isUnverified = verificationStatus === "UNVERIFIED";
  const isSuspended = profile?.accountStatus === "SUSPENDED";

  const canEditDetails = isVerified || isRejected || isUnverified;
  const canGoOnline = isVerified && !isSuspended;

  const verificationInfo =
    VERIFICATION_CONFIG[verificationStatus] || VERIFICATION_CONFIG.UNVERIFIED;

  const avatarUrl = user?.avatar || profile?.avatar || null;
  const displayName = user?.fullName || profile?.fullName || "Rider";
  const displayPhone = user?.phone || "";
  const displayEmail = user?.email || "";

  const vehicleType = profile?.vehicleType
    ? VEHICLE_LABELS[profile.vehicleType] || profile.vehicleType
    : "Not set";
  const plateNumber = profile?.vehiclePlateNumber || "";
  const region = profile?.region
    ? REGION_LABELS[profile.region] || profile.region
    : "";
  const city = profile?.city || "";

  const statItems: StatItem[] = [
    {
      label: "Deliveries",
      value: (profile?.totalDeliveries || 0).toString(),
      icon: "bicycle",
      color: COLORS.secondary,
    },
    {
      label: "Rating",
      value: (profile?.rating || 0).toFixed(1),
      icon: "star",
      color: COLORS.warning,
    },
    {
      label: "Earnings",
      value: `GH₵${(profile?.totalEarnings || 0).toFixed(0)}`,
      icon: "cash-outline",
      color: COLORS.success,
    },
  ];

  const handleToggleOnline = () => {
    if (!canGoOnline) {
      if (isSuspended) {
        Toast.show({
          type: "error",
          text1: "Account Suspended",
          text2: "Contact support for more information.",
        });
        return;
      }

      let message =
        "Your account needs to be verified before you can go online.";
      if (isPending) {
        message =
          "Your account is still pending verification. You'll be able to go online once verified.";
      } else if (isRejected) {
        message =
          "Your verification was rejected. Please update your documents and resubmit.";
      }

      Alert.alert("Cannot Go Online", message, [{ text: "OK" }]);
      return;
    }

    toggleOnline();
  };

  const handleLockedPress = (featureName: string) => {
    if (isPending) {
      Alert.alert(
        "Feature Locked",
        `${featureName} will be available once your account verification is complete.`,
        [{ text: "OK" }],
      );
    } else if (isSuspended) {
      Alert.alert(
        "Account Suspended",
        "Your account has been suspended. Contact support for assistance.",
        [{ text: "OK" }],
      );
    }
  };

  const accountMenuItems: MenuItem[] = [
    {
      id: "personal",
      label: "Personal Information",
      icon: "person-outline",
      onPress: () => {
        if (!canEditDetails) {
          handleLockedPress("Personal Information");
          return;
        }
        router.push("/(rider)/settings/personal" as any);
      },
      showChevron: true,
      disabled: isPending,
    },
    {
      id: "vehicle",
      label: "Vehicle Details",
      icon: "bicycle-outline",
      onPress: () => {
        if (!canEditDetails) {
          handleLockedPress("Vehicle Details");
          return;
        }
        router.push("/(rider)/settings/vehicle" as any);
      },
      showChevron: true,
      disabled: isPending,
    },
    {
      id: "documents",
      label: "Documents & Verification",
      icon: "document-text-outline",
      badge: verificationInfo.label,
      badgeColor: verificationInfo.color,
      badgeBg: verificationInfo.bg,
      onPress: () => {
        if (isPending) {
          Alert.alert(
            "Under Review",
            "Your documents are currently being reviewed. This usually takes 24-48 hours.",
            [{ text: "OK" }],
          );
          return;
        }
        router.push("/(rider)/settings/documents" as any);
      },
      showChevron: true,
      disabled: false,
    },
  ];

  const earningsMenuItems: MenuItem[] = [
    {
      id: "stats",
      label: "Performance Stats",
      icon: "stats-chart-outline",
      onPress: () => {
        if (!isVerified) {
          handleLockedPress("Performance Stats");
          return;
        }
        router.push("/(rider)/stats" as any);
      },
      showChevron: true,
      disabled: !isVerified,
    },
    {
      id: "reviews",
      label: "Reviews & Ratings",
      icon: "star-outline",
      onPress: () => {
        if (!isVerified) {
          handleLockedPress("Reviews & Ratings");
          return;
        }
        router.push("/(rider)/reviews" as any);
      },
      showChevron: true,
      disabled: !isVerified,
    },
  ];

  const settingsMenuItems: MenuItem[] = [
    {
      id: "notifications",
      label: "Push Notifications",
      icon: "notifications-outline",
      onPress: () => {},
      rightElement: (
        <Switch
          value={notificationsEnabled}
          onValueChange={setNotificationsEnabled}
          trackColor={{
            false: COLORS.gray[300],
            true: COLORS.secondary + "50",
          }}
          thumbColor={
            notificationsEnabled ? COLORS.secondary : COLORS.gray[100]
          }
        />
      ),
    },
  ];

  const supportMenuItems: MenuItem[] = [
    {
      id: "help",
      label: "Help Center",
      icon: "help-circle-outline",
      onPress: () => router.push("/(rider)/help" as any),
      showChevron: true,
    },
    {
      id: "support",
      label: "Contact Support",
      icon: "headset-outline",
      onPress: () => router.push("/(rider)/support" as any),
      showChevron: true,
    },
    {
      id: "terms",
      label: "Terms & Conditions",
      icon: "document-outline",
      onPress: () => {},
      showChevron: true,
    },
    {
      id: "privacy",
      label: "Privacy Policy",
      icon: "shield-outline",
      onPress: () => {},
      showChevron: true,
    },
  ];

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => {
          logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  const renderMenuItem = (item: MenuItem) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.menuItem, item.disabled && styles.menuItemDisabled]}
      onPress={item.onPress}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.menuIconContainer,
          {
            backgroundColor:
              (item.iconColor || COLORS.gray[600]) +
              (item.disabled ? "08" : "15"),
          },
        ]}
      >
        <Ionicons
          name={item.icon}
          size={20}
          color={
            item.disabled
              ? COLORS.gray[300]
              : item.iconColor || COLORS.gray[600]
          }
        />
      </View>
      <Text
        style={[styles.menuLabel, item.disabled && styles.menuLabelDisabled]}
      >
        {item.label}
      </Text>

      {item.badge && (
        <View
          style={[
            styles.menuBadge,
            {
              backgroundColor: item.badgeBg || COLORS.gray[100],
            },
          ]}
        >
          <Text
            style={[
              styles.menuBadgeText,
              {
                color: item.badgeColor || COLORS.gray[600],
              },
            ]}
          >
            {item.badge}
          </Text>
        </View>
      )}

      {item.disabled && !item.badge && (
        <Ionicons
          name="lock-closed"
          size={14}
          color={COLORS.gray[300]}
          style={{ marginRight: SPACING.sm }}
        />
      )}

      {item.rightElement}
      {item.showChevron && (
        <Ionicons
          name="chevron-forward"
          size={20}
          color={item.disabled ? COLORS.gray[200] : COLORS.gray[400]}
        />
      )}
    </TouchableOpacity>
  );

  const renderMenuSection = (title: string, items: MenuItem[]) => (
    <View style={styles.menuSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.menuCard}>
        {items.map((item, index) => (
          <React.Fragment key={item.id}>
            {renderMenuItem(item)}
            {index < items.length - 1 && <View style={styles.menuDivider} />}
          </React.Fragment>
        ))}
      </View>
    </View>
  );

  const renderVerificationBanner = () => {
    if (isVerified) return null;

    return (
      <View
        style={[
          styles.verificationBanner,
          {
            backgroundColor: verificationInfo.bg,
            borderLeftColor: verificationInfo.color,
          },
        ]}
      >
        <View style={styles.verificationBannerContent}>
          <Ionicons
            name={verificationInfo.icon}
            size={24}
            color={verificationInfo.color}
          />
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.verificationBannerTitle,
                { color: verificationInfo.color },
              ]}
            >
              {isPending && "Verification In Progress"}
              {isRejected && "Verification Rejected"}
              {isUnverified && "Verification Required"}
            </Text>
            <Text style={styles.verificationBannerText}>
              {isPending &&
                "Your documents are under review. This usually takes 24-48 hours."}
              {isRejected &&
                (profile?.rejectionReason
                  ? `Reason: ${profile.rejectionReason}. Please update and resubmit your documents.`
                  : "Please update your documents and resubmit for verification.")}
              {isUnverified &&
                "Submit your documents to get verified and start accepting deliveries."}
            </Text>

            {(isRejected || isUnverified) && (
              <TouchableOpacity
                style={[
                  styles.verificationBannerBtn,
                  { backgroundColor: verificationInfo.color },
                ]}
                onPress={() =>
                  router.push("/(rider)/settings/documents" as any)
                }
              >
                <Ionicons
                  name={isRejected ? "refresh" : "cloud-upload-outline"}
                  size={16}
                  color={COLORS.white}
                />
                <Text style={styles.verificationBannerBtnText}>
                  {isRejected ? "Update & Resubmit" : "Submit Documents"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderSuspendedBanner = () => {
    if (!isSuspended) return null;

    return (
      <View style={styles.suspendedBanner}>
        <Ionicons name="ban" size={24} color={COLORS.error} />
        <View style={{ flex: 1 }}>
          <Text style={styles.suspendedTitle}>Account Suspended</Text>
          <Text style={styles.suspendedText}>
            {profile?.suspensionReason ||
              "Your account has been suspended. Contact support for assistance."}
          </Text>
        </View>
      </View>
    );
  };

  if (isLoading && !profile) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.secondary} />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[COLORS.secondary, COLORS.secondary + "DD"]}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle}>Profile</Text>
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => router.push("/(rider)/notifications" as any)}
            >
              <Ionicons
                name="notifications-outline"
                size={24}
                color={COLORS.gray[700]}
              />
              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.profileSection}>
            <View style={styles.avatarContainer}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>
                    {displayName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              {canEditDetails && (
                <TouchableOpacity
                  style={styles.editAvatarButton}
                  onPress={() =>
                    router.push("/(rider)/settings/personal" as any)
                  }
                >
                  <Ionicons name="camera" size={14} color={COLORS.white} />
                </TouchableOpacity>
              )}

              <View
                style={[
                  styles.avatarStatusBadge,
                  { backgroundColor: verificationInfo.color },
                ]}
              >
                <Ionicons
                  name={verificationInfo.icon}
                  size={12}
                  color={COLORS.white}
                />
              </View>
            </View>

            <Text style={styles.profileName}>{displayName}</Text>

            {displayPhone ? (
              <Text style={styles.profilePhone}>{displayPhone}</Text>
            ) : null}

            {profile && (
              <View style={styles.vehicleInfo}>
                <Ionicons
                  name="bicycle"
                  size={16}
                  color="rgba(255,255,255,0.8)"
                />
                <Text style={styles.vehicleText}>
                  {vehicleType}
                  {plateNumber ? ` • ${plateNumber}` : ""}
                </Text>
              </View>
            )}

            {city && region ? (
              <View style={[styles.vehicleInfo, { marginTop: SPACING.xs }]}>
                <Ionicons
                  name="location"
                  size={16}
                  color="rgba(255,255,255,0.8)"
                />
                <Text style={styles.vehicleText}>
                  {city}, {region}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.statsContainer}>
            {statItems.map((stat) => (
              <View key={stat.label} style={styles.statItem}>
                <View
                  style={[
                    styles.statIconContainer,
                    {
                      backgroundColor: isVerified
                        ? stat.color
                        : COLORS.gray[400],
                    },
                  ]}
                >
                  <Ionicons name={stat.icon} size={16} color={COLORS.white} />
                </View>
                <Text style={styles.statValue}>
                  {isVerified ? stat.value : "--"}
                </Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <View
          style={[
            styles.onlineStatusCard,
            !canGoOnline && styles.onlineStatusCardDisabled,
          ]}
        >
          <View style={styles.onlineStatusContent}>
            <View
              style={[
                styles.statusIndicator,
                {
                  backgroundColor: !canGoOnline
                    ? COLORS.gray[300]
                    : isOnline
                      ? COLORS.success
                      : COLORS.gray[400],
                },
              ]}
            />
            <View>
              <Text style={styles.onlineStatusTitle}>
                {!canGoOnline
                  ? "Offline"
                  : isOnline
                    ? "You're Online"
                    : "You're Offline"}
              </Text>
              <Text style={styles.onlineStatusSubtitle}>
                {isSuspended
                  ? "Account suspended"
                  : !isVerified
                    ? isPending
                      ? "Available after verification"
                      : "Get verified to go online"
                    : isOnline
                      ? "Accepting delivery requests"
                      : "Go online to receive requests"}
              </Text>
            </View>
          </View>
          <Switch
            value={canGoOnline && isOnline}
            onValueChange={handleToggleOnline}
            trackColor={{
              false: COLORS.gray[300],
              true: COLORS.success + "50",
            }}
            thumbColor={
              canGoOnline && isOnline ? COLORS.success : COLORS.gray[100]
            }
            disabled={!canGoOnline}
          />
        </View>
        {renderSuspendedBanner()}

        {renderVerificationBanner()}

        {renderMenuSection("Account", accountMenuItems)}
        {renderMenuSection("Earnings & Performance", earningsMenuItems)}
        {renderMenuSection("Settings", settingsMenuItems)}
        {renderMenuSection("Support", supportMenuItems)}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        {profile?.createdAt && (
          <Text style={styles.memberSince}>
            Member since{" "}
            {new Date(profile.createdAt).toLocaleDateString("en-GB", {
              month: "long",
              year: "numeric",
            })}
          </Text>
        )}

        <Text style={styles.versionText}>Harvest Hub Rider v1.0.0</Text>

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
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },

  header: {
    paddingBottom: SPACING.xl,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  headerTitle: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "800",
    color: COLORS.white,
  },

  profileSection: {
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: COLORS.white,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: COLORS.white,
  },
  avatarText: {
    fontSize: FONTS.sizes.xxxl,
    fontWeight: "700",
    color: COLORS.white,
  },
  editAvatarButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: COLORS.white,
  },
  avatarStatusBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: COLORS.white,
  },
  profileName: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.white,
    marginBottom: 4,
  },
  profilePhone: {
    fontSize: FONTS.sizes.md,
    color: "rgba(255,255,255,0.8)",
    marginBottom: SPACING.sm,
  },
  vehicleInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  vehicleText: {
    fontSize: FONTS.sizes.sm,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "500",
  },

  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  statItem: {
    alignItems: "center",
  },
  statIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  statValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.white,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },

  onlineStatusCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    marginTop: -SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.md,
  },
  onlineStatusCardDisabled: {
    opacity: 0.7,
  },
  onlineStatusContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    flex: 1,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  onlineStatusTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  onlineStatusSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  verificationBanner: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    borderLeftWidth: 4,
  },
  verificationBannerContent: {
    flexDirection: "row",
    gap: SPACING.md,
    alignItems: "flex-start",
  },
  verificationBannerTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    marginBottom: 4,
  },
  verificationBannerText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },
  verificationBannerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    alignSelf: "flex-start",
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
  },
  verificationBannerBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },

  suspendedBanner: {
    flexDirection: "row",
    gap: SPACING.md,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.error + "10",
    borderRadius: BORDER_RADIUS.xl,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.error,
    alignItems: "flex-start",
  },
  suspendedTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.error,
    marginBottom: 4,
  },
  suspendedText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },

  menuSection: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[500],
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  menuCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  menuItemDisabled: {
    opacity: 0.5,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.md,
  },
  menuLabel: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: "500",
    color: COLORS.gray[800],
  },
  menuLabelDisabled: {
    color: COLORS.gray[400],
  },
  menuBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  menuBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginLeft: 56,
  },

  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.error + "10",
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.error + "30",
  },
  logoutText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.error,
  },

  memberSince: {
    textAlign: "center",
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: SPACING.md,
  },

  versionText: {
    textAlign: "center",
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: SPACING.sm,
  },

  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  notificationBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.white,
  },
});
