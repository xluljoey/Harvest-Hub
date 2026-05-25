import { Stack } from "expo-router";

export default function RiderLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="delivery/request/[id]"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="delivery/[id]"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="reviews"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="order-details/[id]"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="chat/[id]"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="notifications"
        options={{
          animation: "slide_from_bottom",
          presentation: "modal",
        }}
      />

      <Stack.Screen
        name="settings/personal"
        options={{
          animation: "slide_from_bottom",
          presentation: "modal",
        }}
      />

      <Stack.Screen
        name="settings/vehicle"
        options={{
          animation: "slide_from_bottom",
          presentation: "modal",
        }}
      />

      <Stack.Screen
        name="settings/documents"
        options={{
          animation: "slide_from_bottom",
          presentation: "modal",
        }}
      />
    </Stack>
  );
}
