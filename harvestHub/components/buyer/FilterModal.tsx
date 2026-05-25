import {
    BORDER_RADIUS,
    COLORS,
    FONTS,
    SHADOWS,
    SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterState) => void;
  initialFilters?: FilterState;
}

export interface FilterState {
  category: string | null;
  priceRange: [number, number];
  sortBy: string;
  verifiedOnly: boolean;
  location: string | null;
}

const CATEGORIES = [
  "All",
  "Vegetables",
  "Fruits",
  "Grains",
  "Tubers",
  "Legumes",
  "Dairy",
];

const PRICE_RANGES = [
  { label: "Any Price", value: [0, 1000] },
  { label: "Under GH₵ 20", value: [0, 20] },
  { label: "GH₵ 20 - 50", value: [20, 50] },
  { label: "GH₵ 50 - 100", value: [50, 100] },
  { label: "Over GH₵ 100", value: [100, 1000] },
];

const SORT_OPTIONS = [
  { label: "Recommended", value: "recommended" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Rating", value: "rating" },
  { label: "Newest", value: "newest" },
];

const LOCATIONS = [
  "All Regions",
  "Greater Accra",
  "Ashanti",
  "Eastern",
  "Western",
  "Central",
  "Northern",
  "Volta",
];

const defaultFilters: FilterState = {
  category: null,
  priceRange: [0, 1000],
  sortBy: "recommended",
  verifiedOnly: false,
  location: null,
};

export default function FilterModal({
  visible,
  onClose,
  onApply,
  initialFilters = defaultFilters,
}: FilterModalProps) {
  const [filters, setFilters] = useState<FilterState>(initialFilters);

  const handleReset = () => {
    setFilters(defaultFilters);
  };

  const handleApply = () => {
    onApply(filters);
    onClose();
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.category) count++;
    if (filters.priceRange[0] !== 0 || filters.priceRange[1] !== 1000) count++;
    if (filters.sortBy !== "recommended") count++;
    if (filters.verifiedOnly) count++;
    if (filters.location) count++;
    return count;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Filters</Text>
          <TouchableOpacity onPress={handleReset}>
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Category</Text>
            <View style={styles.optionsGrid}>
              {CATEGORIES.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.optionChip,
                    (filters.category === category ||
                      (category === "All" && !filters.category)) &&
                      styles.optionChipActive,
                  ]}
                  onPress={() =>
                    setFilters({
                      ...filters,
                      category: category === "All" ? null : category,
                    })
                  }
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      (filters.category === category ||
                        (category === "All" && !filters.category)) &&
                        styles.optionChipTextActive,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Price Range</Text>
            {PRICE_RANGES.map((range, index) => (
              <TouchableOpacity
                key={index}
                style={styles.radioOption}
                onPress={() =>
                  setFilters({
                    ...filters,
                    priceRange: range.value as [number, number],
                  })
                }
              >
                <View
                  style={[
                    styles.radioOuter,
                    filters.priceRange[0] === range.value[0] &&
                      filters.priceRange[1] === range.value[1] &&
                      styles.radioOuterActive,
                  ]}
                >
                  {filters.priceRange[0] === range.value[0] &&
                    filters.priceRange[1] === range.value[1] && (
                      <View style={styles.radioInner} />
                    )}
                </View>
                <Text style={styles.radioLabel}>{range.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sort By</Text>
            {SORT_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={styles.radioOption}
                onPress={() => setFilters({ ...filters, sortBy: option.value })}
              >
                <View
                  style={[
                    styles.radioOuter,
                    filters.sortBy === option.value && styles.radioOuterActive,
                  ]}
                >
                  {filters.sortBy === option.value && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <Text style={styles.radioLabel}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location</Text>
            <View style={styles.optionsGrid}>
              {LOCATIONS.map((location) => (
                <TouchableOpacity
                  key={location}
                  style={[
                    styles.optionChip,
                    (filters.location === location ||
                      (location === "All Regions" && !filters.location)) &&
                      styles.optionChipActive,
                  ]}
                  onPress={() =>
                    setFilters({
                      ...filters,
                      location: location === "All Regions" ? null : location,
                    })
                  }
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      (filters.location === location ||
                        (location === "All Regions" && !filters.location)) &&
                        styles.optionChipTextActive,
                    ]}
                  >
                    {location}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <TouchableOpacity
              style={styles.toggleOption}
              onPress={() =>
                setFilters({ ...filters, verifiedOnly: !filters.verifiedOnly })
              }
            >
              <View style={styles.toggleInfo}>
                <Ionicons
                  name="checkmark-circle"
                  size={24}
                  color={COLORS.success}
                />
                <View style={styles.toggleTextContainer}>
                  <Text style={styles.toggleTitle}>Verified Farmers Only</Text>
                  <Text style={styles.toggleSubtitle}>
                    Show only verified and trusted farmers
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.toggle,
                  filters.verifiedOnly && styles.toggleActive,
                ]}
              >
                <View
                  style={[
                    styles.toggleKnob,
                    filters.verifiedOnly && styles.toggleKnobActive,
                  ]}
                />
              </View>
            </TouchableOpacity>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
            <Text style={styles.applyButtonText}>
              Apply Filters
              {getActiveFiltersCount() > 0 && ` (${getActiveFiltersCount()})`}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  resetText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
    fontWeight: "600",
  },
  content: {
    flex: 1,
  },
  section: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
    paddingBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },
  optionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  optionChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  optionChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optionChipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
  },
  optionChipTextActive: {
    color: COLORS.white,
    fontWeight: "600",
  },
  radioOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.gray[300],
    justifyContent: "center",
    alignItems: "center",
  },
  radioOuterActive: {
    borderColor: COLORS.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  radioLabel: {
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
  },
  toggleOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: SPACING.sm,
  },
  toggleTextContainer: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  toggleSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.gray[200],
    padding: 2,
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
  },
  toggleKnobActive: {
    transform: [{ translateX: 22 }],
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },
  applyButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.md,
    alignItems: "center",
  },
  applyButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
});
