/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  ApiErrorResponse,
  checkUsernameAvailable,
  isAxiosError,
  registerBuyer,
} from "@/api/auth";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useAuthStore } from "@/store/authStore";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

export default function RegisterScreen() {
  const [formData, setFormData] = useState({
    fullName: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(
    null,
  );
  const [checkingUsername, setCheckingUsername] = useState(false);

  const usernameTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { login } = useAuthStore();

  const updateField = (field: string, value: string) => {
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

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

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

    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!formData.phone) {
      newErrors.phone = "Phone number is required";
    } else if (!/^(\+233|0)[0-9]{9}$/.test(formData.phone.replace(/\s/g, ""))) {
      newErrors.phone = "Please enter a valid Ghana phone number";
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

    if (!agreedToTerms) {
      newErrors.terms = "You must agree to the terms and conditions";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const parseBackendErrors = (error: any): void => {
    if (!isAxiosError(error)) {
      Alert.alert("Error", "Something went wrong. Please try again.");
      return;
    }
    if (!error.response) {
      Alert.alert(
        "Connection Error",
        "Unable to connect to server. Please check:\n\n" +
          "• Is the backend server running?\n" +
          "• Are you on the same WiFi network?\n" +
          "• Check the API URL in client.ts",
      );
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
      return;
    }

    if (status === 409) {
      const msg = responseData.message.toLowerCase();
      if (msg.includes("username")) {
        setErrors((prev) => ({ ...prev, username: responseData.message }));
        setUsernameAvailable(false);
      } else if (msg.includes("phone")) {
        setErrors((prev) => ({ ...prev, phone: responseData.message }));
      } else if (msg.includes("email")) {
        setErrors((prev) => ({ ...prev, email: responseData.message }));
      } else {
        Alert.alert("Registration Failed", responseData.message);
      }
      return;
    }

    if (status === 403) {
      Alert.alert("Account Suspended", responseData.message);
      return;
    }

    Alert.alert(
      "Registration Failed",
      responseData.message || "Please try again later.",
    );
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = await registerBuyer({
        fullName: formData.fullName.trim(),
        username: formData.username.trim(),
        email: formData.email.trim() || undefined,
        phone: formData.phone.replace(/\s/g, ""),
        password: formData.password,
      });

      login(result.user, result.token);

      router.replace("/(auth)/login");
    } catch (error: any) {
      console.error(
        "Registration error:",
        error?.response?.data || error.message,
      );
      parseBackendErrors(error);
    } finally {
      setLoading(false);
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

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.primaryLight]}
        style={styles.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.patternContainer}>
          <View style={[styles.patternCircle, styles.patternCircle1]} />
          <View style={[styles.patternCircle, styles.patternCircle2]} />
          <View style={[styles.patternCircle, styles.patternCircle3]} />
        </View>

        <SafeAreaView edges={["top"]}>
          <View style={styles.headerContent}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <View style={styles.headerTextContainer}>
              <Text style={styles.headerTitle}>Join Harvest Hub 🛒</Text>
              <Text style={styles.headerSubtitle}>
                Buy fresh produce directly from local farmers
              </Text>
            </View>

            <View style={styles.floatingIcons}>
              <View style={[styles.floatingIcon, styles.floatingIcon1]}>
                <Text style={styles.floatingEmoji}>🥬</Text>
              </View>
              <View style={[styles.floatingIcon, styles.floatingIcon2]}>
                <Text style={styles.floatingEmoji}>🍅</Text>
              </View>
              <View style={[styles.floatingIcon, styles.floatingIcon3]}>
                <Text style={styles.floatingEmoji}>🌽</Text>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.formContainer}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formCard}>
            <View style={styles.progressContainer}>
              <View style={styles.progressStep}>
                <View style={[styles.progressDot, styles.progressDotActive]}>
                  <Ionicons name="person" size={14} color={COLORS.white} />
                </View>
                <Text style={styles.progressLabel}>Details</Text>
              </View>
              <View style={styles.progressLine} />
              <View style={styles.progressStep}>
                <View style={styles.progressDot}>
                  <Ionicons
                    name="checkmark"
                    size={14}
                    color={COLORS.gray[400]}
                  />
                </View>
                <Text
                  style={[styles.progressLabel, styles.progressLabelInactive]}
                >
                  Done
                </Text>
              </View>
            </View>

            <View style={styles.formFields}>
              <Input
                label="Full Name"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChangeText={(value) => updateField("fullName", value)}
                leftIcon="person-outline"
                error={errors.fullName}
                autoCapitalize="words"
              />

              <View style={styles.usernameContainer}>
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
              </View>

              <Input
                label="Phone Number"
                placeholder="0XX XXX XXXX"
                value={formData.phone}
                onChangeText={(value) => updateField("phone", value)}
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
                  onChangeText={(value) => updateField("email", value)}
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
                onChangeText={(v) =>
                  updateField("password", v.replace(/\s/g, ""))
                }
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
                    <View
                      style={[
                        styles.strengthBar,
                        formData.password.length >= 1 && styles.strengthBarWeak,
                      ]}
                    />
                    <View
                      style={[
                        styles.strengthBar,
                        formData.password.length >= 4 &&
                          styles.strengthBarMedium,
                      ]}
                    />
                    <View
                      style={[
                        styles.strengthBar,
                        formData.password.length >= 6 &&
                          styles.strengthBarStrong,
                      ]}
                    />
                    <View
                      style={[
                        styles.strengthBar,
                        formData.password.length >= 8 &&
                          /[A-Z]/.test(formData.password) &&
                          /[0-9]/.test(formData.password) &&
                          styles.strengthBarVeryStrong,
                      ]}
                    />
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
                    <Ionicons name="checkmark" size={14} color={COLORS.white} />
                  )}
                </View>
                <Text style={styles.termsText}>
                  I agree to the{" "}
                  <Text style={styles.termsLink}>Terms of Service</Text> and{" "}
                  <Text style={styles.termsLink}>Privacy Policy</Text>
                </Text>
              </TouchableOpacity>
              {errors.terms && (
                <Text style={styles.termsError}>{errors.terms}</Text>
              )}

              <Button
                title="Create Account"
                onPress={handleRegister}
                loading={loading}
                fullWidth
                size="lg"
                style={styles.registerButton}
                disabled={usernameAvailable === false || checkingUsername}
              />
            </View>
          </View>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/(auth)/login")}>
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: SPACING.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerGradient: {
    paddingBottom: 60,
    overflow: "hidden",
  },
  patternContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  patternCircle: {
    position: "absolute",
    borderRadius: 1000,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  patternCircle1: {
    width: 200,
    height: 200,
    top: -50,
    right: -50,
  },
  patternCircle2: {
    width: 150,
    height: 150,
    top: 50,
    left: -30,
  },
  patternCircle3: {
    width: 100,
    height: 100,
    bottom: 20,
    right: 50,
  },
  headerContent: {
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
  headerTextContainer: {
    marginTop: SPACING.lg,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.md,
    color: "rgba(255,255,255,0.8)",
    marginTop: SPACING.xs,
  },
  floatingIcons: {
    position: "absolute",
    right: SPACING.lg,
    top: SPACING.md,
    height: "100%",
  },
  floatingIcon: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  floatingIcon1: {
    top: 0,
    right: 0,
  },
  floatingIcon2: {
    top: 45,
    right: 35,
  },
  floatingIcon3: {
    top: 90,
    right: 5,
  },
  floatingEmoji: {
    fontSize: 20,
  },
  formContainer: {
    flex: 1,
    marginTop: -40,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.lg,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.lg,
  },
  progressStep: {
    alignItems: "center",
  },
  progressDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
  },
  progressDotActive: {
    backgroundColor: COLORS.primary,
  },
  progressLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "600",
    marginTop: 4,
  },
  progressLabelInactive: {
    color: COLORS.gray[400],
  },
  progressLine: {
    width: 60,
    height: 3,
    backgroundColor: COLORS.gray[200],
    marginHorizontal: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  formFields: {
    gap: SPACING.xs,
  },
  usernameContainer: {
    marginBottom: SPACING.sm,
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
  termsContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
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
  termsError: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.error,
    marginBottom: SPACING.sm,
  },
  registerButton: {
    marginTop: SPACING.lg,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: SPACING.lg,
  },
  loginText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },
  loginLink: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
    fontWeight: "700",
  },
});
