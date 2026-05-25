import {
  ApiErrorResponse,
  checkUsernameAvailable,
  isAxiosError,
  registerFarmer,
} from "@/api/auth";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { getRegionLabel, GHANA_REGIONS } from "@/constants/categories";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { GhanaRegion } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

const { width } = Dimensions.get("window");

const MOMO_PROVIDERS = [
  { id: "mtn", name: "MTN Mobile Money", color: "#FFCC00", icon: "📱" },
  { id: "vodafone", name: "Vodafone Cash", color: "#E60000", icon: "📱" },
  { id: "airteltigo", name: "AirtelTigo Money", color: "#FF0000", icon: "📱" },
];

const STEP_TITLES = [
  { title: "Personal Info", icon: "person" },
  { title: "Farm Details", icon: "leaf" },
  { title: "MoMo Payout", icon: "wallet" },
  { title: "Verification", icon: "shield-checkmark" },
];

const getMimeType = (uri: string): string => {
  const extension = uri.split(".").pop()?.toLowerCase();
  switch (extension) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "gif":
      return "image/gif";
    case "webp":
      return "image/webp";
    default:
      return "image/jpeg";
  }
};

const getFileName = (uri: string, prefix: string): string => {
  const extension = uri.split(".").pop()?.toLowerCase() || "jpg";
  return `${prefix}_${Date.now()}.${extension}`;
};

export default function FarmerRegisterScreen() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",

    farmName: "",
    region: "",
    location: "",
    bio: "",

    momoProvider: "",
    momoNumber: "",
    momoName: "",
    idDocument: null as string | null,
    farmPhotos: [] as string[],
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showRegionPicker, setShowRegionPicker] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(
    null,
  );
  const [checkingUsername, setCheckingUsername] = useState(false);

  const usernameTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { login } = useAuthStore();

  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    }
  };

  const checkUsernameAvailability = useCallback(async (username: string) => {
    if (username.length < 3) {
      setUsernameAvailable(null);
      return;
    }

    setCheckingUsername(true);
    try {
      const available = await checkUsernameAvailable(username);
      setUsernameAvailable(available);

      if (!available) {
        setErrors((prev) => ({
          ...prev,
          username: "This username is already taken",
        }));
      } else {
        setErrors((prev) => {
          const updated = { ...prev };
          if (updated.username === "This username is already taken") {
            delete updated.username;
          }
          return updated;
        });
      }
    } catch (error) {
      console.error("Username check error:", error);
      setUsernameAvailable(null);
    } finally {
      setCheckingUsername(false);
    }
  }, []);

  const handleUsernameChange = (value: string) => {
    const cleanUsername = value.toLowerCase().replace(/[^a-z0-9_]/g, "");
    updateField("username", cleanUsername);
    setUsernameAvailable(null);

    if (usernameTimerRef.current) {
      clearTimeout(usernameTimerRef.current);
    }

    if (cleanUsername.length >= 3) {
      usernameTimerRef.current = setTimeout(() => {
        checkUsernameAvailability(cleanUsername);
      }, 600);
    }
  };

  const renderUsernameStatus = () => {
    if (formData.username.length < 3) return null;

    if (checkingUsername) {
      return (
        <View style={styles.usernameStatus}>
          <Ionicons name="sync" size={16} color={COLORS.gray[400]} />
          <Text style={styles.usernameStatusText}>Checking...</Text>
        </View>
      );
    }

    if (usernameAvailable === true) {
      return (
        <View style={styles.usernameStatus}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
          <Text style={[styles.usernameStatusText, { color: COLORS.success }]}>
            Username available!
          </Text>
        </View>
      );
    }

    if (usernameAvailable === false) {
      return (
        <View style={styles.usernameStatus}>
          <Ionicons name="close-circle" size={16} color={COLORS.error} />
          <Text style={[styles.usernameStatusText, { color: COLORS.error }]}>
            Username taken
          </Text>
        </View>
      );
    }

    return null;
  };

  const pickImage = async (type: "id" | "farm") => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: type === "id" ? [4, 3] : [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      if (type === "id") {
        updateField("idDocument", result.assets[0].uri);
      } else {
        updateField("farmPhotos", [
          ...formData.farmPhotos,
          result.assets[0].uri,
        ]);
      }
    }
  };

  const validateStep = (stepNumber: number) => {
    const newErrors: Record<string, string> = {};

    if (stepNumber === 1) {
      if (!formData.fullName.trim()) {
        newErrors.fullName = "Full name is required";
      } else if (formData.fullName.trim().length < 3) {
        newErrors.fullName = "Name must be at least 3 characters";
      }

      if (!formData.username.trim()) {
        newErrors.username = "Username is required";
      } else if (formData.username.length < 3) {
        newErrors.username = "Username must be at least 3 characters";
      } else if (formData.username.length > 20) {
        newErrors.username = "Username must be less than 20 characters";
      } else if (!/^[a-z0-9_]+$/.test(formData.username)) {
        newErrors.username =
          "Username can only contain letters, numbers, and underscore";
      } else if (usernameAvailable === false) {
        newErrors.username = "This username is already taken";
      }

      if (!formData.phone) {
        newErrors.phone = "Phone number is required";
      } else if (
        !/^(\+233|0)[0-9]{9}$/.test(formData.phone.replace(/\s/g, ""))
      ) {
        newErrors.phone = "Please enter a valid Ghana phone number";
      }

      if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
        newErrors.email = "Please enter a valid email";
      }

      if (!formData.password) {
        newErrors.password = "Password is required";
      } else if (formData.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters";
      } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
        newErrors.password = "Must contain uppercase, lowercase, and a number";
      }

      if (!formData.confirmPassword) {
        newErrors.confirmPassword = "Please confirm your password";
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    } else if (stepNumber === 2) {
      if (!formData.farmName.trim()) {
        newErrors.farmName = "Farm name is required";
      }
      if (!formData.region) {
        newErrors.region = "Please select your region";
      }
      if (!formData.location.trim()) {
        newErrors.location = "Location is required";
      }
    } else if (stepNumber === 3) {
      if (!formData.momoProvider) {
        newErrors.momoProvider = "Please select your mobile network";
      }
      if (!formData.momoNumber) {
        newErrors.momoNumber = "MoMo number is required";
      } else if (
        !/^(\+233|0)[0-9]{9}$/.test(formData.momoNumber.replace(/\s/g, ""))
      ) {
        newErrors.momoNumber = "Please enter a valid phone number";
      }
      if (!formData.momoName.trim()) {
        newErrors.momoName = "Account name is required";
      }
    } else if (stepNumber === 4) {
      if (!formData.idDocument) {
        newErrors.idDocument = "ID document is required for verification";
      }
      if (!agreedToTerms) {
        newErrors.terms = "You must agree to the terms and conditions";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      router.back();
    }
  };

  const parseBackendErrors = (error: any): void => {
    if (!isAxiosError(error)) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Something went wrong. Please try again.",
      });
      return;
    }
    if (!error.response) {
      Toast.show({
        type: "error",
        text1: "Connection Error",
        text2: "Unable to connect to server. Check backend, WiFi, or API URL.",
        visibilityTime: 5000,
      });
      return;
    }

    const responseData = error.response.data as ApiErrorResponse;
    const status = error.response.status;

    if (
      status === 400 &&
      responseData.errors &&
      responseData.errors.length > 0
    ) {
      const backendErrors: Record<string, string> = {};
      responseData.errors.forEach((err) => {
        backendErrors[err.field] = err.message;
      });
      setErrors((prev) => ({ ...prev, ...backendErrors }));

      const step1Fields = [
        "fullName",
        "username",
        "phone",
        "email",
        "password",
      ];
      const step2Fields = ["farmName", "region", "location", "bio"];
      const step3Fields = ["momoProvider", "momoNumber", "momoName"];
      const step4Fields = ["idDocument"];

      const errorFields = Object.keys(backendErrors);
      if (errorFields.some((f) => step1Fields.includes(f))) {
        setStep(1);
      } else if (errorFields.some((f) => step2Fields.includes(f))) {
        setStep(2);
      } else if (errorFields.some((f) => step3Fields.includes(f))) {
        setStep(3);
      } else if (errorFields.some((f) => step4Fields.includes(f))) {
        setStep(4);
      }
      return;
    }

    if (status === 409) {
      const msg = responseData.message.toLowerCase();
      if (msg.includes("username")) {
        setErrors((prev) => ({ ...prev, username: responseData.message }));
        setUsernameAvailable(false);
        setStep(1);
      } else if (msg.includes("phone")) {
        setErrors((prev) => ({ ...prev, phone: responseData.message }));
        setStep(1);
      } else if (msg.includes("email")) {
        setErrors((prev) => ({ ...prev, email: responseData.message }));
        setStep(1);
      } else {
        Toast.show({
          type: "error",
          text1: "Registration Failed",
          text2: responseData.message,
        });
      }
      return;
    }

    if (status === 403) {
      Toast.show({
        type: "error",
        text1: "Account Suspended",
        text2: responseData.message,
      });
      return;
    }

    Toast.show({
      type: "error",
      text1: "Registration Failed",
      text2: responseData.message || "Please try again later.",
    });
  };

  const handleSubmit = async () => {
    if (!validateStep(4)) return;

    setLoading(true);
    try {
      let idDocumentFile:
        | { uri: string; type: string; name: string }
        | undefined;
      if (formData.idDocument) {
        idDocumentFile = {
          uri: formData.idDocument,
          type: getMimeType(formData.idDocument),
          name: getFileName(formData.idDocument, "id_document"),
        };
      }

      const farmPhotoFiles = formData.farmPhotos.map((uri, index) => ({
        uri,
        type: getMimeType(uri),
        name: getFileName(uri, `farm_photo_${index}`),
      }));

      const result = await registerFarmer({
        fullName: formData.fullName.trim(),
        username: formData.username.trim(),
        email: formData.email.trim() || undefined,
        phone: formData.phone.replace(/\s/g, ""),
        password: formData.password,
        farmName: formData.farmName.trim(),
        region: formData.region,
        location: formData.location.trim(),
        bio: formData.bio.trim() || undefined,
        momoProvider: formData.momoProvider,
        momoNumber: formData.momoNumber.replace(/\s/g, ""),
        momoName: formData.momoName.trim(),
        idDocument: idDocumentFile,
        farmPhotos: farmPhotoFiles.length > 0 ? farmPhotoFiles : undefined,
      });

      login(result.user, result.token);

      if (result.verificationMessage) {
        Toast.show({
          type: "success",
          text1: "Registration Successful",
          text2: result.verificationMessage || "Welcome!",
          onHide: () => {
            router.replace("/(auth)/login");
          },
        });
      } else {
        router.replace("/(auth)/login");
      }
    } catch (error: any) {
      console.error(
        "Farmer registration error:",
        error?.response?.data || error.message,
      );
      parseBackendErrors(error);
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicatorContainer}>
      <View style={styles.stepIndicator}>
        {STEP_TITLES.map((stepInfo, index) => {
          const stepNum = index + 1;
          const isActive = step === stepNum;
          const isCompleted = step > stepNum;

          return (
            <React.Fragment key={stepNum}>
              <TouchableOpacity
                style={styles.stepItem}
                onPress={() => {
                  if (isCompleted) setStep(stepNum);
                }}
                disabled={!isCompleted}
              >
                <View
                  style={[
                    styles.stepCircle,
                    isActive && styles.stepCircleActive,
                    isCompleted && styles.stepCircleCompleted,
                  ]}
                >
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={16} color={COLORS.white} />
                  ) : (
                    <Ionicons
                      name={stepInfo.icon as any}
                      size={16}
                      color={isActive ? COLORS.white : COLORS.gray[400]}
                    />
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    isActive && styles.stepLabelActive,
                    isCompleted && styles.stepLabelCompleted,
                  ]}
                >
                  {stepInfo.title}
                </Text>
              </TouchableOpacity>

              {stepNum < 4 && (
                <View
                  style={[
                    styles.stepLine,
                    isCompleted && styles.stepLineCompleted,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      <View style={styles.progressBar}>
        <View
          style={[styles.progressFill, { width: `${((step - 1) / 3) * 100}%` }]}
        />
      </View>
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View style={styles.stepIconContainer}>
          <Ionicons name="person" size={28} color={COLORS.primary} />
        </View>
        <Text style={styles.stepTitle}>Personal Information</Text>
        <Text style={styles.stepDescription}>
          Let&apos;s start with your basic details
        </Text>
      </View>

      <View style={styles.formSection}>
        <Input
          label="Full Name"
          placeholder="Enter your full name"
          value={formData.fullName}
          onChangeText={(v) => updateField("fullName", v)}
          leftIcon="person-outline"
          error={errors.fullName}
          autoCapitalize="words"
        />

        <Input
          label="Username"
          placeholder="Choose a unique username"
          value={formData.username}
          onChangeText={handleUsernameChange}
          autoCapitalize="none"
          autoCorrect={false}
          leftIcon="at-outline"
          error={errors.username}
          rightIcon={
            checkingUsername
              ? "sync"
              : usernameAvailable === true
                ? "checkmark-circle"
                : usernameAvailable === false
                  ? "close-circle"
                  : undefined
          }
        />
        {renderUsernameStatus()}
        <Text style={styles.usernameHint}>
          3-20 characters • Letters, numbers, underscore only
        </Text>

        <Input
          label="Phone Number"
          placeholder="0XX XXX XXXX"
          value={formData.phone}
          onChangeText={(v) => updateField("phone", v)}
          keyboardType="phone-pad"
          leftIcon="call-outline"
          error={errors.phone}
        />

        <View style={styles.optionalFieldContainer}>
          <View style={styles.optionalLabelRow}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <View style={styles.optionalBadge}>
              <Text style={styles.optionalBadgeText}>Optional</Text>
            </View>
          </View>
          <Input
            placeholder="Enter your email (optional)"
            value={formData.email}
            onChangeText={(v) => updateField("email", v)}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon="mail-outline"
            error={errors.email}
          />
        </View>

        <Input
          label="Password"
          placeholder="Create a strong password"
          value={formData.password}
          onChangeText={(v) => updateField("password", v.replace(/\s/g, ""))}
          isPassword
          leftIcon="lock-closed-outline"
          error={errors.password}
        />

        <Input
          label="Confirm Password"
          placeholder="Confirm your password"
          value={formData.confirmPassword}
          onChangeText={(v) =>
            updateField("confirmPassword", v.replace(/\s/g, ""))
          }
          isPassword
          leftIcon="shield-checkmark-outline"
          error={errors.confirmPassword}
        />
        {formData.password.length > 0 && (
          <View style={styles.passwordStrength}>
            <View style={styles.strengthBars}>
              {[1, 2, 3, 4].map((level) => (
                <View
                  key={level}
                  style={[
                    styles.strengthBar,
                    formData.password.length >= level * 2 &&
                      (level === 1
                        ? styles.strengthBarWeak
                        : level === 2
                          ? styles.strengthBarMedium
                          : level === 3
                            ? styles.strengthBarStrong
                            : styles.strengthBarVeryStrong),
                  ]}
                />
              ))}
            </View>
            <Text style={styles.strengthText}>
              {formData.password.length < 4
                ? "Weak"
                : formData.password.length < 6
                  ? "Fair"
                  : formData.password.length < 8
                    ? "Good"
                    : "Strong"}
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View
          style={[
            styles.stepIconContainer,
            { backgroundColor: COLORS.success + "20" },
          ]}
        >
          <Ionicons name="leaf" size={28} color={COLORS.success} />
        </View>
        <Text style={styles.stepTitle}>Farm Information</Text>
        <Text style={styles.stepDescription}>
          Tell us about your farm and location
        </Text>
      </View>

      <View style={styles.formSection}>
        <Input
          label="Farm Name"
          placeholder="e.g., Kofi's Organic Farm"
          value={formData.farmName}
          onChangeText={(v) => updateField("farmName", v)}
          leftIcon="leaf-outline"
          error={errors.farmName}
        />

        <View style={styles.pickerContainer}>
          <Text style={styles.inputLabel}>Region</Text>
          <TouchableOpacity
            style={[
              styles.pickerButton,
              errors.region && styles.pickerButtonError,
              showRegionPicker && styles.pickerButtonActive,
            ]}
            onPress={() => setShowRegionPicker(!showRegionPicker)}
          >
            <Ionicons
              name="location-outline"
              size={20}
              color={showRegionPicker ? COLORS.primary : COLORS.gray[400]}
            />
            <Text
              style={[
                styles.pickerButtonText,
                !formData.region && styles.pickerButtonPlaceholder,
                formData.region && styles.pickerButtonSelected,
              ]}
            >
              {formData.region
                ? getRegionLabel(formData.region as GhanaRegion)
                : "Select your region"}
            </Text>
            <Ionicons
              name={showRegionPicker ? "chevron-up" : "chevron-down"}
              size={20}
              color={COLORS.gray[400]}
            />
          </TouchableOpacity>
          {errors.region && (
            <Text style={styles.errorText}>{errors.region}</Text>
          )}

          {showRegionPicker && (
            <View style={styles.pickerDropdown}>
              <ScrollView style={styles.pickerList} nestedScrollEnabled>
                {GHANA_REGIONS.map((region) => (
                  <TouchableOpacity
                    key={region.value}
                    style={[
                      styles.pickerItem,
                      formData.region === region.value &&
                        styles.pickerItemActive,
                    ]}
                    onPress={() => {
                      updateField("region", region.value);
                      setShowRegionPicker(false);
                    }}
                  >
                    <Ionicons
                      name="location"
                      size={18}
                      color={
                        formData.region === region.value
                          ? COLORS.primary
                          : COLORS.gray[400]
                      }
                    />
                    <Text
                      style={[
                        styles.pickerItemText,
                        formData.region === region.value &&
                          styles.pickerItemTextActive,
                      ]}
                    >
                      {region.label}
                    </Text>
                    {formData.region === region.value && (
                      <Ionicons
                        name="checkmark"
                        size={20}
                        color={COLORS.primary}
                      />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <Input
          label="Address"
          placeholder="e.g., Block 54, Adum street, Kumasi"
          value={formData.location}
          onChangeText={(v) => updateField("location", v)}
          leftIcon="navigate-outline"
          error={errors.location}
        />

        <View style={styles.optionalFieldContainer}>
          <View style={styles.optionalLabelRow}>
            <Text style={styles.inputLabel}>About Your Farm</Text>
            <View style={styles.optionalBadge}>
              <Text style={styles.optionalBadgeText}>Optional</Text>
            </View>
          </View>
          <View style={styles.textAreaContainer}>
            <Input
              placeholder="Tell buyers about your farm, what you grow, farming practices..."
              value={formData.bio}
              onChangeText={(v) => updateField("bio", v)}
              multiline
              numberOfLines={4}
              style={styles.textArea}
            />
          </View>
          <Text style={styles.charCount}>{formData.bio.length}/500</Text>
        </View>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View
          style={[
            styles.stepIconContainer,
            { backgroundColor: COLORS.secondary + "20" },
          ]}
        >
          <Ionicons name="wallet" size={28} color={COLORS.secondary} />
        </View>
        <Text style={styles.stepTitle}>Mobile Money Payout</Text>
        <Text style={styles.stepDescription}>
          Set up your MoMo account to receive payments
        </Text>
      </View>

      <View style={styles.infoBanner}>
        <Ionicons name="shield-checkmark" size={24} color={COLORS.primary} />
        <View style={styles.infoBannerContent}>
          <Text style={styles.infoBannerTitle}>Secure Payments</Text>
          <Text style={styles.infoBannerText}>
            Payments are processed securely by Harvest Hub. Funds are released
            to your MoMo account after successful delivery.
          </Text>
        </View>
      </View>

      <View style={styles.momoSection}>
        <Text style={styles.formSectionTitle}>Select Your Network</Text>
        <View style={styles.momoProviderContainer}>
          {MOMO_PROVIDERS.map((provider) => (
            <TouchableOpacity
              key={provider.id}
              style={[
                styles.momoProviderCard,
                formData.momoProvider === provider.id &&
                  styles.momoProviderCardActive,
                formData.momoProvider === provider.id && {
                  borderColor: provider.color,
                },
              ]}
              onPress={() => updateField("momoProvider", provider.id)}
            >
              <View
                style={[
                  styles.momoProviderBadge,
                  { backgroundColor: provider.color + "30" },
                ]}
              >
                <Text style={styles.momoProviderEmoji}>{provider.icon}</Text>
              </View>
              <Text style={styles.momoProviderName}>{provider.name}</Text>
              {formData.momoProvider === provider.id && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={provider.color}
                />
              )}
            </TouchableOpacity>
          ))}
        </View>
        {errors.momoProvider && (
          <Text style={styles.errorText}>{errors.momoProvider}</Text>
        )}

        <View style={styles.momoDetailsForm}>
          <Input
            label="MoMo Phone Number"
            placeholder="0XX XXX XXXX"
            value={formData.momoNumber}
            onChangeText={(v) => updateField("momoNumber", v)}
            keyboardType="phone-pad"
            leftIcon="call-outline"
            error={errors.momoNumber}
          />

          <Input
            label="Account Name (as registered)"
            placeholder="Name on MoMo account"
            value={formData.momoName}
            onChangeText={(v) => updateField("momoName", v)}
            leftIcon="person-outline"
            error={errors.momoName}
            autoCapitalize="words"
          />
        </View>
      </View>

      <View style={styles.noteContainer}>
        <Ionicons
          name="information-circle-outline"
          size={20}
          color={COLORS.gray[500]}
        />
        <Text style={styles.noteText}>
          You can update your payout details anytime from your profile settings.
          Ensure the name matches your MoMo registration.
        </Text>
      </View>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View
          style={[
            styles.stepIconContainer,
            { backgroundColor: COLORS.info + "20" },
          ]}
        >
          <Ionicons name="shield-checkmark" size={28} color={COLORS.info} />
        </View>
        <Text style={styles.stepTitle}>Verification</Text>
        <Text style={styles.stepDescription}>
          Upload documents to verify your identity
        </Text>
      </View>

      <View style={styles.uploadSection}>
        <View style={styles.uploadHeader}>
          <Text style={styles.uploadLabel}>
            ID Document <Text style={styles.required}>*</Text>
          </Text>
          <Text style={styles.uploadHint}>
            Ghana Card, Voter ID, or Passport
          </Text>
        </View>

        {formData.idDocument ? (
          <View style={styles.uploadedImageContainer}>
            <Image
              source={{ uri: formData.idDocument }}
              style={styles.uploadedImage}
            />
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.7)"]}
              style={styles.uploadedImageOverlay}
            >
              <View style={styles.uploadedImageActions}>
                <TouchableOpacity
                  style={styles.uploadedImageButton}
                  onPress={() => pickImage("id")}
                >
                  <Ionicons name="camera" size={20} color={COLORS.white} />
                  <Text style={styles.uploadedImageButtonText}>Change</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.uploadedImageButton,
                    styles.uploadedImageButtonDanger,
                  ]}
                  onPress={() => updateField("idDocument", null)}
                >
                  <Ionicons name="trash" size={20} color={COLORS.white} />
                  <Text style={styles.uploadedImageButtonText}>Remove</Text>
                </TouchableOpacity>
              </View>
            </LinearGradient>
            <View style={styles.uploadedBadge}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={COLORS.success}
              />
              <Text style={styles.uploadedBadgeText}>Uploaded</Text>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.uploadButton,
              errors.idDocument && styles.uploadButtonError,
            ]}
            onPress={() => pickImage("id")}
          >
            <View style={styles.uploadButtonIcon}>
              <Ionicons name="cloud-upload" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.uploadButtonTitle}>Upload ID Document</Text>
            <Text style={styles.uploadButtonSubtitle}>
              Tap to select from gallery
            </Text>
          </TouchableOpacity>
        )}
        {errors.idDocument && (
          <Text style={styles.errorText}>{errors.idDocument}</Text>
        )}
      </View>

      <View style={styles.uploadSection}>
        <View style={styles.uploadHeader}>
          <View style={styles.optionalLabelRow}>
            <Text style={styles.uploadLabel}>Farm Photos</Text>
            <View style={styles.optionalBadge}>
              <Text style={styles.optionalBadgeText}>Optional</Text>
            </View>
          </View>
          <Text style={styles.uploadHint}>
            Add photos of your farm to build trust with buyers
          </Text>
        </View>

        <View style={styles.farmPhotosGrid}>
          {formData.farmPhotos.map((photo, index) => (
            <View key={index} style={styles.farmPhotoContainer}>
              <Image source={{ uri: photo }} style={styles.farmPhoto} />
              <TouchableOpacity
                style={styles.farmPhotoRemove}
                onPress={() => {
                  const newPhotos = formData.farmPhotos.filter(
                    (_, i) => i !== index,
                  );
                  updateField("farmPhotos", newPhotos);
                }}
              >
                <Ionicons name="close-circle" size={24} color={COLORS.error} />
              </TouchableOpacity>
            </View>
          ))}

          {formData.farmPhotos.length < 4 && (
            <TouchableOpacity
              style={styles.addPhotoButton}
              onPress={() => pickImage("farm")}
            >
              <Ionicons
                name="add-circle-outline"
                size={32}
                color={COLORS.gray[400]}
              />
              <Text style={styles.addPhotoText}>Add Photo</Text>
              <Text style={styles.addPhotoCount}>
                {formData.farmPhotos.length}/4
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <TouchableOpacity
        style={styles.termsContainer}
        onPress={() => setAgreedToTerms(!agreedToTerms)}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.checkbox,
            agreedToTerms && styles.checkboxChecked,
            errors.terms && styles.checkboxError,
          ]}
        >
          {agreedToTerms && (
            <Ionicons name="checkmark" size={16} color={COLORS.white} />
          )}
        </View>
        <Text style={styles.termsText}>
          I confirm that the information provided is accurate. I agree to the{" "}
          <Text style={styles.termsLink}>Terms of Service</Text>,{" "}
          <Text style={styles.termsLink}>Privacy Policy</Text>, and{" "}
          <Text style={styles.termsLink}>Seller Agreement</Text>.
        </Text>
      </TouchableOpacity>
      {errors.terms && <Text style={styles.errorText}>{errors.terms}</Text>}

      <View style={styles.verificationInfo}>
        <View style={styles.verificationInfoIcon}>
          <Ionicons name="time-outline" size={24} color={COLORS.secondary} />
        </View>
        <View style={styles.verificationInfoContent}>
          <Text style={styles.verificationInfoTitle}>Verification Process</Text>
          <Text style={styles.verificationInfoText}>
            Our team will review your documents within 24-48 hours. You&apos;ll
            receive a notification once your account is verified.
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.primaryLight]}
        style={styles.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <SafeAreaView edges={["top"]}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
              <Ionicons name="arrow-back" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Become a Seller 🌾</Text>
              <Text style={styles.headerSubtitle}>Step {step} of 4</Text>
            </View>
            <View style={styles.headerSpacer} />
          </View>
        </SafeAreaView>
      </LinearGradient>

      {renderStepIndicator()}

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.formContainer}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.bottomButtonContainer}>
        <Button
          title={step === 4 ? "Submit for Verification" : "Continue"}
          onPress={step === 4 ? handleSubmit : handleNext}
          loading={loading}
          fullWidth
          size="lg"
          disabled={
            step === 1 && (usernameAvailable === false || checkingUsername)
          }
          icon={
            step < 4 ? (
              <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
            ) : undefined
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerGradient: {
    paddingBottom: SPACING.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  usernameStatus: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: -SPACING.sm,
    marginBottom: SPACING.xs,
    gap: 4,
  },
  usernameStatusText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
  },
  usernameHint: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  headerSpacer: {
    width: 40,
  },
  stepIndicatorContainer: {
    backgroundColor: COLORS.white,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  stepIndicator: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  stepItem: {
    alignItems: "center",
  },
  stepCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
  },
  stepCircleActive: {
    backgroundColor: COLORS.primary,
  },
  stepCircleCompleted: {
    backgroundColor: COLORS.success,
  },
  stepLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginTop: 4,
    fontWeight: "500",
  },
  stepLabelActive: {
    color: COLORS.primary,
    fontWeight: "600",
  },
  stepLabelCompleted: {
    color: COLORS.success,
  },
  stepLine: {
    width: 30,
    height: 3,
    backgroundColor: COLORS.gray[200],
    marginHorizontal: 4,
    marginBottom: 20,
    borderRadius: 2,
  },
  stepLineCompleted: {
    backgroundColor: COLORS.success,
  },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.gray[100],
    borderRadius: 2,
    marginTop: SPACING.sm,
    marginHorizontal: SPACING.md,
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  formContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  stepContent: {
    paddingTop: SPACING.lg,
  },
  stepHeader: {
    alignItems: "center",
    marginBottom: SPACING.xl,
  },
  stepIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary + "20",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  stepTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    textAlign: "center",
  },
  stepDescription: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    marginTop: SPACING.xs,
  },
  formSection: {
    gap: SPACING.xs,
  },
  formSectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
  },
  optionalFieldContainer: {
    marginBottom: SPACING.sm,
  },
  optionalLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  inputLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "500",
    color: COLORS.gray[700],
  },
  optionalBadge: {
    backgroundColor: COLORS.gray[100],
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    marginLeft: SPACING.sm,
  },
  optionalBadgeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "500",
  },
  textAreaContainer: {
    marginTop: -SPACING.sm,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
    paddingTop: SPACING.md,
  },
  charCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    textAlign: "right",
    marginTop: -SPACING.sm,
  },
  passwordStrength: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: -SPACING.sm,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  strengthBars: {
    flexDirection: "row",
    gap: 4,
  },
  strengthBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.gray[200],
  },
  strengthBarWeak: {
    backgroundColor: COLORS.error,
  },
  strengthBarMedium: {
    backgroundColor: COLORS.warning,
  },
  strengthBarStrong: {
    backgroundColor: COLORS.success,
  },
  strengthBarVeryStrong: {
    backgroundColor: COLORS.primary,
  },
  strengthText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "500",
  },
  pickerContainer: {
    marginBottom: SPACING.md,
  },
  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginTop: SPACING.xs,
  },
  pickerButtonActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  pickerButtonError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + "08",
  },
  pickerButtonText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
  },
  pickerButtonPlaceholder: {
    color: COLORS.gray[400],
  },
  pickerButtonSelected: {
    fontWeight: "500",
  },
  pickerDropdown: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.sm,
    ...SHADOWS.lg,
    overflow: "hidden",
  },
  pickerList: {
    maxHeight: 200,
  },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[50],
    gap: SPACING.sm,
  },
  pickerItemActive: {
    backgroundColor: COLORS.primary + "10",
  },
  pickerItemText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
  },
  pickerItemTextActive: {
    color: COLORS.primary,
    fontWeight: "600",
  },
  errorText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  infoBanner: {
    flexDirection: "row",
    backgroundColor: COLORS.primary + "10",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  infoBannerContent: {
    flex: 1,
  },
  infoBannerTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },
  infoBannerText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    marginTop: 2,
    lineHeight: 18,
  },

  momoSection: {
    marginBottom: SPACING.lg,
  },
  momoProviderContainer: {
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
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
  momoProviderEmoji: {
    fontSize: 20,
  },
  momoProviderName: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: "500",
    color: COLORS.gray[700],
  },
  momoDetailsForm: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  noteContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  noteText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    lineHeight: 18,
  },
  uploadSection: {
    marginBottom: SPACING.lg,
  },
  uploadHeader: {
    marginBottom: SPACING.md,
  },
  uploadLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  required: {
    color: COLORS.error,
  },
  uploadHint: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  uploadButton: {
    height: 160,
    backgroundColor: COLORS.primary + "08",
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },
  uploadButtonError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + "08",
  },
  uploadButtonIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  uploadButtonTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },
  uploadButtonSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  uploadedImageContainer: {
    position: "relative",
    borderRadius: BORDER_RADIUS.xl,
    overflow: "hidden",
  },
  uploadedImage: {
    width: "100%",
    height: 200,
  },
  uploadedImageOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    justifyContent: "flex-end",
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  uploadedImageActions: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  uploadedImageButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    gap: SPACING.xs,
  },
  uploadedImageButtonDanger: {
    backgroundColor: COLORS.error + "80",
  },
  uploadedImageButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    fontWeight: "500",
  },
  uploadedBadge: {
    position: "absolute",
    top: SPACING.md,
    right: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
    ...SHADOWS.sm,
  },
  uploadedBadgeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.success,
    fontWeight: "600",
  },
  farmPhotosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
  },
  farmPhotoContainer: {
    position: "relative",
  },
  farmPhoto: {
    width: (width - SPACING.lg * 2 - SPACING.sm * 3) / 4,
    height: (width - SPACING.lg * 2 - SPACING.sm * 3) / 4,
    borderRadius: BORDER_RADIUS.lg,
  },
  farmPhotoRemove: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    ...SHADOWS.sm,
  },
  addPhotoButton: {
    width: (width - SPACING.lg * 2 - SPACING.sm * 3) / 4,
    height: (width - SPACING.lg * 2 - SPACING.sm * 3) / 4,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.gray[300],
    borderStyle: "dashed",
  },
  addPhotoText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 4,
  },
  addPhotoCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },
  termsContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.gray[300],
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.sm,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkboxError: {
    borderColor: COLORS.error,
  },
  termsText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },
  termsLink: {
    color: COLORS.primary,
    fontWeight: "600",
  },
  verificationInfo: {
    flexDirection: "row",
    backgroundColor: COLORS.secondary + "10",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  verificationInfoIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.secondary + "20",
    justifyContent: "center",
    alignItems: "center",
  },
  verificationInfoContent: {
    flex: 1,
  },
  verificationInfoTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.secondary,
  },
  verificationInfoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    marginTop: 2,
    lineHeight: 18,
  },
  bottomButtonContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },
});
