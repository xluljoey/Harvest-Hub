import { COLORS } from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";

export default function Index() {
  const { user, isAuthenticated, hasHydrated } = useAuthStore();

  if (!hasHydrated) {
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

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/welcome" />;
  }

  switch (user.role) {
    case "FARMER":
      return <Redirect href="/(farmer)/(tabs)" />;
    case "RIDER":
      return <Redirect href="/(rider)/(tabs)" />;
    case "BUYER":
      return <Redirect href="/(buyer)/(tabs)" />;
    default:
      return <Redirect href="/(auth)/welcome" />;
  }
}
