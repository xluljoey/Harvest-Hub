import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Product } from "../../types";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - SPACING.lg * 2 - SPACING.md) / 2;

interface ProductCardProps {
  product: Product;
  onPress: () => void;
  onFavoritePress: () => void;
  isFavorite: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onPress,
  onFavoritePress,
  isFavorite,
}) => {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: product.images[0] }}
          style={styles.image}
          resizeMode="cover"
        />

        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={onFavoritePress}
        >
          <Ionicons
            name={isFavorite ? "heart" : "heart-outline"}
            size={20}
            color={isFavorite ? COLORS.error : COLORS.white}
          />
        </TouchableOpacity>

        {product.quantity < 10 && product.quantity > 0 && (
          <View style={styles.stockBadge}>
            <Text style={styles.stockText}>Only {product.quantity} left</Text>
          </View>
        )}

        {product.quantity === 0 && (
          <View style={[styles.stockBadge, styles.outOfStock]}>
            <Text style={styles.stockText}>Out of Stock</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.category}>{product.category}</Text>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>

        {product.farmer && (
          <View style={styles.farmerRow}>
            <Ionicons
              name="person-circle-outline"
              size={14}
              color={COLORS.gray[500]}
            />
            <Text style={styles.farmerName} numberOfLines={1}>
              {product.farmer.farmName}
            </Text>
            {product.farmer.verificationStatus === "verified" && (
              <Ionicons
                name="checkmark-circle"
                size={14}
                color={COLORS.success}
              />
            )}
          </View>
        )}

        <View style={styles.priceRow}>
          <Text style={styles.price}>
            GH₵ {product.price.toFixed(2)}
            <Text style={styles.unit}>/{product.unit}</Text>
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  imageContainer: {
    position: "relative",
  },
  image: {
    width: "100%",
    height: CARD_WIDTH,
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderTopRightRadius: BORDER_RADIUS.lg,
  },
  favoriteButton: {
    position: "absolute",
    top: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: BORDER_RADIUS.full,
    padding: SPACING.xs,
  },
  stockBadge: {
    position: "absolute",
    bottom: SPACING.sm,
    left: SPACING.sm,
    backgroundColor: COLORS.warning,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  outOfStock: {
    backgroundColor: COLORS.error,
  },
  stockText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.white,
    fontWeight: "600",
  },
  content: {
    padding: SPACING.sm,
  },
  category: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "500",
    textTransform: "uppercase",
  },
  name: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginTop: 2,
  },
  farmerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.xs,
    gap: 4,
  },
  farmerName: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    flex: 1,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.sm,
  },
  price: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.primary,
  },
  unit: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "400",
    color: COLORS.gray[500],
  },
});
