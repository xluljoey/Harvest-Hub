/* eslint-disable @typescript-eslint/no-unused-vars */

import { getProfile } from "@/api/auth";
import { updateBuyerProfile } from "@/api/buyer";
import { AvatarInitials } from "@/components/common/AvatarInitials";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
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

const roleLabel: Record<string, string> = {
  BUYER: "Buyer",
  FARMER: "Farmer",
  RIDER: "Rider",
};

const statusLabel: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

export default function EditProfileScreen() {
  const { user, updateUser } = useAuthStore();

  const [avatarUri, setAvatarUri] = useState<string | null>(
    user?.avatar ?? null,
  );
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const fresh = await getProfile();
        updateUser(fresh);

        setAvatarUri(fresh.avatar ?? null);
        setFullName(fresh.fullName ?? "");
        setEmail(fresh.email ?? "");
        setPhone(fresh.phone ?? "");
        setUsername(fresh.username ?? "");
      } catch (e) {}
    })();
  }, [updateUser]);

  const handlePickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Toast.show({
        type: "error",
        text1: "Permission Required",
        text2: "Allow photo access to choose a picture.",
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Toast.show({
        type: "error",
        text1: "Permission Required",
        text2: "Allow camera access to take a photo.",
      });
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const showImageOptions = () => {
    Alert.alert("Change Profile Photo", "Choose an option", [
      { text: "Take Photo", onPress: handleTakePhoto },
      { text: "Choose from Library", onPress: handlePickImage },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: "Name is required",
      });
      return;
    }

    if (!phone.trim()) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: "Phone number is required",
      });
      return;
    }

    if (email.trim() && !email.includes("@")) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: "Please enter a valid email",
      });
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateBuyerProfile({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        avatarUri: avatarUri,
      });

      updateUser(updated);
      Toast.show({
        type: "success",
        text1: "Profile Updated",
        text2: "Your profile has been updated successfully",
      });

      router.back();
    } catch (e: any) {
      Toast.show({
        type: "error",
        text1: "Update Failed",
        text2: e?.response?.data?.message || "Please try again",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "-";

  const accountType = roleLabel[user?.role ?? "BUYER"] ?? "Buyer";
  const accountStatus =
    statusLabel[user?.accountStatus ?? "ACTIVE"] ?? "Active";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Edit Profile</Text>

        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={isSaving}
        >
          <Text
            style={[styles.saveBtnText, isSaving && styles.saveBtnTextDisabled]}
          >
            {isSaving ? "Saving..." : "Save"}
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={styles.avatarWrapper}
              onPress={showImageOptions}
            >
              <AvatarInitials
                fullName={fullName || "User"}
                avatar={avatarUri}
                size={120}
              />
              <View style={styles.cameraOverlay}>
                <Ionicons name="camera" size={24} color={COLORS.white} />
                <Text style={styles.changePhotoText}>Change Photo</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Personal Information</Text>

            <Field
              label="Full Name"
              icon="person-outline"
              value={fullName}
              onChangeText={setFullName}
            />
            <Field
              label="Username"
              icon="at"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
            <Field
              label="Email (Optional)"
              icon="mail-outline"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <Field
              label="Phone Number"
              icon="call-outline"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.sectionTitle}>Account</Text>

            <View style={styles.infoCard}>
              <InfoRow label="Member Since" value={memberSince} />
              <InfoRow label="Account Type" value={accountType} />
              <InfoRow label="Account Status" value={accountStatus} last />
            </View>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field(props: any) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{props.label}</Text>
      <View style={styles.inputContainer}>
        <Ionicons name={props.icon} size={20} color={COLORS.gray[400]} />
        <TextInput
          style={styles.input}
          value={props.value}
          onChangeText={props.onChangeText}
          placeholderTextColor={COLORS.gray[400]}
          autoCapitalize={props.autoCapitalize}
          keyboardType={props.keyboardType}
        />
      </View>
    </View>
  );
}

function InfoRow({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.infoRow, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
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
  closeBtn: {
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
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  saveBtnDisabled: { backgroundColor: COLORS.gray[300] },
  saveBtnText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },
  saveBtnTextDisabled: { color: COLORS.gray[500] },
  scrollContent: { paddingBottom: SPACING.xxl },
  avatarSection: { alignItems: "center", paddingVertical: SPACING.xl },
  avatarWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: "hidden",
    position: "relative",
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  changePhotoText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.white,
    fontWeight: "600",
    marginTop: 4,
  },
  formSection: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg },
  sectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[500],
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: SPACING.md,
  },
  inputGroup: { marginBottom: SPACING.md },
  inputLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "500",
    color: COLORS.gray[700],
    marginBottom: SPACING.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.md,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  infoLabel: { fontSize: FONTS.sizes.md, color: COLORS.gray[600] },
  infoValue: {
    fontSize: FONTS.sizes.md,
    fontWeight: "500",
    color: COLORS.gray[800],
  },
});
