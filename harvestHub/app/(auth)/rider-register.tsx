import {
  checkUsernameAvailable,
  isAxiosError,
  registerRider,
} from "@/api/auth";
import { Button } from "@/components/common/Button";
import { COLORS, SHADOWS } from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { VehicleType } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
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

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const VEHICLE_TYPES: { key: VehicleType; label: string; icon: string }[] = [
  { key: "bicycle", label: "Bicycle", icon: "bicycle-outline" },
  { key: "motorcycle", label: "Motorcycle", icon: "speedometer-outline" },
  { key: "car", label: "Car", icon: "car-outline" },
  { key: "van", label: "Van", icon: "bus-outline" },
  { key: "truck", label: "Truck", icon: "bus-outline" },
];

const ID_TYPES = [
  { key: "ghana_card", label: "Ghana Card", icon: "card-outline" },
  { key: "passport", label: "Passport", icon: "globe-outline" },
  { key: "voters_id", label: "Voter's ID", icon: "document-outline" },
  {
    key: "drivers_license",
    label: "Driver's License",
    icon: "car-sport-outline",
  },
];

const REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Western",
  "Eastern",
  "Central",
  "Volta",
  "Northern",
  "Upper East",
  "Upper West",
  "Bono",
  "Bono East",
  "Ahafo",
  "Savannah",
  "North East",
  "Western North",
  "Oti",
];

const REGION_VALUE_MAP: Record<string, string> = {
  "Greater Accra": "GREATER_ACCRA",
  Ashanti: "ASHANTI",
  Western: "WESTERN",
  Eastern: "EASTERN",
  Central: "CENTRAL",
  Volta: "VOLTA",
  Northern: "NORTHERN",
  "Upper East": "UPPER_EAST",
  "Upper West": "UPPER_WEST",
  Bono: "BONO",
  "Bono East": "BONO_EAST",
  Ahafo: "AHAFO",
  Savannah: "SAVANNAH",
  "North East": "NORTH_EAST",
  "Western North": "WESTERN_NORTH",
  Oti: "OTI",
};

const VEHICLE_TYPE_MAP: Record<VehicleType, string> = {
  bicycle: "BICYCLE",
  motorcycle: "MOTORCYCLE",
  car: "CAR",
  van: "VAN",
  truck: "TRUCK",
};

type Step = 1 | 2 | 3 | 4;

const STEP_LABELS = ["Account", "Vehicle", "Documents", "Location"];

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

interface FloatingInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  icon?: string;
  secureTextEntry?: boolean;
  keyboardType?: TextInput["props"]["keyboardType"];
  autoCapitalize?: TextInput["props"]["autoCapitalize"];
  autoCorrect?: boolean;
  multiline?: boolean;
  rightElement?: React.ReactNode;
  onFocus?: () => void;
}

const FloatingInput = React.memo<FloatingInputProps>(
  ({
    label,
    value,
    onChangeText,
    error,
    icon,
    secureTextEntry,
    keyboardType,
    autoCapitalize,
    autoCorrect,
    multiline,
    rightElement,
    onFocus,
  }) => {
    const [isFocused, setIsFocused] = useState(false);
    const animatedLabel = useRef(new Animated.Value(value ? 1 : 0)).current;
    const inputRef = useRef<TextInput>(null);

    useEffect(() => {
      if (value && !isFocused) {
        Animated.timing(animatedLabel, {
          toValue: 1,
          duration: 0,
          useNativeDriver: false,
        }).start();
      }
    }, [value, isFocused, animatedLabel]);

    const handleFocus = useCallback(() => {
      setIsFocused(true);
      Animated.timing(animatedLabel, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }).start();
      onFocus?.();
    }, [animatedLabel, onFocus]);

    const handleBlur = useCallback(() => {
      setIsFocused(false);
      if (!value) {
        Animated.timing(animatedLabel, {
          toValue: 0,
          duration: 200,
          useNativeDriver: false,
        }).start();
      }
    }, [animatedLabel, value]);

    const labelTop = animatedLabel.interpolate({
      inputRange: [0, 1],
      outputRange: [16, 6],
    });

    const labelSize = animatedLabel.interpolate({
      inputRange: [0, 1],
      outputRange: [15, 11],
    });

    const borderColor = error
      ? COLORS.error
      : isFocused
        ? COLORS.primary
        : COLORS.gray[200];

    return (
      <View style={floatingStyles.wrapper}>
        <View
          style={[
            floatingStyles.container,
            {
              borderColor,
              backgroundColor: isFocused ? COLORS.white : COLORS.gray[50],
            },
            multiline && { height: 100, alignItems: "flex-start" },
          ]}
        >
          {icon && (
            <View style={floatingStyles.iconContainer}>
              <Ionicons
                name={icon as any}
                size={20}
                color={isFocused ? COLORS.primary : COLORS.gray[400]}
              />
            </View>
          )}
          <View
            style={[floatingStyles.inputWrapper, !icon && { marginLeft: 16 }]}
          >
            <Animated.Text
              style={[
                floatingStyles.label,
                {
                  top: labelTop,
                  fontSize: labelSize,
                  color: error
                    ? COLORS.error
                    : isFocused
                      ? COLORS.primary
                      : COLORS.gray[400],
                },
              ]}
            >
              {label}
            </Animated.Text>
            <TextInput
              ref={inputRef}
              style={[
                floatingStyles.input,
                multiline && {
                  height: 70,
                  textAlignVertical: "top",
                  paddingTop: 24,
                },
              ]}
              value={value}
              onChangeText={onChangeText}
              onFocus={handleFocus}
              onBlur={handleBlur}
              secureTextEntry={secureTextEntry}
              keyboardType={keyboardType}
              autoCapitalize={autoCapitalize}
              autoCorrect={autoCorrect}
              multiline={multiline}
              placeholderTextColor="transparent"
              blurOnSubmit={!multiline}
            />
          </View>
          {rightElement && (
            <View style={floatingStyles.rightElement}>{rightElement}</View>
          )}
        </View>
        {error && (
          <View style={floatingStyles.errorRow}>
            <Ionicons name="alert-circle" size={14} color={COLORS.error} />
            <Text style={floatingStyles.errorText}>{error}</Text>
          </View>
        )}
      </View>
    );
  },
);

FloatingInput.displayName = "FloatingInput";

const floatingStyles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 14,
    minHeight: 56,
    overflow: "hidden",
  },
  iconContainer: {
    width: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  inputWrapper: {
    flex: 1,
    justifyContent: "center",
    position: "relative",
    minHeight: 56,
  },
  label: {
    position: "absolute",
    left: 0,
    fontWeight: "600",
  },
  input: {
    fontSize: 15,
    color: COLORS.gray[800],
    fontWeight: "500",
    paddingTop: 22,
    paddingBottom: 8,
    paddingRight: 16,
  },
  rightElement: {
    paddingRight: 12,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
    marginLeft: 4,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.error,
    fontWeight: "500",
  },
});

interface ImageUploadCardProps {
  uri: string | null;
  onPress: () => void;
  label: string;
  icon: string;
  error?: string;
  aspectRatio?: number;
  circular?: boolean;
}

const ImageUploadCard = React.memo<ImageUploadCardProps>(
  ({ uri, onPress, label, icon, error, aspectRatio = 16 / 10, circular }) => (
    <View style={{ marginBottom: 16 }}>
      <TouchableOpacity
        style={[
          circular ? styles.circularUpload : styles.imageUploadCard,
          !circular && { aspectRatio },
          error && { borderColor: COLORS.error },
        ]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {uri ? (
          <>
            <Image
              source={{ uri }}
              style={circular ? styles.circularImage : styles.uploadedImageNew}
            />
            <View style={styles.imageOverlay}>
              <View style={styles.changePhotoBtn}>
                <Ionicons name="camera" size={16} color={COLORS.white} />
                <Text style={styles.changePhotoText}>Change</Text>
              </View>
            </View>
          </>
        ) : (
          <View style={styles.uploadPlaceholderNew}>
            <View style={styles.uploadIconCircle}>
              <Ionicons name={icon as any} size={28} color={COLORS.primary} />
            </View>
            <Text style={styles.uploadLabel}>{label}</Text>
            <Text style={styles.uploadHint}>Tap to upload</Text>
          </View>
        )}
      </TouchableOpacity>
      {error && (
        <View style={floatingStyles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={COLORS.error} />
          <Text style={floatingStyles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  ),
);

ImageUploadCard.displayName = "ImageUploadCard";

interface SectionCardProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  icon?: string;
}

const SectionCard = React.memo<SectionCardProps>(
  ({ children, title, subtitle, icon }) => (
    <View style={styles.sectionCard}>
      {(title || subtitle) && (
        <View style={styles.sectionHeader}>
          {icon && (
            <View style={styles.sectionIconBg}>
              <Ionicons name={icon as any} size={20} color={COLORS.primary} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            {title && <Text style={styles.sectionTitle}>{title}</Text>}
            {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
          </View>
        </View>
      )}
      {children}
    </View>
  ),
);

SectionCard.displayName = "SectionCard";

export default function RiderRegisterScreen() {
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const { login } = useAuthStore();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(
    null,
  );
  const [checkingUsername, setCheckingUsername] = useState(false);
  const usernameTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [vehicleType, setVehicleType] = useState<VehicleType | null>(null);
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleImage, setVehicleImage] = useState<string | null>(null);

  const [idType, setIdType] = useState<string | null>(null);
  const [idNumber, setIdNumber] = useState("");
  const [idImage, setIdImage] = useState<string | null>(null);
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseImage, setLicenseImage] = useState<string | null>(null);

  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const cleanPhone = useCallback((v: string) => v.replace(/\s/g, ""), []);
  const isValidGhPhone = useCallback(
    (v: string) => /^(\+233|0)[0-9]{9}$/.test(cleanPhone(v)),
    [cleanPhone],
  );

  const clearError = useCallback((field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const updated = { ...prev };
      delete updated[field];
      return updated;
    });
  }, []);

  const handleFullNameChange = useCallback(
    (v: string) => {
      setFullName(v);
      clearError("fullName");
    },
    [clearError],
  );

  const handleEmailChange = useCallback(
    (v: string) => {
      setEmail(v);
      clearError("email");
    },
    [clearError],
  );

  const handlePhoneChange = useCallback(
    (v: string) => {
      setPhone(v.replace(/[^0-9+ ]/g, ""));
      clearError("phone");
    },
    [clearError],
  );

  const handlePasswordChange = useCallback(
    (v: string) => {
      setPassword(v.replace(/\s/g, ""));
      clearError("password");
    },
    [clearError],
  );

  const handleConfirmPasswordChange = useCallback(
    (v: string) => {
      setConfirmPassword(v.replace(/\s/g, ""));
      clearError("confirmPassword");
    },
    [clearError],
  );

  const handlePlateNumberChange = useCallback(
    (v: string) => {
      setPlateNumber(v);
      clearError("plateNumber");
    },
    [clearError],
  );

  const handleIdNumberChange = useCallback(
    (v: string) => {
      setIdNumber(v);
      clearError("idNumber");
    },
    [clearError],
  );

  const handleLicenseNumberChange = useCallback(
    (v: string) => {
      setLicenseNumber(v);
      clearError("licenseNumber");
    },
    [clearError],
  );

  const handleCityChange = useCallback(
    (v: string) => {
      setCity(v);
      clearError("city");
    },
    [clearError],
  );

  const handleAddressChange = useCallback(
    (v: string) => {
      setAddress(v);
      clearError("address");
    },
    [clearError],
  );

  const checkUsernameAvailability = useCallback(async (uname: string) => {
    if (uname.length < 3) {
      setUsernameAvailable(null);
      return;
    }

    setCheckingUsername(true);
    try {
      const available = await checkUsernameAvailable(uname);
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

  const handleUsernameChange = useCallback(
    (value: string) => {
      const cleanUsername = value.toLowerCase().replace(/[^a-z0-9_]/g, "");
      setUsername(cleanUsername);
      setUsernameAvailable(null);
      clearError("username");

      if (usernameTimerRef.current) {
        clearTimeout(usernameTimerRef.current);
      }

      if (cleanUsername.length >= 3) {
        usernameTimerRef.current = setTimeout(() => {
          checkUsernameAvailability(cleanUsername);
        }, 600);
      }
    },
    [clearError, checkUsernameAvailability],
  );

  const pickImage = useCallback(
    async (
      setter: (uri: string | null) => void,
      aspect: [number, number] = [1, 1],
    ) => {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission needed", "Please allow access to your photos");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect,
        quality: 0.8,
      });

      if (!result.canceled) {
        setter(result.assets[0].uri);
      }
    },
    [],
  );

  const pickVehicleImage = useCallback(
    () => pickImage(setVehicleImage, [16, 9]),
    [pickImage],
  );
  const pickIdImage = useCallback(
    () => pickImage(setIdImage, [16, 10]),
    [pickImage],
  );
  const pickLicenseImage = useCallback(
    () => pickImage(setLicenseImage, [16, 10]),
    [pickImage],
  );
  const pickProfileImage = useCallback(
    () => pickImage(setProfileImage),
    [pickImage],
  );

  const validateStep1 = useCallback(() => {
    const e: Record<string, string> = {};
    if (!fullName.trim()) e.fullName = "Full name is required";
    else if (fullName.trim().length < 3)
      e.fullName = "Name must be at least 3 characters";

    if (!username.trim()) {
      e.username = "Username is required";
    } else if (username.length < 3) {
      e.username = "Username must be at least 3 characters";
    } else if (username.length > 20) {
      e.username = "Username must be less than 20 characters";
    } else if (!/^[a-z0-9_]+$/.test(username)) {
      e.username = "Username can only contain letters, numbers, and underscore";
    } else if (usernameAvailable === false) {
      e.username = "This username is already taken";
    }

    const emailTrimmed = email.trim();
    if (emailTrimmed && !/\S+@\S+\.\S+/.test(emailTrimmed)) {
      e.email = "Invalid email format";
    }

    if (!phone.trim()) {
      e.phone = "Phone number is required";
    } else if (!isValidGhPhone(phone)) {
      e.phone = "Please enter a valid Ghana phone number";
    }

    if (!password) {
      e.password = "Password is required";
    } else if (password.length < 8) {
      e.password = "Password must be at least 8 characters";
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      e.password = "Must contain uppercase, lowercase, and a number";
    }

    if (!confirmPassword) {
      e.confirmPassword = "Please confirm your password";
    } else if (password !== confirmPassword) {
      e.confirmPassword = "Passwords do not match";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }, [
    fullName,
    username,
    usernameAvailable,
    email,
    phone,
    isValidGhPhone,
    password,
    confirmPassword,
  ]);

  const validateStep2 = useCallback(() => {
    const e: Record<string, string> = {};
    if (!vehicleType) e.vehicleType = "Please select your vehicle type";
    if (vehicleType && vehicleType !== "bicycle" && !plateNumber.trim()) {
      e.plateNumber = "Plate number is required for motorized vehicles";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [vehicleType, plateNumber]);

  const validateStep3 = useCallback(() => {
    const e: Record<string, string> = {};
    if (!idType) e.idType = "Please select ID type";
    if (!idNumber.trim()) e.idNumber = "ID number is required";
    if (!idImage) e.idImage = "Please upload your ID image";
    if (vehicleType && vehicleType !== "bicycle") {
      if (!licenseNumber.trim()) e.licenseNumber = "License number is required";
      if (!licenseImage) e.licenseImage = "Please upload your license image";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [idType, idNumber, idImage, vehicleType, licenseNumber, licenseImage]);

  const validateStep4 = useCallback(() => {
    const e: Record<string, string> = {};
    if (!region) e.region = "Please select your region";
    if (!city.trim()) e.city = "City is required";
    if (!address.trim()) e.address = "Address is required";
    if (!profileImage) e.profileImage = "Please upload a profile photo";
    if (!agreedToTerms) e.terms = "You must agree to the terms and conditions";
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [region, city, address, profileImage, agreedToTerms]);

  const handleBack = useCallback(() => {
    if (step > 1) {
      setStep((step - 1) as Step);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } else {
      router.back();
    }
  }, [step]);

  const parseBackendErrors = useCallback((error: any): void => {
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
        text2: "Unable to connect to server. Check your internet connection.",
        visibilityTime: 5000,
      });
      return;
    }

    const responseData = error.response.data;
    const status = error.response.status;
    const message = responseData?.message || "Something went wrong";

    if (
      status === 400 &&
      responseData.errors &&
      Array.isArray(responseData.errors) &&
      responseData.errors.length > 0
    ) {
      const backendErrors: Record<string, string> = {};
      responseData.errors.forEach((err: { field: string; message: string }) => {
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
      const step2Fields = ["vehicleType", "vehiclePlateNumber"];
      const step3Fields = [
        "idType",
        "idNumber",
        "idDocument",
        "driversLicenseNo",
        "driversLicense",
      ];
      const step4Fields = ["region", "city", "location", "profileImage"];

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

      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: Object.values(backendErrors)[0] || "Please fix the errors",
        visibilityTime: 4000,
      });
      return;
    }

    if (status === 400) {
      Toast.show({
        type: "error",
        text1: "Invalid Request",
        text2: message,
        visibilityTime: 4000,
      });
      return;
    }

    if (status === 409) {
      const msg = message.toLowerCase();

      if (msg.includes("username")) {
        setErrors((prev) => ({ ...prev, username: message }));
        setUsernameAvailable(false);
        setStep(1);
        Toast.show({
          type: "error",
          text1: "Username Taken",
          text2: message,
          visibilityTime: 4000,
        });
      } else if (msg.includes("phone")) {
        setErrors((prev) => ({ ...prev, phone: message }));
        setStep(1);
        Toast.show({
          type: "error",
          text1: "Phone Already Registered",
          text2: message,
          visibilityTime: 4000,
        });
      } else if (msg.includes("email")) {
        setErrors((prev) => ({ ...prev, email: message }));
        setStep(1);
        Toast.show({
          type: "error",
          text1: "Email Already Registered",
          text2: message,
          visibilityTime: 4000,
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Registration Failed",
          text2: message,
          visibilityTime: 4000,
        });
      }
      return;
    }

    if (status === 403) {
      Toast.show({
        type: "error",
        text1: "Account Suspended",
        text2: message,
        visibilityTime: 5000,
      });
      return;
    }

    Toast.show({
      type: "error",
      text1: "Registration Failed",
      text2: message,
      visibilityTime: 4000,
    });
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!validateStep4()) return;

    setLoading(true);
    try {
      let profileImageFile:
        | { uri: string; type: string; name: string }
        | undefined;
      if (profileImage) {
        profileImageFile = {
          uri: profileImage,
          type: getMimeType(profileImage),
          name: getFileName(profileImage, "profile"),
        };
      }

      let vehicleImageFile:
        | { uri: string; type: string; name: string }
        | undefined;
      if (vehicleImage) {
        vehicleImageFile = {
          uri: vehicleImage,
          type: getMimeType(vehicleImage),
          name: getFileName(vehicleImage, "vehicle"),
        };
      }

      let idDocumentFile:
        | { uri: string; type: string; name: string }
        | undefined;
      if (idImage) {
        idDocumentFile = {
          uri: idImage,
          type: getMimeType(idImage),
          name: getFileName(idImage, "id_document"),
        };
      }

      let driversLicenseFile:
        | { uri: string; type: string; name: string }
        | undefined;
      if (licenseImage) {
        driversLicenseFile = {
          uri: licenseImage,
          type: getMimeType(licenseImage),
          name: getFileName(licenseImage, "drivers_license"),
        };
      }

      const result = await registerRider({
        fullName: fullName.trim(),
        username: username.trim(),
        email: email.trim() || undefined,
        phone: cleanPhone(phone),
        password,
        region: REGION_VALUE_MAP[region] || region,
        city: city.trim(),
        location: address.trim(),
        vehicleType: vehicleType ? VEHICLE_TYPE_MAP[vehicleType] : "",
        vehiclePlateNumber:
          vehicleType && vehicleType !== "bicycle"
            ? plateNumber.trim()
            : undefined,
        idType: idType || "",
        idNumber: idNumber.trim(),
        driversLicenseNo:
          vehicleType && vehicleType !== "bicycle"
            ? licenseNumber.trim()
            : undefined,
        profileImage: profileImageFile,
        vehicleImage: vehicleImageFile,
        idDocument: idDocumentFile,
        driversLicense: driversLicenseFile,
      });

      login(result.user, result.token);

      if (result.verificationMessage) {
        Toast.show({
          type: "success",
          text1: "Application Submitted!",
          text2:
            result.verificationMessage ||
            "Your rider application has been submitted. We'll review it within 24-48 hours.",
          visibilityTime: 5000,
          onHide: () => {
            router.replace("/(auth)/login");
          },
        });
      } else {
        Toast.show({
          type: "success",
          text1: "Registration Successful!",
          text2: "Your rider application has been submitted for review.",
          visibilityTime: 4000,
        });
        router.replace("/(auth)/login");
      }
    } catch (error: any) {
      if (__DEV__) {
        console.warn(
          "Rider registration error:",
          error?.response?.data || error.message,
        );
      }
      parseBackendErrors(error);
    } finally {
      setLoading(false);
    }
  }, [
    validateStep4,
    profileImage,
    vehicleImage,
    idImage,
    licenseImage,
    fullName,
    username,
    email,
    phone,
    cleanPhone,
    password,
    region,
    city,
    address,
    vehicleType,
    plateNumber,
    idType,
    idNumber,
    licenseNumber,
    login,
    parseBackendErrors,
  ]);

  const handleNext = useCallback(() => {
    let isValid = false;
    switch (step) {
      case 1:
        isValid = validateStep1();
        break;
      case 2:
        isValid = validateStep2();
        break;
      case 3:
        isValid = validateStep3();
        break;
      case 4:
        isValid = validateStep4();
        break;
    }

    if (isValid) {
      if (step < 4) {
        setStep((step + 1) as Step);
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      } else {
        handleSubmit();
      }
    }
  }, [
    step,
    validateStep1,
    validateStep2,
    validateStep3,
    validateStep4,
    handleSubmit,
  ]);

  const getPasswordStrength = useCallback(() => {
    let score = 0;
    if (password.length >= 4) score++;
    if (password.length >= 6) score++;
    if (password.length >= 8) score++;
    if (
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password)
    )
      score++;
    return score;
  }, [password]);

  const strengthColors = [
    COLORS.gray[200],
    COLORS.error,
    "#F59E0B",
    "#10B981",
    COLORS.primary,
  ];
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];

  const usernameRightElement = React.useMemo(() => {
    if (username.length < 3) return undefined;
    if (checkingUsername) {
      return <Ionicons name="sync" size={20} color={COLORS.gray[400]} />;
    }
    if (usernameAvailable === true) {
      return <Ionicons name="checkmark-circle" size={20} color="#10B981" />;
    }
    if (usernameAvailable === false) {
      return <Ionicons name="close-circle" size={20} color={COLORS.error} />;
    }
    return undefined;
  }, [username.length, checkingUsername, usernameAvailable]);

  const passwordRightElement = React.useMemo(
    () => (
      <TouchableOpacity
        onPress={() => setShowPassword((p) => !p)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons
          name={showPassword ? "eye-off-outline" : "eye-outline"}
          size={20}
          color={COLORS.gray[400]}
        />
      </TouchableOpacity>
    ),
    [showPassword],
  );

  const confirmPasswordRightElement = React.useMemo(
    () => (
      <TouchableOpacity
        onPress={() => setShowConfirmPassword((p) => !p)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons
          name={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
          size={20}
          color={COLORS.gray[400]}
        />
      </TouchableOpacity>
    ),
    [showConfirmPassword],
  );

  const renderStepIndicator = () => (
    <View style={styles.stepRow}>
      {[1, 2, 3, 4].map((s, i) => {
        const isActive = s === step;
        const isCompleted = s < step;
        return (
          <React.Fragment key={s}>
            <TouchableOpacity
              onPress={() => {
                if (s < step) setStep(s as Step);
              }}
              disabled={s >= step}
              style={styles.stepItem}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.stepCircle,
                  isActive && styles.stepCircleActive,
                  isCompleted && styles.stepCircleCompleted,
                ]}
              >
                {isCompleted ? (
                  <Ionicons name="checkmark" size={14} color={COLORS.white} />
                ) : (
                  <Text
                    style={[
                      styles.stepCircleText,
                      isActive && styles.stepCircleTextActive,
                    ]}
                  >
                    {s}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  isActive && styles.stepLabelActive,
                  isCompleted && styles.stepLabelCompleted,
                ]}
              >
                {STEP_LABELS[i]}
              </Text>
            </TouchableOpacity>
            {s < 4 && (
              <View
                style={[
                  styles.stepConnector,
                  isCompleted && styles.stepConnectorActive,
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <SectionCard
        title="Personal Information"
        subtitle="Let's start with your basic details"
        icon="person-outline"
      >
        <FloatingInput
          label="Full Name"
          value={fullName}
          onChangeText={handleFullNameChange}
          icon="person-outline"
          error={errors.fullName}
          autoCapitalize="words"
        />

        <FloatingInput
          label="Username"
          value={username}
          onChangeText={handleUsernameChange}
          icon="at-outline"
          error={errors.username}
          autoCapitalize="none"
          autoCorrect={false}
          rightElement={usernameRightElement}
        />
        {username.length >= 3 &&
          !errors.username &&
          usernameAvailable === true && (
            <View style={styles.successBadge}>
              <Ionicons name="checkmark-circle" size={14} color="#10B981" />
              <Text style={styles.successBadgeText}>Username available</Text>
            </View>
          )}

        <FloatingInput
          label="Email Address (Optional)"
          value={email}
          onChangeText={handleEmailChange}
          keyboardType="email-address"
          autoCapitalize="none"
          icon="mail-outline"
          error={errors.email}
        />

        <FloatingInput
          label="Phone Number"
          value={phone}
          onChangeText={handlePhoneChange}
          keyboardType="phone-pad"
          icon="call-outline"
          error={errors.phone}
        />
      </SectionCard>

      <SectionCard
        title="Security"
        subtitle="Create a strong password"
        icon="shield-checkmark-outline"
      >
        <FloatingInput
          label="Password"
          value={password}
          onChangeText={handlePasswordChange}
          secureTextEntry={!showPassword}
          icon="lock-closed-outline"
          error={errors.password}
          rightElement={passwordRightElement}
        />

        {password.length > 0 && (
          <View style={styles.strengthRow}>
            {[1, 2, 3, 4].map((i) => (
              <View
                key={i}
                style={[
                  styles.strengthSegment,
                  {
                    backgroundColor:
                      i <= getPasswordStrength()
                        ? strengthColors[getPasswordStrength()]
                        : COLORS.gray[200],
                  },
                ]}
              />
            ))}
            <Text
              style={[
                styles.strengthLabel,
                { color: strengthColors[getPasswordStrength()] },
              ]}
            >
              {strengthLabels[getPasswordStrength()]}
            </Text>
          </View>
        )}

        <FloatingInput
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={handleConfirmPasswordChange}
          secureTextEntry={!showConfirmPassword}
          icon="lock-closed-outline"
          error={errors.confirmPassword}
          rightElement={confirmPasswordRightElement}
        />
      </SectionCard>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <SectionCard
        title="Vehicle Information"
        subtitle="Tell us about your delivery vehicle"
        icon="car-outline"
      >
        <Text style={styles.selectLabel}>Select Vehicle Type</Text>
        <View style={styles.vehicleGrid}>
          {VEHICLE_TYPES.map((v) => {
            const selected = vehicleType === v.key;
            return (
              <TouchableOpacity
                key={v.key}
                style={[
                  styles.vehicleCard,
                  selected && styles.vehicleCardSelected,
                ]}
                onPress={() => {
                  setVehicleType(v.key);
                  clearError("vehicleType");
                }}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.vehicleIconBg,
                    selected && styles.vehicleIconBgSelected,
                  ]}
                >
                  <Ionicons
                    name={v.icon as any}
                    size={28}
                    color={selected ? COLORS.white : COLORS.gray[500]}
                  />
                </View>
                <Text
                  style={[
                    styles.vehicleLabel,
                    selected && styles.vehicleLabelSelected,
                  ]}
                >
                  {v.label}
                </Text>
                {selected && (
                  <View style={styles.vehicleCheck}>
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
        {errors.vehicleType && (
          <View style={floatingStyles.errorRow}>
            <Ionicons name="alert-circle" size={14} color={COLORS.error} />
            <Text style={floatingStyles.errorText}>{errors.vehicleType}</Text>
          </View>
        )}

        {vehicleType && vehicleType !== "bicycle" && (
          <>
            <View style={{ marginTop: 20 }} />
            <FloatingInput
              label="Plate Number"
              value={plateNumber}
              onChangeText={handlePlateNumberChange}
              autoCapitalize="characters"
              icon="pricetag-outline"
              error={errors.plateNumber}
            />

            <Text style={styles.selectLabel}>Vehicle Photo (Optional)</Text>
            <ImageUploadCard
              uri={vehicleImage}
              onPress={pickVehicleImage}
              label="Upload Vehicle Photo"
              icon="camera-outline"
              aspectRatio={16 / 9}
            />
          </>
        )}
      </SectionCard>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <SectionCard
        title="Identification"
        subtitle="Upload your identification documents"
        icon="shield-outline"
      >
        <Text style={styles.selectLabel}>ID Type</Text>
        <View style={styles.idGrid}>
          {ID_TYPES.map((id) => {
            const selected = idType === id.key;
            return (
              <TouchableOpacity
                key={id.key}
                style={[styles.idChip, selected && styles.idChipSelected]}
                onPress={() => {
                  setIdType(id.key);
                  clearError("idType");
                }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={id.icon as any}
                  size={18}
                  color={selected ? COLORS.primary : COLORS.gray[500]}
                />
                <Text
                  style={[
                    styles.idChipText,
                    selected && styles.idChipTextSelected,
                  ]}
                >
                  {id.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {errors.idType && (
          <View style={floatingStyles.errorRow}>
            <Ionicons name="alert-circle" size={14} color={COLORS.error} />
            <Text style={floatingStyles.errorText}>{errors.idType}</Text>
          </View>
        )}

        <View style={{ marginTop: 8 }} />
        <FloatingInput
          label="ID Number"
          value={idNumber}
          onChangeText={handleIdNumberChange}
          icon="card-outline"
          error={errors.idNumber}
        />

        <Text style={styles.selectLabel}>ID Photo</Text>
        <ImageUploadCard
          uri={idImage}
          onPress={pickIdImage}
          label="Upload ID Photo"
          icon="document-outline"
          error={errors.idImage}
        />
      </SectionCard>

      {vehicleType && vehicleType !== "bicycle" && (
        <SectionCard
          title="Driver's License"
          subtitle="Required for motorized vehicles"
          icon="document-text-outline"
        >
          <FloatingInput
            label="License Number"
            value={licenseNumber}
            onChangeText={handleLicenseNumberChange}
            icon="document-text-outline"
            error={errors.licenseNumber}
          />

          <Text style={styles.selectLabel}>License Photo</Text>
          <ImageUploadCard
            uri={licenseImage}
            onPress={pickLicenseImage}
            label="Upload License Photo"
            icon="document-outline"
            error={errors.licenseImage}
          />
        </SectionCard>
      )}
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <SectionCard
        title="Profile Photo"
        subtitle="Add a clear photo of yourself"
        icon="camera-outline"
      >
        <View style={{ alignItems: "center" }}>
          <ImageUploadCard
            uri={profileImage}
            onPress={pickProfileImage}
            label="Add Photo"
            icon="person-outline"
            error={errors.profileImage}
            circular
          />
        </View>
      </SectionCard>

      <SectionCard
        title="Delivery Location"
        subtitle="Where will you be delivering?"
        icon="location-outline"
      >
        <Text style={styles.selectLabel}>Region</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16 }}
          contentContainerStyle={{ gap: 8, paddingRight: 8 }}
        >
          {REGIONS.map((r) => {
            const selected = region === r;
            return (
              <TouchableOpacity
                key={r}
                style={[
                  styles.regionChip,
                  selected && styles.regionChipSelected,
                ]}
                onPress={() => {
                  setRegion(r);
                  clearError("region");
                }}
                activeOpacity={0.7}
              >
                {selected && (
                  <Ionicons
                    name="checkmark-circle"
                    size={14}
                    color={COLORS.primary}
                    style={{ marginRight: 4 }}
                  />
                )}
                <Text
                  style={[
                    styles.regionChipText,
                    selected && styles.regionChipTextSelected,
                  ]}
                >
                  {r}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {errors.region && (
          <View
            style={[
              floatingStyles.errorRow,
              { marginTop: -8, marginBottom: 8 },
            ]}
          >
            <Ionicons name="alert-circle" size={14} color={COLORS.error} />
            <Text style={floatingStyles.errorText}>{errors.region}</Text>
          </View>
        )}

        <FloatingInput
          label="City"
          value={city}
          onChangeText={handleCityChange}
          icon="business-outline"
          error={errors.city}
        />

        <FloatingInput
          label="Address"
          value={address}
          onChangeText={handleAddressChange}
          icon="location-outline"
          error={errors.address}
          multiline
        />
      </SectionCard>

      <SectionCard>
        <TouchableOpacity
          style={styles.termsRow}
          onPress={() => {
            setAgreedToTerms(!agreedToTerms);
            clearError("terms");
          }}
          activeOpacity={0.7}
        >
          <View
            style={[
              styles.checkboxNew,
              agreedToTerms && styles.checkboxCheckedNew,
              errors.terms && { borderColor: COLORS.error },
            ]}
          >
            {agreedToTerms && (
              <Ionicons name="checkmark" size={14} color={COLORS.white} />
            )}
          </View>
          <Text style={styles.termsText}>
            I confirm the information is accurate. I agree to the{" "}
            <Text style={styles.termsLink}>Terms of Service</Text>,{" "}
            <Text style={styles.termsLink}>Privacy Policy</Text>, and{" "}
            <Text style={styles.termsLink}>Rider Agreement</Text>.
          </Text>
        </TouchableOpacity>
        {errors.terms && (
          <View style={[floatingStyles.errorRow, { marginTop: 4 }]}>
            <Ionicons name="alert-circle" size={14} color={COLORS.error} />
            <Text style={floatingStyles.errorText}>{errors.terms}</Text>
          </View>
        )}
      </SectionCard>

      <View style={styles.infoBanner}>
        <View style={styles.infoBannerIcon}>
          <Ionicons name="time-outline" size={22} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.infoBannerTitle}>Verification Process</Text>
          <Text style={styles.infoBannerText}>
            Our team will review your documents within 24-48 hours. You&apos;ll
            receive a notification once verified.
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
            <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Become a Rider</Text>
            <Text style={styles.headerSubtitle}>Step {step} of 4</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.progressBarBg}>
          <LinearGradient
            colors={[COLORS.primary, COLORS.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressBarFill, { width: `${(step / 4) * 100}%` }]}
          />
        </View>

        {renderStepIndicator()}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}

          <View style={{ height: 100 }} />
        </ScrollView>

        <View style={styles.footer}>
          {step > 1 && (
            <TouchableOpacity
              style={styles.backFooterBtn}
              onPress={handleBack}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={20} color={COLORS.gray[600]} />
            </TouchableOpacity>
          )}
          <View style={{ flex: 1 }}>
            <Button
              title={step === 4 ? "Submit Application" : "Continue"}
              onPress={handleNext}
              loading={loading}
              fullWidth
              size="lg"
              disabled={
                step === 1 && (usernameAvailable === false || checkingUsername)
              }
              icon={
                step === 4 ? (
                  <Ionicons name="checkmark" size={20} color={COLORS.white} />
                ) : (
                  <Ionicons
                    name="arrow-forward"
                    size={20}
                    color={COLORS.white}
                  />
                )
              }
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F6FA",
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.gray[400],
    marginTop: 2,
    fontWeight: "500",
  },
  progressBarBg: {
    height: 4,
    backgroundColor: COLORS.gray[100],
    borderRadius: 2,
    marginBottom: 16,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 2,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  stepItem: {
    alignItems: "center",
    gap: 4,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  stepCircleActive: {
    backgroundColor: COLORS.primary + "15",
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  stepCircleCompleted: {
    backgroundColor: "#10B981",
  },
  stepCircleText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.gray[400],
  },
  stepCircleTextActive: {
    color: COLORS.primary,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.gray[400],
  },
  stepLabelActive: {
    color: COLORS.primary,
  },
  stepLabelCompleted: {
    color: "#10B981",
  },
  stepConnector: {
    width: 28,
    height: 2,
    backgroundColor: COLORS.gray[200],
    marginHorizontal: 4,
    marginBottom: 16,
    borderRadius: 1,
  },
  stepConnectorActive: {
    backgroundColor: "#10B981",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 0,
  },
  stepContent: {
    gap: 16,
  },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  sectionIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.gray[400],
    marginTop: 2,
  },
  selectLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.gray[500],
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  vehicleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  vehicleCard: {
    width: (SCREEN_WIDTH - 32 - 40 - 10) / 2,
    paddingVertical: 18,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: COLORS.gray[50],
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    alignItems: "center",
    position: "relative",
  },
  vehicleCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "08",
  },
  vehicleIconBg: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  vehicleIconBgSelected: {
    backgroundColor: COLORS.primary,
  },
  vehicleLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  vehicleLabelSelected: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  vehicleCheck: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  idGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  idChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.gray[50],
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
  },
  idChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "08",
  },
  idChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  idChipTextSelected: {
    color: COLORS.primary,
  },
  imageUploadCard: {
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: COLORS.gray[200],
    backgroundColor: COLORS.gray[50],
    overflow: "hidden",
    position: "relative",
  },
  circularUpload: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: COLORS.gray[200],
    backgroundColor: COLORS.gray[50],
    overflow: "hidden",
    position: "relative",
  },
  circularImage: {
    width: "100%",
    height: "100%",
  },
  uploadedImageNew: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  changePhotoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  changePhotoText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "600",
  },
  uploadPlaceholderNew: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 24,
  },
  uploadIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  uploadLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.gray[600],
    marginBottom: 4,
  },
  uploadHint: {
    fontSize: 12,
    color: COLORS.gray[400],
  },
  regionChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
  },
  regionChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "08",
  },
  regionChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  regionChipTextSelected: {
    color: COLORS.primary,
  },
  termsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  checkboxNew: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.gray[300],
    justifyContent: "center",
    alignItems: "center",
    marginTop: 1,
  },
  checkboxCheckedNew: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  termsText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.gray[500],
    lineHeight: 20,
  },
  termsLink: {
    color: COLORS.primary,
    fontWeight: "600",
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: 16,
    backgroundColor: COLORS.primary + "08",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.primary + "20",
  },
  infoBannerIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  infoBannerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: 4,
  },
  infoBannerText: {
    fontSize: 13,
    color: COLORS.gray[500],
    lineHeight: 19,
  },
  successBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: -8,
    marginBottom: 8,
    marginLeft: 4,
  },
  successBadgeText: {
    fontSize: 12,
    color: "#10B981",
    fontWeight: "600",
  },
  strengthRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -8,
    marginBottom: 12,
  },
  strengthSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginLeft: 4,
    width: 40,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.sm,
  },
  backFooterBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
});
