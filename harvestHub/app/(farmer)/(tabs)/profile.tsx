import { farmerApi } from "@/api/farmer";
import { AvatarInitials } from "@/components/common/AvatarInitials";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import VerificationBanner from "@/components/farmer/VerificationBanner";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { useFarmerStore } from "@/store/farmerStore";
import { useNotificationsStore } from "@/store/notificationsStore";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

const MOMO_PROVIDERS = [
  { id: "mtn", name: "MTN Mobile Money", color: "#FFCC00" },
  { id: "vodafone", name: "Vodafone Cash", color: "#E60000" },
  { id: "airteltigo", name: "AirtelTigo Money", color: "#FF0000" },
];

const REGIONS = [
  { value: "GREATER_ACCRA", label: "Greater Accra" },
  { value: "ASHANTI", label: "Ashanti" },
  { value: "WESTERN", label: "Western" },
  { value: "EASTERN", label: "Eastern" },
  { value: "CENTRAL", label: "Central" },
  { value: "NORTHERN", label: "Northern" },
  { value: "VOLTA", label: "Volta" },
  { value: "UPPER_EAST", label: "Upper East" },
  { value: "UPPER_WEST", label: "Upper West" },
  { value: "BONO", label: "Bono" },
  { value: "BONO_EAST", label: "Bono East" },
  { value: "AHAFO", label: "Ahafo" },
  { value: "WESTERN_NORTH", label: "Western North" },
  { value: "OTI", label: "Oti" },
  { value: "SAVANNAH", label: "Savannah" },
  { value: "NORTH_EAST", label: "North East" },
];

function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.sheetOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity style={styles.sheetCard} activeOpacity={1}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.sheetCloseBtn}>
              <Ionicons name="close" size={22} color={COLORS.gray[600]} />
            </TouchableOpacity>
          </View>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              {children}
              <View style={{ height: 16 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

function MenuItem({
  icon,
  label,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={styles.menuIconContainer}>
        <Ionicons name={icon} size={22} color={COLORS.primary} />
      </View>
      <View style={styles.menuTextContainer}>
        <Text style={styles.menuLabel}>{label}</Text>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.gray[400]} />
    </TouchableOpacity>
  );
}

export default function FarmerProfileScreen() {
  const { logout } = useAuthStore();
  const { isAuthenticated, token } = useAuthStore();
  const { profile, isLoading, fetchProfile, isVerified } = useFarmerStore();

  const [regionPickerVisible, setRegionPickerVisible] = useState(false);
  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [payoutVisible, setPayoutVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [supportVisible, setSupportVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const { unreadCount, fetchUnreadCount, fetchNotifications } =
    useNotificationsStore();

  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [payoutLoading, setPayoutLoading] = useState(false);

  const [editForm, setEditForm] = useState({
    fullName: "",
    farmName: "",
    location: "",
    region: "",
    bio: "",
  });

  const [selectedAvatar, setSelectedAvatar] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [selectedIdDoc, setSelectedIdDoc] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [selectedFarmImages, setSelectedFarmImages] = useState<
    ImagePicker.ImagePickerAsset[]
  >([]);

  const [payoutForm, setPayoutForm] = useState({
    momoProvider: "mtn",
    momoNumber: "",
    momoName: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated && token) {
        fetchUnreadCount();
      }
    }, [fetchUnreadCount, isAuthenticated, token]),
  );

  const handleNotificationPress = useCallback(() => {
    fetchNotifications();
    router.push("/(farmer)/notifications");
  }, [fetchNotifications]);

  const user = profile?.user;
  const fullName = user?.fullName ?? "Farmer";
  const avatar = user?.avatar ?? null;
  const email = user?.email;
  const phone = user?.phone;
  const username = user?.username;
  const farmName = profile?.farmName ?? "My Farm";
  const location = profile?.location ?? "";
  const region = profile?.region ?? "";
  const bio = profile?.bio ?? "";
  const rating = profile?.rating ?? 0;
  const totalSales = profile?.totalSales ?? 0;
  const verificationStatus = profile?.verificationStatus ?? "PENDING";
  const productsCount =
    profile?._count?.products ?? profile?.products?.length ?? 0;
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : null;

  const locationDisplay = [
    location,
    REGIONS.find((r) => r.value === region)?.label || region,
  ]
    .filter(Boolean)
    .join(", ");

  const verified = isVerified();
  const isRejected = verificationStatus === "REJECTED";
  const canEditAll = !verified;

  const getMomoProviderName = (providerId: string | undefined) => {
    if (!providerId) return null;
    const provider = MOMO_PROVIDERS.find((p) => p.id === providerId);
    return provider?.name || providerId.toUpperCase();
  };

  const getPayoutSubtitle = () => {
    if (profile?.momoNumber && profile?.momoProvider) {
      return `${getMomoProviderName(profile.momoProvider)} • ${profile.momoNumber}`;
    }
    return "Set up your MoMo payout";
  };

  const handleLogout = () => {
    logout();
    router.replace("/(auth)/welcome");
    Toast.show({
      type: "success",
      text1: "Logged Out",
      text2: "You have been logged out successfully",
    });
  };

  const openPayoutModal = async () => {
    setErrors({});
    setPayoutLoading(true);
    setPayoutVisible(true);

    try {
      const details = await farmerApi.getPayoutDetails();

      if (details.hasPayoutDetails && details.momo) {
        setPayoutForm({
          momoProvider: details.momo.provider || "mtn",
          momoNumber: details.momo.number || "",
          momoName: details.momo.name || "",
        });
      } else {
        setPayoutForm({
          momoProvider: profile?.momoProvider || "mtn",
          momoNumber: profile?.momoNumber || "",
          momoName: profile?.momoName || "",
        });
      }
    } catch (error) {
      console.error("Failed to load payout details:", error);

      setPayoutForm({
        momoProvider: profile?.momoProvider || "mtn",
        momoNumber: profile?.momoNumber || "",
        momoName: profile?.momoName || "",
      });
    } finally {
      setPayoutLoading(false);
    }
  };

  const pickImage = async (type: "avatar" | "idDocument" | "farmImages") => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: type === "farmImages",
      selectionLimit: type === "farmImages" ? 4 : 1,
      quality: 0.8,
    });

    if (!result.canceled) {
      if (type === "avatar") {
        setSelectedAvatar(result.assets[0]);
      } else if (type === "idDocument") {
        setSelectedIdDoc(result.assets[0]);
      } else {
        setSelectedFarmImages(result.assets.slice(0, 4));
      }
    }
  };

  const openEditProfile = () => {
    setErrors({});
    setSelectedAvatar(null);
    setSelectedIdDoc(null);
    setSelectedFarmImages([]);
    setEditForm({
      fullName: user?.fullName ?? "",
      farmName: profile?.farmName ?? "",
      location: profile?.location ?? "",
      region: profile?.region ?? "",
      bio: profile?.bio ?? "",
    });
    setEditProfileVisible(true);
  };

  const validateEditProfile = () => {
    const e: Record<string, string> = {};

    if (canEditAll) {
      if (!editForm.fullName.trim()) e.fullName = "Full name is required";
      if (!editForm.farmName.trim()) e.farmName = "Farm name is required";
      if (!editForm.location.trim()) e.location = "Location is required";
      if (!editForm.region) e.region = "Region is required";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const saveEditProfile = async () => {
    if (!validateEditProfile()) return;
    setSaving(true);
    try {
      const formData = new FormData();

      if (canEditAll) {
        formData.append("fullName", editForm.fullName.trim());
        formData.append("farmName", editForm.farmName.trim());
        formData.append("location", editForm.location.trim());
        formData.append("region", editForm.region);
      }

      if (editForm.bio.trim()) {
        formData.append("bio", editForm.bio.trim());
      } else {
        formData.append("bio", "");
      }

      if (selectedAvatar) {
        const uri = selectedAvatar.uri;
        const name = uri.split("/").pop() || "avatar.jpg";
        formData.append("avatar", {
          uri,
          name,
          type: "image/jpeg",
        } as any);
      }

      if (canEditAll && selectedIdDoc) {
        const uri = selectedIdDoc.uri;
        const name = uri.split("/").pop() || "id-document.jpg";
        formData.append("idDocument", {
          uri,
          name,
          type: "image/jpeg",
        } as any);
      }

      if (canEditAll && selectedFarmImages.length > 0) {
        selectedFarmImages.forEach((img, index) => {
          const uri = img.uri;
          const name = uri.split("/").pop() || `farm-${index}.jpg`;
          formData.append("farmImages", {
            uri,
            name,
            type: "image/jpeg",
          } as any);
        });
      }

      await farmerApi.updateProfile(formData);
      await fetchProfile();
      setEditProfileVisible(false);

      Toast.show({
        type: "success",
        text1: "Profile Updated",
        text2:
          isRejected && (selectedIdDoc || selectedFarmImages.length > 0)
            ? "Documents resubmitted for verification"
            : "Your profile has been updated successfully",
      });
    } catch (error: any) {
      const message =
        error.response?.data?.message || "Failed to update profile";
      Toast.show({
        type: "error",
        text1: "Update Failed",
        text2: message,
      });
    } finally {
      setSaving(false);
    }
  };

  const validatePayout = () => {
    const e: Record<string, string> = {};

    if (!payoutForm.momoProvider) {
      e.momoProvider = "Please select a network";
    }
    if (!payoutForm.momoNumber.trim()) {
      e.momoNumber = "MoMo number is required";
    } else if (
      !/^(\+233|0)[0-9]{9}$/.test(payoutForm.momoNumber.replace(/\s/g, ""))
    ) {
      e.momoNumber = "Please enter a valid Ghana phone number";
    }
    if (!payoutForm.momoName.trim()) {
      e.momoName = "Account name is required";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const savePayout = async () => {
    if (!validatePayout()) return;
    setSaving(true);

    try {
      await farmerApi.updatePayoutDetails({
        momoProvider: payoutForm.momoProvider,
        momoNumber: payoutForm.momoNumber.replace(/\s/g, "").trim(),
        momoName: payoutForm.momoName.trim(),
      });

      await fetchProfile();
      setPayoutVisible(false);

      Toast.show({
        type: "success",
        text1: "Payout Details Saved",
        text2: "Your MoMo payout information has been updated",
      });
    } catch (error: any) {
      const message =
        error.response?.data?.message || "Failed to save payout details";
      Toast.show({
        type: "error",
        text1: "Save Failed",
        text2: message,
      });
    } finally {
      setSaving(false);
    }
  };

  const stats = [
    { label: "Products", value: productsCount.toString(), icon: "leaf" },
    {
      label: "Sales",
      value: `GH₵${totalSales.toLocaleString()}`,
      icon: "cash",
    },
    {
      label: "Rating",
      value: rating > 0 ? rating.toFixed(1) : "N/A",
      icon: "star",
    },
  ];

  if (isLoading && !profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const regionLabel =
    REGIONS.find((r) => r.value === editForm.region)?.label || "Select region";

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={handleNotificationPress}
          >
            <Ionicons
              name="notifications-outline"
              size={24}
              color={COLORS.gray[700]}
            />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.profileCard}
          onPress={openEditProfile}
          activeOpacity={0.7}
        >
          <View style={styles.avatarContainer}>
            <AvatarInitials fullName={fullName} avatar={avatar} size={90} />
            <View style={styles.onlineDot} />
            {verificationStatus === "VERIFIED" && (
              <View style={styles.verifiedBadge}>
                <Ionicons
                  name="checkmark-circle"
                  size={24}
                  color={COLORS.success}
                />
              </View>
            )}
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{fullName}</Text>
            <Text style={styles.profileFarmName}>🌾 {farmName}</Text>

            {locationDisplay ? (
              <Text style={styles.profileDetail}>
                <Ionicons
                  name="location-outline"
                  size={12}
                  color={COLORS.gray[400]}
                />{" "}
                {locationDisplay}
              </Text>
            ) : null}

            {email ? (
              <Text style={styles.profileDetail}>
                <Ionicons
                  name="mail-outline"
                  size={12}
                  color={COLORS.gray[400]}
                />{" "}
                {email}
              </Text>
            ) : null}

            {phone ? (
              <Text style={styles.profileDetail}>
                <Ionicons
                  name="call-outline"
                  size={12}
                  color={COLORS.gray[400]}
                />{" "}
                {phone}
              </Text>
            ) : null}

            {username ? (
              <Text style={styles.profileUsername}>@{username}</Text>
            ) : null}
          </View>

          <View style={styles.editChip}>
            <Ionicons name="pencil" size={14} color={COLORS.primary} />
            <Text style={styles.editChipText}>Edit</Text>
          </View>
        </TouchableOpacity>

        <VerificationBanner status={verificationStatus} />

        {bio ? (
          <View style={styles.bioCard}>
            <Text style={styles.bioLabel}>About</Text>
            <Text style={styles.bioText}>{bio}</Text>
          </View>
        ) : null}

        <View style={styles.statsCard}>
          {stats.map((stat, index) => (
            <React.Fragment key={stat.label}>
              <View style={styles.statItem}>
                <View style={styles.statIconContainer}>
                  <Ionicons
                    name={stat.icon as any}
                    size={20}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
              {index < stats.length - 1 && <View style={styles.statDivider} />}
            </React.Fragment>
          ))}
        </View>

        {memberSince && (
          <View style={styles.memberSince}>
            <Ionicons
              name="calendar-outline"
              size={14}
              color={COLORS.gray[400]}
            />
            <Text style={styles.memberSinceText}>
              Member since {memberSince}
            </Text>
          </View>
        )}

        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="person-outline"
              label="Edit Profile"
              subtitle={
                verified
                  ? "Bio & avatar only"
                  : "Name, farm, location, documents"
              }
              onPress={openEditProfile}
            />
            <MenuItem
              icon="star-outline"
              label="Reviews & Ratings"
              subtitle={
                rating > 0
                  ? `${rating.toFixed(1)} ⭐ average rating`
                  : "View buyer feedback"
              }
              onPress={() => router.push("/(farmer)/reviews" as any)}
            />
            <MenuItem
              icon="phone-portrait-outline"
              label="MoMo Payout"
              subtitle={getPayoutSubtitle()}
              onPress={openPayoutModal}
            />
          </View>
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="settings-outline"
              label="Settings"
              subtitle="Notifications & preferences"
              onPress={() => setSettingsVisible(true)}
            />
            <MenuItem
              icon="help-circle-outline"
              label="Help & Support"
              subtitle="FAQs, contact us"
              onPress={() => setSupportVisible(true)}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color={COLORS.error} />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Harvest Hub v1.0.0</Text>
        <View style={{ height: 40 }} />
      </ScrollView>

      <Sheet
        visible={editProfileVisible}
        title="Edit Profile"
        onClose={() => setEditProfileVisible(false)}
      >
        {verified ? (
          <View style={styles.editInfoBanner}>
            <Ionicons name="information-circle" size={18} color={COLORS.info} />
            <Text style={styles.editInfoText}>
              Verified accounts can only update bio and avatar. Contact support
              to change other details.
            </Text>
          </View>
        ) : isRejected ? (
          <View style={styles.editWarningBanner}>
            <Ionicons name="alert-circle" size={18} color={COLORS.error} />
            <Text style={styles.editWarningText}>
              Your verification was rejected. Please update your details and
              documents, then save to resubmit.
            </Text>
          </View>
        ) : null}

        {canEditAll && (
          <Input
            label="Full Name"
            value={editForm.fullName}
            onChangeText={(t) => setEditForm((p) => ({ ...p, fullName: t }))}
            error={errors.fullName}
            leftIcon="person-outline"
          />
        )}
        {canEditAll && (
          <Input
            label="Farm Name"
            value={editForm.farmName}
            onChangeText={(t) => setEditForm((p) => ({ ...p, farmName: t }))}
            error={errors.farmName}
            leftIcon="leaf-outline"
          />
        )}
        {canEditAll && (
          <Input
            label="Location/Town"
            value={editForm.location}
            onChangeText={(t) => setEditForm((p) => ({ ...p, location: t }))}
            error={errors.location}
            leftIcon="location-outline"
          />
        )}
        {canEditAll && (
          <>
            <Text style={styles.selectLabel}>Region</Text>
            <TouchableOpacity
              style={[
                styles.dropdownBtn,
                errors.region ? styles.dropdownBtnError : undefined,
              ]}
              onPress={() => setRegionPickerVisible(true)}
            >
              <Ionicons name="map-outline" size={20} color={COLORS.gray[400]} />
              <Text
                style={[
                  styles.dropdownText,
                  !editForm.region ? styles.dropdownPlaceholder : undefined,
                ]}
                numberOfLines={1}
              >
                {regionLabel}
              </Text>
              <Ionicons
                name="chevron-down"
                size={20}
                color={COLORS.gray[400]}
              />
            </TouchableOpacity>
            {errors.region ? (
              <Text style={styles.errorText}>{errors.region}</Text>
            ) : null}
          </>
        )}

        <Input
          label="Bio (optional)"
          value={editForm.bio}
          onChangeText={(t) => setEditForm((p) => ({ ...p, bio: t }))}
          leftIcon="document-text-outline"
          multiline
          numberOfLines={3}
        />

        <Text style={styles.selectLabel}>Profile Photo</Text>
        <TouchableOpacity
          style={styles.imagePickerBtn}
          onPress={() => pickImage("avatar")}
        >
          {selectedAvatar ? (
            <Image
              source={{ uri: selectedAvatar.uri }}
              style={styles.previewImage}
            />
          ) : (
            <View style={styles.imagePickerPlaceholder}>
              <Ionicons
                name="camera-outline"
                size={24}
                color={COLORS.gray[400]}
              />
              <Text style={styles.imagePickerText}>Change Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        {canEditAll && (
          <>
            <Text style={styles.selectLabel}>
              ID Document{" "}
              {isRejected && (
                <Text style={{ color: COLORS.error }}>(Please re-upload)</Text>
              )}
            </Text>
            <TouchableOpacity
              style={[
                styles.imagePickerBtn,
                isRejected && styles.imagePickerHighlight,
              ]}
              onPress={() => pickImage("idDocument")}
            >
              {selectedIdDoc ? (
                <Image
                  source={{ uri: selectedIdDoc.uri }}
                  style={styles.previewImage}
                />
              ) : (
                <View style={styles.imagePickerPlaceholder}>
                  <Ionicons
                    name="document-outline"
                    size={24}
                    color={isRejected ? COLORS.error : COLORS.gray[400]}
                  />
                  <Text
                    style={[
                      styles.imagePickerText,
                      isRejected && { color: COLORS.error },
                    ]}
                  >
                    {profile?.idDocument
                      ? "Replace ID Document"
                      : "Upload ID Document"}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </>
        )}

        {canEditAll && (
          <>
            <Text style={styles.selectLabel}>Farm Images (max 4)</Text>
            <TouchableOpacity
              style={styles.imagePickerBtn}
              onPress={() => pickImage("farmImages")}
            >
              {selectedFarmImages.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.farmImagesRow}>
                    {selectedFarmImages.map((img, i) => (
                      <Image
                        key={i}
                        source={{ uri: img.uri }}
                        style={styles.farmImagePreview}
                      />
                    ))}
                  </View>
                </ScrollView>
              ) : (
                <View style={styles.imagePickerPlaceholder}>
                  <Ionicons
                    name="images-outline"
                    size={24}
                    color={COLORS.gray[400]}
                  />
                  <Text style={styles.imagePickerText}>
                    {(profile?.farmImages?.length ?? 0) > 0
                      ? `Replace Farm Images (${profile?.farmImages?.length} current)`
                      : "Upload Farm Images"}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: SPACING.md }} />

        <Button
          title={
            saving
              ? "Saving..."
              : isRejected
                ? "Save & Resubmit for Verification"
                : "Save Changes"
          }
          onPress={saveEditProfile}
          fullWidth
          size="lg"
          disabled={saving}
        />
      </Sheet>

      <Modal
        transparent
        visible={regionPickerVisible}
        animationType="fade"
        onRequestClose={() => setRegionPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.sheetOverlay}
          activeOpacity={1}
          onPress={() => setRegionPickerVisible(false)}
        >
          <TouchableOpacity style={styles.pickerCard} activeOpacity={1}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select Region</Text>
              <TouchableOpacity
                onPress={() => setRegionPickerVisible(false)}
                style={styles.sheetCloseBtn}
              >
                <Ionicons name="close" size={22} color={COLORS.gray[600]} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {REGIONS.map((r) => {
                const active = editForm.region === r.value;
                return (
                  <TouchableOpacity
                    key={r.value}
                    style={[
                      styles.pickerItem,
                      active && styles.pickerItemActive,
                    ]}
                    onPress={() => {
                      setEditForm((p) => ({ ...p, region: r.value }));
                      setErrors((e) => ({ ...e, region: "" }));
                      setRegionPickerVisible(false);
                    }}
                  >
                    <View style={styles.pickerItemRow}>
                      <Ionicons
                        name="map-outline"
                        size={18}
                        color={active ? COLORS.primary : COLORS.gray[400]}
                      />
                      <Text
                        style={[
                          styles.pickerItemText,
                          active && styles.pickerItemTextActive,
                        ]}
                      >
                        {r.label}
                      </Text>
                    </View>
                    {active && (
                      <Ionicons
                        name="checkmark"
                        size={20}
                        color={COLORS.primary}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
              <View style={{ height: 10 }} />
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Sheet
        visible={payoutVisible}
        title="MoMo Payout Details"
        onClose={() => setPayoutVisible(false)}
      >
        {payoutLoading ? (
          <View style={styles.loadingPayoutContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingPayoutText}>
              Loading payout details...
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.payoutInfoBanner}>
              <Ionicons
                name="shield-checkmark"
                size={20}
                color={COLORS.primary}
              />
              <View style={styles.payoutInfoContent}>
                <Text style={styles.payoutInfoTitle}>Secure Payouts</Text>
                <Text style={styles.payoutInfoText}>
                  Payments are released to your MoMo account after successful
                  delivery confirmation.
                </Text>
              </View>
            </View>

            <Text style={styles.selectLabel}>Select Network</Text>
            <View style={styles.momoProviderContainer}>
              {MOMO_PROVIDERS.map((provider) => {
                const isActive = payoutForm.momoProvider === provider.id;
                return (
                  <TouchableOpacity
                    key={provider.id}
                    style={[
                      styles.momoProviderCard,
                      isActive && styles.momoProviderCardActive,
                      isActive && { borderColor: provider.color },
                    ]}
                    onPress={() =>
                      setPayoutForm((p) => ({
                        ...p,
                        momoProvider: provider.id,
                      }))
                    }
                  >
                    <View
                      style={[
                        styles.momoProviderBadge,
                        { backgroundColor: provider.color + "30" },
                      ]}
                    >
                      <Ionicons
                        name="phone-portrait"
                        size={18}
                        color={provider.color}
                      />
                    </View>
                    <Text
                      style={[
                        styles.momoProviderName,
                        isActive && { color: COLORS.gray[800] },
                      ]}
                    >
                      {provider.name}
                    </Text>
                    {isActive && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={provider.color}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
            {errors.momoProvider && (
              <Text style={styles.errorText}>{errors.momoProvider}</Text>
            )}

            <Input
              label="MoMo Phone Number"
              value={payoutForm.momoNumber}
              onChangeText={(t) =>
                setPayoutForm((p) => ({ ...p, momoNumber: t }))
              }
              error={errors.momoNumber}
              keyboardType="phone-pad"
              leftIcon="call-outline"
              placeholder="0XX XXX XXXX"
            />

            <Input
              label="Account Name (as registered)"
              value={payoutForm.momoName}
              onChangeText={(t) =>
                setPayoutForm((p) => ({ ...p, momoName: t }))
              }
              error={errors.momoName}
              leftIcon="person-outline"
              placeholder="Name on MoMo account"
              autoCapitalize="words"
            />

            <View style={styles.payoutNote}>
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={COLORS.gray[500]}
              />
              <Text style={styles.payoutNoteText}>
                Ensure the name matches your MoMo registration to avoid payment
                delays.
              </Text>
            </View>

            <Button
              title={saving ? "Saving..." : "Save Payout Details"}
              onPress={savePayout}
              fullWidth
              size="lg"
              disabled={saving}
            />
          </>
        )}
      </Sheet>

      <Sheet
        visible={settingsVisible}
        title="Settings"
        onClose={() => setSettingsVisible(false)}
      >
        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>Push Notifications</Text>
            <Text style={styles.settingSub}>
              Get alerts for new orders & messages
            </Text>
          </View>
          <Switch
            value={pushEnabled}
            onValueChange={setPushEnabled}
            trackColor={{
              false: COLORS.gray[200],
              true: COLORS.primary + "55",
            }}
            thumbColor={pushEnabled ? COLORS.primary : COLORS.gray[400]}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>SMS Notifications</Text>
            <Text style={styles.settingSub}>
              Receive SMS for important updates
            </Text>
          </View>
          <Switch
            value={smsEnabled}
            onValueChange={setSmsEnabled}
            trackColor={{
              false: COLORS.gray[200],
              true: COLORS.primary + "55",
            }}
            thumbColor={smsEnabled ? COLORS.primary : COLORS.gray[400]}
          />
        </View>

        <Button
          title="Done"
          onPress={() => setSettingsVisible(false)}
          fullWidth
        />
      </Sheet>

      <Sheet
        visible={supportVisible}
        title="Help & Support"
        onClose={() => setSupportVisible(false)}
      >
        <Text style={styles.sheetHint}>
          Need help? Contact support and we&apos;ll respond as soon as possible.
        </Text>

        <TouchableOpacity
          style={styles.supportRow}
          onPress={() => Linking.openURL("tel:+233545821284")}
        >
          <Ionicons name="call-outline" size={20} color={COLORS.primary} />
          <Text style={styles.supportText}>Call Support</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.supportRow}
          onPress={() => Linking.openURL("mailto:support@harvesthub.com")}
        >
          <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
          <Text style={styles.supportText}>Email Support</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.supportRow}
          onPress={() => Linking.openURL("https://wa.me/233545821284")}
        >
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={20}
            color={COLORS.primary}
          />
          <Text style={styles.supportText}>WhatsApp Support</Text>
        </TouchableOpacity>

        <Button
          title="Close"
          onPress={() => setSupportVisible(false)}
          fullWidth
        />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },

  profileCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: "row",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  avatarContainer: { position: "relative" },
  onlineDot: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  verifiedBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: COLORS.white,
    borderRadius: 12,
  },
  profileInfo: { flex: 1, marginLeft: SPACING.md },
  profileName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  profileFarmName: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
    marginTop: 2,
  },
  profileDetail: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  profileUsername: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
    marginTop: 4,
  },
  editChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary + "10",
    alignSelf: "flex-start",
  },
  editChipText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "700",
    color: COLORS.primary,
  },

  bioCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  bioLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[600],
    marginBottom: 4,
  },
  bioText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    lineHeight: 20,
  },

  statsCard: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  statItem: { flex: 1, alignItems: "center" },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  statValue: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.gray[100],
    marginVertical: SPACING.xs,
  },

  memberSince: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  memberSinceText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
  },

  menuSection: { marginTop: SPACING.lg, paddingHorizontal: SPACING.lg },
  sectionTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.gray[500],
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: SPACING.sm,
  },
  menuContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.md,
  },
  menuTextContainer: { flex: 1 },
  menuLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  menuSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },

  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.error + "10",
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.sm,
  },
  logoutText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.error,
  },

  versionText: {
    textAlign: "center",
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[300],
    marginTop: SPACING.md,
  },

  editInfoBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    backgroundColor: COLORS.info + "10",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.info + "30",
    marginBottom: SPACING.md,
  },
  editInfoText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.info,
    lineHeight: 18,
  },
  editWarningBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    backgroundColor: COLORS.error + "08",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.error + "30",
    marginBottom: SPACING.md,
  },
  editWarningText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
    lineHeight: 18,
  },

  imagePickerBtn: {
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    borderStyle: "dashed",
    overflow: "hidden",
    marginBottom: SPACING.md,
  },
  imagePickerHighlight: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + "05",
  },
  imagePickerPlaceholder: {
    paddingVertical: SPACING.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.xs,
  },
  imagePickerText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    fontWeight: "600",
  },
  previewImage: {
    width: "100%",
    height: 150,
    resizeMode: "cover",
  },
  farmImagesRow: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.sm,
  },
  farmImagePreview: {
    width: 100,
    height: 100,
    borderRadius: BORDER_RADIUS.md,
  },

  sheetOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheetCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: SPACING.lg,
    maxHeight: "90%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  sheetTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  sheetCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  sheetHint: {
    color: COLORS.gray[600],
    fontSize: FONTS.sizes.sm,
    marginBottom: SPACING.md,
    lineHeight: 18,
  },
  errorText: {
    color: COLORS.error,
    fontSize: FONTS.sizes.sm,
    marginTop: -6,
    marginBottom: SPACING.sm,
  },

  selectLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "800",
    color: COLORS.gray[700],
    marginBottom: SPACING.xs,
  },

  momoProviderContainer: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  momoProviderCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.gray[200],
    gap: SPACING.md,
  },
  momoProviderCardActive: {
    backgroundColor: COLORS.white,
  },
  momoProviderBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  momoProviderName: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[600],
  },

  loadingPayoutContainer: {
    paddingVertical: SPACING.xxl,
    alignItems: "center",
  },
  loadingPayoutText: {
    marginTop: SPACING.md,
    color: COLORS.gray[500],
    fontSize: FONTS.sizes.sm,
  },
  payoutInfoBanner: {
    flexDirection: "row",
    backgroundColor: COLORS.primary + "10",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  payoutInfoContent: {
    flex: 1,
  },
  payoutInfoTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  payoutInfoText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[600],
    marginTop: 2,
    lineHeight: 16,
  },
  payoutNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  payoutNoteText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    lineHeight: 16,
  },

  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[50],
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    marginBottom: SPACING.md,
  },
  settingTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  settingSub: {
    marginTop: 2,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },

  supportRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[50],
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    marginBottom: SPACING.md,
  },
  supportText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },

  dropdownBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.sm,
  },
  dropdownBtnError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + "08",
  },
  dropdownText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    fontWeight: "600",
  },
  dropdownPlaceholder: {
    color: COLORS.gray[400],
    fontWeight: "500",
  },

  pickerCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: SPACING.lg,
    maxHeight: "70%",
  },
  pickerItem: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pickerItemActive: { backgroundColor: COLORS.primary + "10" },
  pickerItemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  pickerItemText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    fontWeight: "700",
  },
  pickerItemTextActive: { color: COLORS.primary },

  notificationBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.white,
  },
});
