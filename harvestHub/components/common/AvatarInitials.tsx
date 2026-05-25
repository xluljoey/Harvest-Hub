import { COLORS } from "@/constants/theme";
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";

interface AvatarInitialsProps {
  fullName: string;
  avatar?: string | null;
  size?: number;
  fontSize?: number;
}

const getInitials = (name: string): string => {
  if (!name || !name.trim()) return "?";

  const words = name.trim().split(/\s+/);

  return words
    .slice(0, 3)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
};

const getColorFromName = (name: string): string => {
  const colors = [
    "#4CAF50",
    "#2196F3",
    "#FF9800",
    "#9C27B0",
    "#F44336",
    "#00BCD4",
    "#FF5722",
    "#3F51B5",
    "#009688",
    "#E91E63",
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

export const AvatarInitials: React.FC<AvatarInitialsProps> = ({
  fullName,
  avatar,
  size = 80,
  fontSize,
}) => {
  const initials = getInitials(fullName);
  const bgColor = getColorFromName(fullName);
  const computedFontSize = fontSize ?? size * 0.35;

  const hasAvatar = typeof avatar === "string" && avatar.trim().length > 0;

  if (hasAvatar) {
    return (
      <Image
        source={{ uri: avatar }}
        style={[
          styles.image,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.initialsContainer,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bgColor,
        },
      ]}
    >
      <Text style={[styles.initialsText, { fontSize: computedFontSize }]}>
        {initials}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    borderWidth: 3,
    borderColor: "rgba(76, 175, 80, 0.3)",
  },
  initialsContainer: {
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  initialsText: {
    color: COLORS.white,
    fontWeight: "700",
    letterSpacing: 1,
  },
});

export default AvatarInitials;
