import { COLORS } from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useFarmerStore } from "@/store/farmerStore";
import { Stack } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

export default function FarmerLayout() {
  const { fetchProfile, isLoading, profile } = useFarmerStore();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile();
    }
  }, [fetchProfile, isAuthenticated]);

  if (isLoading && !profile) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: COLORS.background,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="add-product"
        options={{ animation: "slide_from_bottom", presentation: "modal" }}
      />
      <Stack.Screen name="edit-product/[id]" />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="orders/[id]" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="riders" />
      <Stack.Screen name="rider/[id]" />
      <Stack.Screen name="reviews" />
    </Stack>
  );
}
