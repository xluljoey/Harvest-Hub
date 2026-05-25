import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

interface StarRatingProps {
  rating: number;
  size?: number;
  color?: string;
  editable?: boolean;
  onRate?: (rating: number) => void;
}

export default function StarRating({
  rating,
  size = 24,
  color = "#F59E0B",
  editable = false,
  onRate,
}: StarRatingProps) {
  const stars = [1, 2, 3, 4, 5];

  return (
    <View style={styles.container}>
      {stars.map((star) => {
        const iconName =
          star <= rating
            ? "star"
            : star - 0.5 <= rating
              ? "star-half"
              : "star-outline";

        if (editable) {
          return (
            <TouchableOpacity
              key={star}
              onPress={() => onRate?.(star)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Ionicons name={iconName} size={size} color={color} />
            </TouchableOpacity>
          );
        }

        return (
          <Ionicons key={star} name={iconName} size={size} color={color} />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
