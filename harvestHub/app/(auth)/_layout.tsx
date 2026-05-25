import { COLORS } from "@/constants/theme";
import { Stack } from "expo-router";

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="farmer-register" />
      <Stack.Screen name="rider-register" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="verification-pending" />
    </Stack>
  );
}
