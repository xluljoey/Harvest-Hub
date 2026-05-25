import { MarketplaceProduct } from "@/api/products";
import { COLORS, SHADOWS } from "@/constants/theme";
import { FavoriteProduct, useFavoritesStore } from "@/store/favoriteStore";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback } from "react";
import { StyleSheet, TouchableOpacity, ViewStyle } from "react-native";

type FavoriteButtonProps = {
  product: MarketplaceProduct;
  size?: number;
  style?: ViewStyle;
  variant?: "overlay" | "card" | "detail";
};

function toFavoriteProduct(
  p: MarketplaceProduct,
): Omit<FavoriteProduct, "addedAt"> {
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    unit: p.unit,
    category: p.category ?? null,
    images: p.images ?? [],
    quantity: p.quantity,
    isAvailable: p.isAvailable ?? true,
    description: p.description ?? "",
    farmerProfile: {
      id: p.farmerProfile?.id ?? "",
      farmName: p.farmerProfile?.farmName ?? "",
      location: p.farmerProfile?.location ?? "",
      region: p.farmerProfile?.region ?? "",
      rating: p.farmerProfile?.rating ?? 0,
      verificationStatus: p.farmerProfile?.verificationStatus ?? "PENDING",
      user: {
        id: p.farmerProfile?.user?.id ?? "",
        fullName: p.farmerProfile?.user?.fullName ?? "",
        avatar: p.farmerProfile?.user?.avatar ?? null,
      },
    },
  };
}

export default function FavoriteButton({
  product,
  size = 20,
  style,
  variant = "overlay",
}: FavoriteButtonProps) {
  const isFavorite = useFavoritesStore((s) => s.isFavorite(product.id));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);

  const handlePress = useCallback(() => {
    toggleFavorite(toFavoriteProduct(product));
  }, [product, toggleFavorite]);

  const containerStyle = [
    variant === "overlay" && styles.overlay,
    variant === "card" && styles.card,
    variant === "detail" && styles.detail,
    style,
  ];

  return (
    <TouchableOpacity
      style={containerStyle}
      onPress={handlePress}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Ionicons
        name={isFavorite ? "heart" : "heart-outline"}
        size={size}
        color={
          isFavorite
            ? COLORS.error
            : variant === "overlay"
              ? COLORS.white
              : COLORS.gray[800]
        }
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  overlay: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  detail: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
});
