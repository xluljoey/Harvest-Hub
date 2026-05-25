/* eslint-disable @typescript-eslint/no-unused-vars */
import { getProfile } from "@/api/auth";
import { AvatarInitials } from "@/components/common/AvatarInitials";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useNotificationsStore } from "@/store/notificationsStore";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

interface MenuItem {
  icon: string;
  label: string;
  route: string;
  badge?: string;
  subtitle?: string;
  params?: Record<string, string>;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

export default function ProfileScreen() {
  const { user, updateUser, logout, isAuthenticated, token } = useAuthStore();
  const { unreadCount, fetchNotifications } = useNotificationsStore();
  const [pushNotifications, setPushNotifications] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isLoggingOut = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (isLoggingOut.current || !isAuthenticated || !token) {
        return;
      }

      let isCancelled = false;

      const fetchProfile = async () => {
        try {
          const currentState = useAuthStore.getState();
          if (!currentState.isAuthenticated || !currentState.token) {
            return;
          }

          const freshUser = await getProfile();
          if (!isCancelled && freshUser) {
            updateUser(freshUser);
          }
        } catch (error: any) {
          if (isCancelled) return;

          const status = error?.response?.status;
          const data = error?.response?.data;

          if (status === 401) {
            console.log("Session expired, token invalid");
            return;
          }

          if (status === 403) {
            if (user) {
              updateUser({
                ...user,
                accountStatus: "SUSPENDED",
                suspensionReason:
                  data?.suspensionReason || user.suspensionReason,
                suspendedAt: data?.suspendedAt || user.suspendedAt,
              });
            }
          } else {
            console.error("Failed to refresh profile:", error.message);
          }
        }
      };

      const fetchNotifs = async () => {
        try {
          const currentState = useAuthStore.getState();
          if (!currentState.isAuthenticated || !currentState.token) {
            return;
          }

          if (!isCancelled) {
            await fetchNotifications();
          }
        } catch (error: any) {
          if (isCancelled) return;
          if (error?.response?.status !== 401) {
            console.error("Fetch notifications error:", error.message);
          }
        }
      };

      fetchProfile();
      fetchNotifs();
      return () => {
        isCancelled = true;
      };
    }, [fetchNotifications, isAuthenticated, token, updateUser, user]),
  );

  const handleLogout = () => {
    isLoggingOut.current = true;

    logout();
    router.replace("/(auth)/welcome");

    Toast.show({
      type: "success",
      text1: "Logged Out",
      text2: "You have been logged out successfully",
    });
  };

  const totalOrders =
    user?.buyerProfile?.orders?.length ||
    user?.buyerProfile?._count?.orders ||
    0;

  const menuSections: MenuSection[] = [
    {
      title: "Account",
      items: [
        {
          icon: "person-outline",
          label: "Edit Profile",
          route: "/(buyer)/profile/edit",
          subtitle: "Name, email, phone",
        },
        {
          icon: "location-outline",
          label: "Delivery Addresses",
          route: "/(buyer)/profile/addresses",
          subtitle: "Manage your addresses",
          badge: user?.buyerProfile?.addresses?.length?.toString() || undefined,
        },
      ],
    },
    {
      title: "Orders",
      items: [
        {
          icon: "receipt-outline",
          label: "Order History",
          route: "/(buyer)/orders",
          subtitle: "View past orders",
          badge: totalOrders > 0 ? totalOrders.toString() : undefined,
        },
        {
          icon: "time-outline",
          label: "Pending Orders",
          route: "/(buyer)/orders",
          subtitle: "Track active orders",
          params: { tab: "pending" },
        },
      ],
    },
    {
      title: "Support",
      items: [
        {
          icon: "help-circle-outline",
          label: "Help & Support",
          route: "/(buyer)/profile/help",
          subtitle: "FAQs, contact us",
        },
        {
          icon: "chatbox-outline",
          label: "Feedback",
          route: "/(buyer)/profile/help",
          subtitle: "Rate your experience",
        },
        {
          icon: "information-circle-outline",
          label: "About",
          route: "/(buyer)/profile/about",
          subtitle: "Version, terms, privacy",
        },
      ],
    },
  ];

  const handleMenuPress = (item: MenuItem) => {
    if (item.route) {
      if (item.params) {
        router.push({
          pathname: item.route as any,
          params: item.params,
        });
      } else {
        router.push(item.route as any);
      }
    }
  };

  const stats = [
    { label: "Orders", value: totalOrders.toString(), icon: "bag-check" },
    {
      label: "Addresses",
      value: (user?.buyerProfile?.addresses?.length || 0).toString(),
      icon: "location",
    },
    { label: "Reviews", value: "0", icon: "star" },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          <View style={styles.headerActions}>
            {refreshing && (
              <ActivityIndicator
                size="small"
                color={COLORS.primary}
                style={{ marginRight: SPACING.sm }}
              />
            )}
            <TouchableOpacity
              style={styles.notificationBtn}
              onPress={() => router.push("/(buyer)/notifications")}
            >
              <Ionicons
                name="notifications-outline"
                size={24}
                color={COLORS.gray[700]}
              />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={styles.profileCard}
          onPress={() => router.push("/(buyer)/profile/edit")}
          activeOpacity={0.7}
        >
          <View style={styles.avatarContainer}>
            <AvatarInitials
              fullName={user?.fullName || "User"}
              avatar={user?.avatar ?? null}
              size={80}
            />
            <View style={styles.onlineDot} />
            <TouchableOpacity
              style={styles.cameraBtn}
              onPress={() => router.push("/(buyer)/profile/edit")}
            >
              <Ionicons name="camera" size={14} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.userName}>
              {user?.fullName || "Guest User"}
            </Text>

            {user?.email ? (
              <Text style={styles.userDetail}>
                <Ionicons
                  name="mail-outline"
                  size={12}
                  color={COLORS.gray[400]}
                />{" "}
                {user.email}
              </Text>
            ) : null}

            {user?.phone ? (
              <Text style={styles.userDetail}>
                <Ionicons
                  name="call-outline"
                  size={12}
                  color={COLORS.gray[400]}
                />{" "}
                {user.phone}
              </Text>
            ) : null}

            {user?.username ? (
              <Text style={styles.userUsername}>@{user.username}</Text>
            ) : null}
          </View>

          <View style={styles.editChip}>
            <Ionicons name="pencil" size={14} color={COLORS.primary} />
            <Text style={styles.editChipText}>Edit</Text>
          </View>
        </TouchableOpacity>

        {user?.accountStatus === "SUSPENDED" && (
          <View style={styles.suspendedBanner}>
            <View style={styles.suspendedHeader}>
              <Ionicons name="ban-outline" size={20} color={COLORS.error} />
              <Text style={styles.suspendedTitle}>Account Suspended</Text>
            </View>
            <Text style={styles.suspendedMessage}>
              Your account has been suspended. You cannot place orders.
            </Text>
            {user?.suspensionReason && (
              <View style={styles.reasonBox}>
                <Text style={styles.reasonLabel}>Reason:</Text>
                <Text style={styles.reasonText}>{user.suspensionReason}</Text>
              </View>
            )}
            <Text style={styles.contactText}>
              Contact support if you believe this is a mistake.
            </Text>
          </View>
        )}

        <View style={styles.statsCard}>
          {stats.map((stat, index) => (
            <React.Fragment key={stat.label}>
              <View style={styles.statItem}>
                <View style={styles.statIconContainer}>
                  <Ionicons
                    name={stat.icon as any}
                    size={20}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
              {index < stats.length - 1 && <View style={styles.statDivider} />}
            </React.Fragment>
          ))}
        </View>

        {user?.createdAt && (
          <View style={styles.memberSince}>
            <Ionicons
              name="calendar-outline"
              size={14}
              color={COLORS.gray[400]}
            />
            <Text style={styles.memberSinceText}>
              Member since{" "}
              {new Date(user.createdAt).toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </Text>
          </View>
        )}

        {menuSections.map((section) => (
          <View key={section.title} style={styles.menuSection}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.menuContainer}>
              {section.items.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.menuItem,
                    index === section.items.length - 1 && styles.menuItemLast,
                  ]}
                  onPress={() => handleMenuPress(item)}
                >
                  <View style={styles.menuIconContainer}>
                    <Ionicons
                      name={item.icon as any}
                      size={22}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.menuTextContainer}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    {item.subtitle && (
                      <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                    )}
                  </View>
                  {item.badge && (
                    <View style={styles.menuBadge}>
                      <Text style={styles.menuBadgeText}>{item.badge}</Text>
                    </View>
                  )}
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={COLORS.gray[400]}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.menuContainer}>
            <View style={styles.toggleItem}>
              <View style={styles.menuIconContainer}>
                <Ionicons
                  name="notifications-outline"
                  size={22}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={styles.menuLabel}>Push Notifications</Text>
                <Text style={styles.menuSubtitle}>
                  Order updates & promotions
                </Text>
              </View>
              <Switch
                value={pushNotifications}
                onValueChange={setPushNotifications}
                trackColor={{
                  false: COLORS.gray[200],
                  true: COLORS.primary + "50",
                }}
                thumbColor={
                  pushNotifications ? COLORS.primary : COLORS.gray[400]
                }
              />
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Harvest Hub v1.0.0</Text>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  notificationBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  badge: {
    position: "absolute",
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: COLORS.error,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "900",
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.md,
  },
  avatarContainer: {
    position: "relative",
  },
  onlineDot: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  cameraBtn: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  profileInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  userName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  userDetail: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 3,
  },
  userUsername: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "600",
    marginTop: 4,
    backgroundColor: COLORS.primary + "10",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: "hidden",
  },
  editChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primary + "15",
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  editChipText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.primary,
  },

  suspendedBanner: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.error + "08",
    borderWidth: 1,
    borderColor: COLORS.error + "30",
  },
  suspendedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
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

  statsCard: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  statValue: {
    fontSize: FONTS.sizes.xl,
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
    height: "80%",
    backgroundColor: COLORS.gray[200],
    alignSelf: "center",
  },
  memberSince: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.sm,
    gap: 6,
  },
  memberSinceText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },
  menuSection: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[500],
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  menuContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
  },
  menuTextContainer: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  menuLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "500",
    color: COLORS.gray[800],
  },
  menuSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  menuBadge: {
    backgroundColor: COLORS.primary,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
    marginRight: SPACING.sm,
  },
  menuBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.white,
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.error + "10",
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.error + "20",
  },
  logoutText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.error,
  },
  versionText: {
    textAlign: "center",
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: SPACING.md,
  },
});
