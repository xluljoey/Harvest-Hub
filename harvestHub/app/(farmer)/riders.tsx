import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { AvailableRider, useOrdersStore } from "@/store/ordersStore";

const VEHICLE_ICONS: Record<string, string> = {
  BICYCLE: "🚲",
  MOTORCYCLE: "🏍️",
  CAR: "🚗",
  VAN: "🚐",
  TRUCK: "🚛",
};

export default function BrowseRidersScreen() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { availableRiders, loading, fetchAvailableRiders, assignInAppRider } =
    useOrdersStore();

  const [assigning, setAssigning] = useState<string | null>(null);

  useEffect(() => {
    if (orderId) {
      fetchAvailableRiders(orderId);
    }
  }, [orderId, fetchAvailableRiders]);

  const handleMessageRider = (rider: AvailableRider) => {
    router.push({
      pathname: "/(farmer)/chat/[id]" as any,
      params: {
        id: rider.userId,
        name: rider.user.fullName,
      },
    });
  };

  const handleAssignRider = (rider: AvailableRider) => {
    if (!orderId) {
      Alert.alert("Error", "No order selected for assignment.");
      return;
    }

    Alert.alert(
      "Assign Rider",
      `Assign ${rider.user.fullName} to deliver this order?\n\nThey will be notified and can accept or decline.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Assign",
          onPress: async () => {
            setAssigning(rider.id);
            const success = await assignInAppRider(orderId, rider.id, 0);
            setAssigning(null);

            if (success) {
              Alert.alert(
                "Rider Notified",
                `${rider.user.fullName} has been notified. You'll be updated when they respond.`,
                [
                  {
                    text: "OK",
                    onPress: () => router.back(),
                  },
                ],
              );
            } else {
              Alert.alert("Error", "Failed to assign rider. Please try again.");
            }
          },
        },
      ],
    );
  };

  const handleViewProfile = (rider: AvailableRider) => {
    router.push({
      pathname: "/(farmer)/rider/[id]" as any,
      params: {
        id: rider.id,
        userId: rider.userId,
        name: rider.user.fullName,
        phone: rider.user.phone,
        vehicleType: rider.vehicleType,
        vehiclePlateNumber: rider.vehiclePlateNumber || "",
        rating: String(rider.rating),
        totalDeliveries: String(rider.totalDeliveries),
        orderId: orderId || "",
      },
    });
  };

  const renderRider = ({ item }: { item: AvailableRider }) => {
    const isAssigning = assigning === item.id;

    return (
      <View style={styles.riderCard}>
        <View style={styles.riderAvatar}>
          {item.user.avatar ? (
            <Text style={styles.riderAvatarText}>
              {item.user.fullName.charAt(0).toUpperCase()}
            </Text>
          ) : (
            <Text style={styles.riderAvatarText}>
              {item.user.fullName.charAt(0).toUpperCase()}
            </Text>
          )}
        </View>

        <View style={styles.riderInfo}>
          <Text style={styles.riderName}>{item.user.fullName}</Text>

          <View style={styles.riderMeta}>
            <Text style={styles.riderMetaText}>
              {VEHICLE_ICONS[item.vehicleType] || "🚗"} {item.vehicleType}
              {item.vehiclePlateNumber ? ` • ${item.vehiclePlateNumber}` : ""}
            </Text>
          </View>

          <View style={styles.riderStats}>
            <View style={styles.riderStat}>
              <Ionicons name="star" size={14} color="#F59E0B" />
              <Text style={styles.riderStatText}>{item.rating.toFixed(1)}</Text>
            </View>
            <View style={styles.riderStat}>
              <Ionicons
                name="bicycle-outline"
                size={14}
                color={COLORS.gray[500]}
              />
              <Text style={styles.riderStatText}>
                {item.totalDeliveries} deliveries
              </Text>
            </View>
          </View>

          <View style={styles.riderActions}>
            <TouchableOpacity
              style={styles.messageBtn}
              onPress={() => handleMessageRider(item)}
            >
              <Ionicons
                name="chatbubble-outline"
                size={16}
                color={COLORS.primary}
              />
              <Text style={styles.messageBtnText}>Message</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.viewProfileBtn}
              onPress={() => handleViewProfile(item)}
            >
              <Ionicons
                name="person-outline"
                size={16}
                color={COLORS.gray[600]}
              />
              <Text style={styles.viewProfileBtnText}>Profile</Text>
            </TouchableOpacity>

            {orderId && (
              <TouchableOpacity
                style={[styles.assignBtn, isAssigning && { opacity: 0.6 }]}
                onPress={() => handleAssignRider(item)}
                disabled={isAssigning}
              >
                {isAssigning ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons
                      name="person-add-outline"
                      size={16}
                      color={COLORS.white}
                    />
                    <Text style={styles.assignBtnText}>Assign</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="people-outline" size={64} color={COLORS.gray[300]} />
      <Text style={styles.emptyTitle}>No Riders Available</Text>
      <Text style={styles.emptyText}>
        No verified riders are available in your region right now. Try again
        later or use an external rider.
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
        </TouchableOpacity>

        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.headerTitle}>Available Riders</Text>
          {orderId && (
            <Text style={styles.headerSub}>
              For order #{orderId.slice(-8).toUpperCase()}
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => {
            if (orderId) fetchAvailableRiders(orderId);
          }}
        >
          <Ionicons name="refresh" size={20} color={COLORS.gray[600]} />
        </TouchableOpacity>
      </View>
      <View style={styles.infoBanner}>
        <Ionicons
          name="information-circle-outline"
          size={18}
          color={COLORS.primary}
        />
        <Text style={styles.infoBannerText}>
          Browse riders in your area. Message them to discuss delivery details
          before assigning.
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ marginTop: SPACING.md, color: COLORS.gray[500] }}>
            Finding riders near you…
          </Text>
        </View>
      ) : (
        <FlatList
          data={availableRiders}
          keyExtractor={(item) => item.id}
          renderItem={renderRider}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={[
            styles.listContent,
            availableRiders.length === 0 && { flex: 1 },
          ]}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  headerSub: {
    marginTop: 2,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "700",
  },

  infoBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.primary + "08",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primary + "20",
  },
  infoBannerText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    lineHeight: 20,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  listContent: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl },

  riderCard: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },
  riderAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  riderAvatarText: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "800",
    color: COLORS.primary,
  },
  riderInfo: { flex: 1 },
  riderName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  riderMeta: { marginTop: 4 },
  riderMetaText: { fontSize: FONTS.sizes.sm, color: COLORS.gray[600] },
  riderStats: { flexDirection: "row", gap: SPACING.md, marginTop: SPACING.xs },
  riderStat: { flexDirection: "row", alignItems: "center", gap: 4 },
  riderStatText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[600],
    fontWeight: "600",
  },

  riderActions: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: SPACING.md,
    flexWrap: "wrap",
  },
  messageBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary + "10",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
  },
  messageBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  viewProfileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.gray[100],
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
  },
  viewProfileBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[600],
  },
  assignBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.full,
  },
  assignBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.white,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptyText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
  },
});
