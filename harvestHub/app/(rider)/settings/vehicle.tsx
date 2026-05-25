import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import apiClient from "@/api/clients";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useRiderStore } from "@/store/riderStore";

const VEHICLE_TYPES = [
  { key: "BICYCLE", label: "Bicycle", icon: "bicycle" as const },
  { key: "MOTORCYCLE", label: "Motorcycle", icon: "bicycle" as const },
  { key: "CAR", label: "Car", icon: "car" as const },
  { key: "VAN", label: "Van", icon: "bus" as const },
  { key: "TRUCK", label: "Truck", icon: "bus" as const },
];

const REGIONS = [
  { key: "GREATER_ACCRA", label: "Greater Accra" },
  { key: "ASHANTI", label: "Ashanti" },
  { key: "WESTERN", label: "Western" },
  { key: "EASTERN", label: "Eastern" },
  { key: "CENTRAL", label: "Central" },
  { key: "VOLTA", label: "Volta" },
  { key: "NORTHERN", label: "Northern" },
  { key: "UPPER_EAST", label: "Upper East" },
  { key: "UPPER_WEST", label: "Upper West" },
  { key: "BONO", label: "Bono" },
  { key: "BONO_EAST", label: "Bono East" },
  { key: "AHAFO", label: "Ahafo" },
  { key: "SAVANNAH", label: "Savannah" },
  { key: "NORTH_EAST", label: "North East" },
  { key: "WESTERN_NORTH", label: "Western North" },
  { key: "OTI", label: "Oti" },
];

export default function VehicleDetailsScreen() {
  const { profile, fetchProfile } = useRiderStore();

  const [vehicleType, setVehicleType] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [location, setLocation] = useState("");
  const [vehicleImageUri, setVehicleImageUri] = useState<string | null>(null);
  const [vehicleImageFile, setVehicleImageFile] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [showRegionPicker, setShowRegionPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (profile) {
      setVehicleType(profile.vehicleType || "");
      setPlateNumber(profile.vehiclePlateNumber || "");
      setRegion(profile.region || "");
      setCity(profile.city || "");
      setLocation(profile.location || "");
      setVehicleImageUri(profile.vehicleImage || null);
    }
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    const changed =
      vehicleType !== (profile.vehicleType || "") ||
      plateNumber !== (profile.vehiclePlateNumber || "") ||
      region !== (profile.region || "") ||
      city !== (profile.city || "") ||
      location !== (profile.location || "") ||
      vehicleImageFile !== null;

    setHasChanges(changed);
  }, [
    vehicleType,
    plateNumber,
    region,
    city,
    location,
    vehicleImageFile,
    profile,
  ]);

  const pickVehicleImage = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Toast.show({
        type: "error",
        text1: "Permission Required",
        text2: "Please grant access to your photo library.",
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setVehicleImageUri(result.assets[0].uri);
      setVehicleImageFile(result.assets[0]);
    }
  };

  const handleSave = async () => {
    if (!vehicleType) {
      Toast.show({
        type: "error",
        text1: "Required",
        text2: "Select a vehicle type.",
      });
      return;
    }
    if (!city.trim()) {
      Toast.show({
        type: "error",
        text1: "Required",
        text2: "Enter your city.",
      });
      return;
    }
    if (!region) {
      Toast.show({
        type: "error",
        text1: "Required",
        text2: "Select your region.",
      });
      return;
    }
    if (!location.trim()) {
      Toast.show({
        type: "error",
        text1: "Required",
        text2: "Enter your location/area.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("vehicleType", vehicleType);
      formData.append("vehiclePlateNumber", plateNumber.trim());
      formData.append("region", region);
      formData.append("city", city.trim());
      formData.append("location", location.trim());

      if (vehicleImageFile) {
        const uri = vehicleImageFile.uri;
        const filename = uri.split("/").pop() || "vehicle.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";

        formData.append("vehicleImage", {
          uri,
          name: filename,
          type,
        } as any);
      }

      const res = await apiClient.put("/rider/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.success) {
        Toast.show({
          type: "success",
          text1: "Vehicle Updated",
          text2: res.data.message || "Vehicle details saved successfully.",
        });

        await fetchProfile();
        setVehicleImageFile(null);
        setHasChanges(false);
        setTimeout(() => router.back(), 500);
      }
    } catch (error: any) {
      Toast.show({
        type: "error",
        text1: "Update Failed",
        text2:
          error.response?.data?.message || "Failed to update vehicle details.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => router.back()}
        >
          <Ionicons name="close" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vehicle Details</Text>
        <TouchableOpacity
          style={[
            styles.saveBtn,
            (!hasChanges || isSubmitting) && styles.saveBtnDisabled,
          ]}
          onPress={handleSave}
          disabled={!hasChanges || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <Text
              style={[
                styles.saveBtnText,
                (!hasChanges || isSubmitting) && styles.saveBtnTextDisabled,
              ]}
            >
              Save
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Vehicle Type</Text>
            <View style={styles.vehicleTypeGrid}>
              {VEHICLE_TYPES.map((vt) => (
                <TouchableOpacity
                  key={vt.key}
                  style={[
                    styles.vehicleTypeCard,
                    vehicleType === vt.key && styles.vehicleTypeCardActive,
                  ]}
                  onPress={() => setVehicleType(vt.key)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={vt.icon}
                    size={24}
                    color={
                      vehicleType === vt.key
                        ? COLORS.secondary
                        : COLORS.gray[400]
                    }
                  />
                  <Text
                    style={[
                      styles.vehicleTypeLabel,
                      vehicleType === vt.key && styles.vehicleTypeLabelActive,
                    ]}
                  >
                    {vt.label}
                  </Text>
                  {vehicleType === vt.key && (
                    <View style={styles.vehicleTypeCheck}>
                      <Ionicons
                        name="checkmark"
                        size={12}
                        color={COLORS.white}
                      />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Plate Number{" "}
              <Text style={styles.optionalText}>(if applicable)</Text>
            </Text>
            <View style={styles.inputContainer}>
              <Ionicons
                name="card-outline"
                size={20}
                color={COLORS.gray[400]}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={plateNumber}
                onChangeText={setPlateNumber}
                placeholder="e.g. GR-1234-22"
                placeholderTextColor={COLORS.gray[400]}
                autoCapitalize="characters"
              />
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Vehicle Photo <Text style={styles.optionalText}>(optional)</Text>
            </Text>
            <TouchableOpacity
              style={styles.imagePickerContainer}
              onPress={pickVehicleImage}
              activeOpacity={0.8}
            >
              {vehicleImageUri ? (
                <Image
                  source={{ uri: vehicleImageUri }}
                  style={styles.vehicleImage}
                />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Ionicons
                    name="camera-outline"
                    size={32}
                    color={COLORS.gray[300]}
                  />
                  <Text style={styles.imagePlaceholderText}>
                    Add vehicle photo
                  </Text>
                </View>
              )}
              <View style={styles.imageEditBadge}>
                <Ionicons name="pencil" size={14} color={COLORS.white} />
              </View>
            </TouchableOpacity>
          </View>
          <View style={styles.sectionDivider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Operating Location</Text>
            <View style={styles.dividerLine} />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Region</Text>
            <TouchableOpacity
              style={styles.inputContainer}
              onPress={() => setShowRegionPicker(!showRegionPicker)}
              activeOpacity={0.7}
            >
              <Ionicons
                name="map-outline"
                size={20}
                color={COLORS.gray[400]}
                style={styles.inputIcon}
              />
              <Text
                style={[
                  styles.input,
                  { paddingVertical: SPACING.md },
                  !region && { color: COLORS.gray[400] },
                ]}
              >
                {region
                  ? REGIONS.find((r) => r.key === region)?.label || region
                  : "Select your region"}
              </Text>
              <Ionicons
                name={showRegionPicker ? "chevron-up" : "chevron-down"}
                size={20}
                color={COLORS.gray[400]}
              />
            </TouchableOpacity>

            {showRegionPicker && (
              <View style={styles.pickerDropdown}>
                <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                  {REGIONS.map((r) => (
                    <TouchableOpacity
                      key={r.key}
                      style={[
                        styles.pickerOption,
                        region === r.key && styles.pickerOptionActive,
                      ]}
                      onPress={() => {
                        setRegion(r.key);
                        setShowRegionPicker(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerOptionText,
                          region === r.key && styles.pickerOptionTextActive,
                        ]}
                      >
                        {r.label}
                      </Text>
                      {region === r.key && (
                        <Ionicons
                          name="checkmark"
                          size={18}
                          color={COLORS.secondary}
                        />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>City / Town</Text>
            <View style={styles.inputContainer}>
              <Ionicons
                name="business-outline"
                size={20}
                color={COLORS.gray[400]}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={city}
                onChangeText={setCity}
                placeholder="e.g. Accra"
                placeholderTextColor={COLORS.gray[400]}
                autoCapitalize="words"
              />
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Specific Area / Landmark</Text>
            <View style={styles.inputContainer}>
              <Ionicons
                name="location-outline"
                size={20}
                color={COLORS.gray[400]}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={location}
                onChangeText={setLocation}
                placeholder="e.g. East Legon, Madina"
                placeholderTextColor={COLORS.gray[400]}
                autoCapitalize="words"
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  saveBtn: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.lg,
    minWidth: 70,
    alignItems: "center",
  },
  saveBtnDisabled: { backgroundColor: COLORS.gray[200] },
  saveBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
  saveBtnTextDisabled: { color: COLORS.gray[400] },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xxl },

  inputGroup: { marginBottom: SPACING.lg },
  inputLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
  },
  optionalText: { fontWeight: "400", color: COLORS.gray[400] },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    ...SHADOWS.sm,
  },
  inputIcon: { marginRight: SPACING.sm },
  input: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    paddingVertical: SPACING.md,
  },

  vehicleTypeGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  vehicleTypeCard: {
    width: "31%",
    alignItems: "center",
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 2,
    borderColor: COLORS.gray[200],
    position: "relative",
    ...SHADOWS.sm,
  },
  vehicleTypeCardActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondary + "08",
  },
  vehicleTypeLabel: {
    marginTop: SPACING.xs,
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.gray[500],
  },
  vehicleTypeLabelActive: { color: COLORS.secondary, fontWeight: "700" },
  vehicleTypeCheck: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
  },
  imagePickerContainer: {
    position: "relative",
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: COLORS.gray[200],
    borderStyle: "dashed",
  },
  vehicleImage: { width: "100%", height: 180, borderRadius: BORDER_RADIUS.xl },
  imagePlaceholder: {
    width: "100%",
    height: 180,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.gray[50],
  },
  imagePlaceholderText: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
  },
  imageEditBadge: {
    position: "absolute",
    bottom: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.secondary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.white,
  },

  sectionDivider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: SPACING.lg,
    gap: SPACING.md,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.gray[200] },
  dividerText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[400],
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  pickerDropdown: {
    marginTop: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    ...SHADOWS.md,
  },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[50],
  },
  pickerOptionActive: { backgroundColor: COLORS.secondary + "08" },
  pickerOptionText: { fontSize: FONTS.sizes.md, color: COLORS.gray[700] },
  pickerOptionTextActive: { color: COLORS.secondary, fontWeight: "700" },
});
