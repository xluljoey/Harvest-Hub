import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    color: string;
    bg: string;
    icon: keyof typeof Ionicons.glyphMap;
    description: string;
  }
> = {
  VERIFIED: {
    label: "Verified",
    color: COLORS.success,
    bg: COLORS.success + "15",
    icon: "checkmark-circle",
    description:
      "Your documents have been verified. You can accept deliveries.",
  },
  PENDING: {
    label: "Under Review",
    color: COLORS.warning,
    bg: COLORS.warning + "15",
    icon: "time",
    description:
      "Your documents are being reviewed. This usually takes 24-48 hours.",
  },
  REJECTED: {
    label: "Rejected",
    color: COLORS.error,
    bg: COLORS.error + "15",
    icon: "close-circle",
    description: "Your documents were rejected. Please update and resubmit.",
  },
  UNVERIFIED: {
    label: "Not Submitted",
    color: COLORS.gray[500],
    bg: COLORS.gray[100],
    icon: "alert-circle",
    description: "Upload your documents to start the verification process.",
  },
};

export default function DocumentsScreen() {
  const { profile, fetchProfile } = useRiderStore();

  const [idNumber, setIdNumber] = useState("");
  const [driversLicenseNo, setDriversLicenseNo] = useState("");

  const [idDocUri, setIdDocUri] = useState<string | null>(null);
  const [idDocFile, setIdDocFile] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [licenseUri, setLicenseUri] = useState<string | null>(null);
  const [licenseFile, setLicenseFile] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const verificationStatus = profile?.verificationStatus || "UNVERIFIED";
  const isVerified = verificationStatus === "VERIFIED";
  const isPending = verificationStatus === "PENDING";
  const statusConfig =
    STATUS_CONFIG[verificationStatus] || STATUS_CONFIG.UNVERIFIED;

  const canEdit = !isVerified && !isPending;

  useEffect(() => {
    if (profile) {
      setIdNumber(profile.idNumber || "");
      setDriversLicenseNo(profile.driversLicenseNo || "");
      setIdDocUri(profile.idDocument || null);
      setLicenseUri(profile.driversLicense || null);
    }
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    const changed =
      idNumber !== (profile.idNumber || "") ||
      driversLicenseNo !== (profile.driversLicenseNo || "") ||
      idDocFile !== null ||
      licenseFile !== null;

    setHasChanges(changed);
  }, [idNumber, driversLicenseNo, idDocFile, licenseFile, profile]);

  const pickDocument = async (type: "id" | "license") => {
    if (!canEdit) {
      if (isPending) {
        Alert.alert(
          "Under Review",
          "Documents can't be changed while under review.",
        );
      } else if (isVerified) {
        Alert.alert("Already Verified", "Your documents are already verified.");
      }
      return;
    }

    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Toast.show({
        type: "error",
        text1: "Permission Required",
        text2: "Grant access to photo library.",
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0]) {
      if (type === "id") {
        setIdDocUri(result.assets[0].uri);
        setIdDocFile(result.assets[0]);
      } else {
        setLicenseUri(result.assets[0].uri);
        setLicenseFile(result.assets[0]);
      }
    }
  };

  const handleSubmit = async () => {
    if (!idNumber.trim()) {
      Toast.show({
        type: "error",
        text1: "Required",
        text2: "Enter your ID number.",
      });
      return;
    }

    if (!idDocUri) {
      Toast.show({
        type: "error",
        text1: "Required",
        text2: "Upload your ID document.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("idNumber", idNumber.trim());

      if (driversLicenseNo.trim()) {
        formData.append("driversLicenseNo", driversLicenseNo.trim());
      }

      if (idDocFile) {
        const uri = idDocFile.uri;
        const filename = uri.split("/").pop() || "id_document.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";
        formData.append("idDocument", { uri, name: filename, type } as any);
      }

      if (licenseFile) {
        const uri = licenseFile.uri;
        const filename = uri.split("/").pop() || "drivers_license.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : "image/jpeg";
        formData.append("driversLicense", { uri, name: filename, type } as any);
      }

      const res = await apiClient.put("/rider/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.success) {
        Toast.show({
          type: "success",
          text1: "Documents Submitted",
          text2:
            res.data.message ||
            "Your documents have been submitted for review.",
        });

        await fetchProfile();
        setIdDocFile(null);
        setLicenseFile(null);
        setHasChanges(false);
        setTimeout(() => router.back(), 800);
      }
    } catch (error: any) {
      Toast.show({
        type: "error",
        text1: "Submission Failed",
        text2: error.response?.data?.message || "Failed to submit documents.",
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
        <Text style={styles.headerTitle}>Documents & Verification</Text>
        {canEdit ? (
          <TouchableOpacity
            style={[
              styles.saveBtn,
              (!hasChanges || isSubmitting) && styles.saveBtnDisabled,
            ]}
            onPress={handleSubmit}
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
                Submit
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={{ width: 70 }} />
        )}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View
            style={[styles.statusBanner, { backgroundColor: statusConfig.bg }]}
          >
            <View
              style={[
                styles.statusIconCircle,
                { backgroundColor: statusConfig.color },
              ]}
            >
              <Ionicons
                name={statusConfig.icon}
                size={24}
                color={COLORS.white}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.statusLabel, { color: statusConfig.color }]}>
                {statusConfig.label}
              </Text>
              <Text style={styles.statusDescription}>
                {statusConfig.description}
              </Text>
              {verificationStatus === "REJECTED" &&
                profile?.rejectionReason && (
                  <View style={styles.rejectionReasonBox}>
                    <Text style={styles.rejectionReasonLabel}>Reason:</Text>
                    <Text style={styles.rejectionReasonText}>
                      {profile.rejectionReason}
                    </Text>
                  </View>
                )}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Ghana Card / ID Number <Text style={styles.required}>*</Text>
            </Text>
            <View
              style={[styles.inputContainer, !canEdit && styles.inputDisabled]}
            >
              <Ionicons
                name="id-card-outline"
                size={20}
                color={COLORS.gray[400]}
                style={styles.inputIcon}
              />
              <TextInput
                style={[styles.input, !canEdit && styles.inputTextDisabled]}
                value={idNumber}
                onChangeText={setIdNumber}
                placeholder="e.g. GHA-XXXXXXXXX-X"
                placeholderTextColor={COLORS.gray[400]}
                autoCapitalize="characters"
                editable={canEdit}
              />
              {!canEdit && (
                <Ionicons
                  name="lock-closed"
                  size={14}
                  color={COLORS.gray[300]}
                />
              )}
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              ID Document Photo <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity
              style={[
                styles.documentUpload,
                !canEdit && styles.documentUploadDisabled,
              ]}
              onPress={() => pickDocument("id")}
              activeOpacity={canEdit ? 0.8 : 1}
            >
              {idDocUri ? (
                <View style={styles.documentPreview}>
                  <Image
                    source={{ uri: idDocUri }}
                    style={styles.documentImage}
                  />
                  <View style={styles.documentOverlay}>
                    <View style={styles.documentStatus}>
                      <Ionicons
                        name={
                          isVerified
                            ? "checkmark-circle"
                            : isPending
                              ? "time"
                              : "cloud-upload"
                        }
                        size={16}
                        color={COLORS.white}
                      />
                      <Text style={styles.documentStatusText}>
                        {isVerified
                          ? "Verified"
                          : isPending
                            ? "Under Review"
                            : "Uploaded"}
                      </Text>
                    </View>
                    {canEdit && (
                      <View style={styles.documentChangeBtn}>
                        <Ionicons
                          name="camera"
                          size={16}
                          color={COLORS.white}
                        />
                        <Text style={styles.documentChangeBtnText}>Change</Text>
                      </View>
                    )}
                  </View>
                </View>
              ) : (
                <View style={styles.documentPlaceholder}>
                  <View style={styles.uploadIconCircle}>
                    <Ionicons
                      name="cloud-upload-outline"
                      size={28}
                      color={COLORS.gray[400]}
                    />
                  </View>
                  <Text style={styles.uploadTitle}>Upload ID Document</Text>
                  <Text style={styles.uploadSubtitle}>
                    Ghana Card, Passport, or Voter ID
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Driver&apos;s License Number{" "}
              <Text style={styles.optionalText}>(if applicable)</Text>
            </Text>
            <View
              style={[styles.inputContainer, !canEdit && styles.inputDisabled]}
            >
              <Ionicons
                name="car-outline"
                size={20}
                color={COLORS.gray[400]}
                style={styles.inputIcon}
              />
              <TextInput
                style={[styles.input, !canEdit && styles.inputTextDisabled]}
                value={driversLicenseNo}
                onChangeText={setDriversLicenseNo}
                placeholder="e.g. DL-XXXXXXXX"
                placeholderTextColor={COLORS.gray[400]}
                autoCapitalize="characters"
                editable={canEdit}
              />
              {!canEdit && (
                <Ionicons
                  name="lock-closed"
                  size={14}
                  color={COLORS.gray[300]}
                />
              )}
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Driver&apos;s License Photo{" "}
              <Text style={styles.optionalText}>(if applicable)</Text>
            </Text>
            <TouchableOpacity
              style={[
                styles.documentUpload,
                !canEdit && styles.documentUploadDisabled,
              ]}
              onPress={() => pickDocument("license")}
              activeOpacity={canEdit ? 0.8 : 1}
            >
              {licenseUri ? (
                <View style={styles.documentPreview}>
                  <Image
                    source={{ uri: licenseUri }}
                    style={styles.documentImage}
                  />
                  <View style={styles.documentOverlay}>
                    <View style={styles.documentStatus}>
                      <Ionicons
                        name={
                          isVerified
                            ? "checkmark-circle"
                            : isPending
                              ? "time"
                              : "cloud-upload"
                        }
                        size={16}
                        color={COLORS.white}
                      />
                      <Text style={styles.documentStatusText}>
                        {isVerified
                          ? "Verified"
                          : isPending
                            ? "Under Review"
                            : "Uploaded"}
                      </Text>
                    </View>
                    {canEdit && (
                      <View style={styles.documentChangeBtn}>
                        <Ionicons
                          name="camera"
                          size={16}
                          color={COLORS.white}
                        />
                        <Text style={styles.documentChangeBtnText}>Change</Text>
                      </View>
                    )}
                  </View>
                </View>
              ) : (
                <View style={styles.documentPlaceholder}>
                  <View style={styles.uploadIconCircle}>
                    <Ionicons
                      name="cloud-upload-outline"
                      size={28}
                      color={COLORS.gray[400]}
                    />
                  </View>
                  <Text style={styles.uploadTitle}>
                    Upload Driver&apos;s License
                  </Text>
                  <Text style={styles.uploadSubtitle}>
                    Front side of your license
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
          <View style={styles.infoNote}>
            <Ionicons
              name="information-circle"
              size={20}
              color={COLORS.info || "#3B82F6"}
            />
            <Text style={styles.infoNoteText}>
              {canEdit
                ? "Submitting new documents will reset your verification status and take you offline until re-verified."
                : isPending
                  ? "You'll be notified once the review is complete."
                  : isVerified
                    ? "If you need to update documents, contact support."
                    : "Upload all required documents to begin verification."}
            </Text>
          </View>
          {canEdit && hasChanges && (
            <TouchableOpacity
              style={[
                styles.submitButton,
                isSubmitting && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Ionicons
                    name="cloud-upload"
                    size={20}
                    color={COLORS.white}
                  />
                  <Text style={styles.submitButtonText}>
                    Submit for Verification
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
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
  content: { padding: SPACING.lg, paddingBottom: SPACING.xxl * 2 },

  statusBanner: {
    flexDirection: "row",
    gap: SPACING.md,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.xl,
    alignItems: "flex-start",
  },
  statusIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  statusLabel: { fontSize: FONTS.sizes.lg, fontWeight: "800", marginBottom: 4 },
  statusDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },
  rejectionReasonBox: {
    marginTop: SPACING.sm,
    padding: SPACING.sm,
    backgroundColor: COLORS.error + "10",
    borderRadius: BORDER_RADIUS.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
  },
  rejectionReasonLabel: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.error,
    marginBottom: 2,
  },
  rejectionReasonText: { fontSize: FONTS.sizes.sm, color: COLORS.gray[700] },

  inputGroup: { marginBottom: SPACING.lg },
  inputLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
  },
  required: { color: COLORS.error },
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
  inputDisabled: {
    backgroundColor: COLORS.gray[50],
    borderColor: COLORS.gray[100],
  },
  inputIcon: { marginRight: SPACING.sm },
  input: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    paddingVertical: SPACING.md,
  },
  inputTextDisabled: { color: COLORS.gray[400] },

  documentUpload: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: COLORS.gray[200],
    borderStyle: "dashed",
  },
  documentUploadDisabled: { borderStyle: "solid", opacity: 0.8 },
  documentPreview: { position: "relative" },
  documentImage: { width: "100%", height: 200 },
  documentOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  documentStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
  },
  documentStatusText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.white,
  },
  documentChangeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.md,
  },
  documentChangeBtnText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.white,
  },
  documentPlaceholder: {
    width: "100%",
    height: 160,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.gray[50],
  },
  uploadIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  uploadTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  uploadSubtitle: {
    marginTop: 4,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
  },

  infoNote: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: (COLORS.info || "#3B82F6") + "10",
    borderRadius: BORDER_RADIUS.xl,
    alignItems: "flex-start",
    marginBottom: SPACING.lg,
  },
  infoNoteText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },

  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.secondary,
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.md,
  },
  submitButtonDisabled: { opacity: 0.7 },
  submitButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
});
