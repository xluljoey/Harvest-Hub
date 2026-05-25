import { COLORS, FONTS } from "@/constants/theme";
import { useRiderStore } from "@/store/riderStore";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function RiderTabsLayout() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8);
  const { profile } = useRiderStore();

  const isVerified = profile?.verificationStatus === "VERIFIED";
  const isSuspended = profile?.accountStatus === "SUSPENDED";
  const canAccessFeatures = isVerified && !isSuspended;

  const handleLockedTabPress = (
    e: { preventDefault: () => void },
    tabName: string,
  ) => {
    if (!canAccessFeatures) {
      e.preventDefault();

      if (isSuspended) {
        Alert.alert(
          "Account Suspended",
          `Your account has been suspended. ${tabName} is not available.${
            profile?.suspensionReason
              ? `\n\nReason: ${profile.suspensionReason}`
              : ""
          }\n\nContact support for assistance.`,
          [{ text: "OK" }],
        );
        return;
      }

      const isPending = profile?.verificationStatus === "PENDING";
      const isRejected = profile?.verificationStatus === "REJECTED";

      let message =
        "Your account needs to be verified before you can access this feature.";

      if (isPending) {
        message = `Your account is still pending verification. ${tabName} will be available once your account is verified.`;
      } else if (isRejected) {
        message = `Your verification was rejected. Please update your documents to access ${tabName}.`;
      }

      Alert.alert(`${tabName} Locked`, message, [{ text: "OK" }]);
    }
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.secondary,
        tabBarInactiveTintColor: COLORS.gray[400],
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopWidth: 1,
          borderTopColor: COLORS.gray[100],
          height: 65 + bottom,
          paddingBottom: 10,
          paddingTop: 10,
        },
        tabBarLabelStyle: {
          fontSize: FONTS.sizes.xs,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="orders"
        options={{
          title: "Orders",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "receipt" : "receipt-outline"}
              size={22}
              color={!canAccessFeatures ? COLORS.gray[300] : color}
            />
          ),
          tabBarLabelStyle: {
            fontSize: FONTS.sizes.xs,
            fontWeight: "600",
            color: !canAccessFeatures ? COLORS.gray[300] : undefined,
          },
        }}
        listeners={{
          tabPress: (e) => handleLockedTabPress(e, "Orders"),
        }}
      />

      <Tabs.Screen
        name="chat"
        options={{
          title: "Messages",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "chatbubbles" : "chatbubbles-outline"}
              size={22}
              color={!canAccessFeatures ? COLORS.gray[300] : color}
            />
          ),
          tabBarLabelStyle: {
            fontSize: FONTS.sizes.xs,
            fontWeight: "600",
            color: !canAccessFeatures ? COLORS.gray[300] : undefined,
          },
        }}
        listeners={{
          tabPress: (e) => handleLockedTabPress(e, "Messages"),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "person" : "person-outline"}
              size={22}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
