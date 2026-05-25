import { Stack } from "expo-router";

export default function BuyerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="product/[id]"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="checkout"
        options={{
          animation: "slide_from_bottom",
          presentation: "modal",
        }}
      />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen
        name="categories"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="farmers"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="products"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="farmer/[id]"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="notifications"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="search"
        options={{
          animation: "fade",
        }}
      />

      <Stack.Screen
        name="profile/edit"
        options={{
          animation: "slide_from_bottom",
          presentation: "modal",
        }}
      />

      <Stack.Screen
        name="profile/addresses"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="profile/orders"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="profile/help"
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="profile/about"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="order-success"
        options={{
          animation: "slide_from_right",
        }}
      />

      <Stack.Screen
        name="order/[orderId]"
        options={{
          animation: "slide_from_right",
        }}
      />
    </Stack>
  );
}
