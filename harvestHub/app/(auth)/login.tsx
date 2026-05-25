import { ApiErrorResponse, isAxiosError, loginUser } from "@/api/auth";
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
import React, { useState } from "react";
import {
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

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useAuthStore();

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!username.trim()) {
      newErrors.username = "Username is required";
    } else if (username.length < 3) {
      newErrors.username = "Username must be at least 3 characters";
    }

    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const navigateByRole = (role: string) => {
    switch (role) {
      case "FARMER":
        router.replace("/(farmer)/(tabs)");
        break;
      case "RIDER":
        router.replace("/(rider)/(tabs)");
        break;
      case "BUYER":
      default:
        router.replace("/(buyer)/(tabs)");
        break;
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
        text2: "Unable to connect to server. Check your internet connection.",
      });
      return;
    }

    const responseData = error.response.data as ApiErrorResponse;
    const status = error.response.status;

    if (status === 401) {
      setErrors({
        general: responseData.message || "Invalid username or password",
      });
      return;
    }
    if (status === 403) {
      Toast.show({
        type: "error",
        text1: "Account Suspended",
        text2:
          responseData.message ||
          "Your account has been suspended. Contact support.",
        visibilityTime: 5000,
      });
      return;
    }

    if (status === 400 && responseData.errors) {
      const backendErrors: Record<string, string> = {};
      responseData.errors.forEach((err) => {
        backendErrors[err.field] = err.message;
      });
      setErrors(backendErrors);
      return;
    }

    Toast.show({
      type: "error",
      text1: "Login Failed",
      text2: responseData.message || "Please try again later.",
    });
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    setErrors({});
    setLoading(true);

    try {
      const result = await loginUser({
        username: username.trim().toLowerCase(),
        password: password,
      });

      login(result.user, result.token);

      if (result.verificationMessage) {
        Toast.show({
          type: "info",
          text1: "Verification Notice",
          text2: result.verificationMessage,
          visibilityTime: 3000,
          onHide: () => {
            navigateByRole(result.user.role);
          },
        });
      } else {
        Toast.show({
          type: "success",
          text1: "Login Successful",
          text2: `Welcome back, ${result.user.fullName}!`,
          visibilityTime: 2000,
          onHide: () => {
            navigateByRole(result.user.role);
          },
        });
      }
    } catch (error: any) {
      if (__DEV__) {
        console.log(
          "Login failed:",
          error?.response?.status,
          error?.response?.data?.message || error?.message,
        );
      }

      parseBackendErrors(error);
    } finally {
      setLoading(false);
    }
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
        </View>

        <SafeAreaView edges={["top"]}>
          <View style={styles.headerContent}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.white} />
            </TouchableOpacity>

            <View style={styles.welcomeIconContainer}>
              <Text style={styles.welcomeEmoji}>👋</Text>
            </View>
            <Text style={styles.headerTitle}>Welcome Back!</Text>
            <Text style={styles.headerSubtitle}>
              Sign in with your username to continue
            </Text>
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
            {errors.general && (
              <View style={styles.generalErrorContainer}>
                <Ionicons name="alert-circle" size={20} color={COLORS.error} />
                <Text style={styles.generalErrorText}>{errors.general}</Text>
              </View>
            )}

            <Input
              label="Username"
              placeholder="Enter your username"
              value={username}
              onChangeText={(text) => {
                const cleanUsername = text
                  .toLowerCase()
                  .replace(/[^a-z0-9_]/g, "");
                setUsername(cleanUsername);
                if (errors.username || errors.general) {
                  setErrors((prev) => {
                    const updated = { ...prev };
                    delete updated.username;
                    delete updated.general;
                    return updated;
                  });
                }
              }}
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon="person-outline"
              error={errors.username}
            />

            <View style={styles.inputHint}>
              <Ionicons
                name="information-circle-outline"
                size={14}
                color={COLORS.gray[400]}
              />
              <Text style={styles.inputHintText}>
                Username is case-insensitive (letters, numbers, underscore only)
              </Text>
            </View>

            <View style={styles.passwordContainer}>
              <Input
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={(text) => {
                  const cleanPassword = text.replace(/\s/g, "");
                  setPassword(cleanPassword);
                  if (errors.password || errors.general) {
                    setErrors((prev) => {
                      const updated = { ...prev };
                      delete updated.password;
                      delete updated.general;
                      return updated;
                    });
                  }
                }}
                secureTextEntry={!showPassword}
                leftIcon="lock-closed-outline"
                error={errors.password}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{
                  top: 10,
                  bottom: 10,
                  left: 10,
                  right: 10,
                }}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color={COLORS.gray[500]}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.forgotPassword}
              onPress={() => {
                router.push("/(auth)/forgot-password");
              }}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={loading}
              fullWidth
              size="lg"
              style={styles.loginButton}
            />
          </View>

          <View style={styles.registerSection}>
            <Text style={styles.registerText}>Don&apos;t have an account?</Text>
            <View style={styles.registerOptions}>
              <TouchableOpacity
                style={styles.registerOption}
                onPress={() => router.push("/(auth)/register")}
              >
                <View
                  style={[
                    styles.registerOptionIcon,
                    { backgroundColor: COLORS.primary + "15" },
                  ]}
                >
                  <Ionicons
                    name="cart-outline"
                    size={20}
                    color={COLORS.primary}
                  />
                </View>
                <View style={styles.registerOptionContent}>
                  <Text style={styles.registerOptionTitle}>
                    Register as Buyer
                  </Text>
                  <Text style={styles.registerOptionSubtitle}>
                    Buy fresh produce
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.registerOption}
                onPress={() => router.push("/(auth)/farmer-register")}
              >
                <View
                  style={[
                    styles.registerOptionIcon,
                    { backgroundColor: COLORS.success + "15" },
                  ]}
                >
                  <Ionicons
                    name="leaf-outline"
                    size={20}
                    color={COLORS.success}
                  />
                </View>
                <View style={styles.registerOptionContent}>
                  <Text style={styles.registerOptionTitle}>
                    Register as Farmer
                  </Text>
                  <Text style={styles.registerOptionSubtitle}>
                    Sell your produce
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.registerOption}
                onPress={() => router.push("/(auth)/rider-register")}
              >
                <View
                  style={[
                    styles.registerOptionIcon,
                    { backgroundColor: COLORS.secondary + "15" },
                  ]}
                >
                  <Ionicons
                    name="bicycle-outline"
                    size={20}
                    color={COLORS.secondary}
                  />
                </View>
                <View style={styles.registerOptionContent}>
                  <Text style={styles.registerOptionTitle}>
                    Register as Rider
                  </Text>
                  <Text style={styles.registerOptionSubtitle}>
                    Deliver fresh produce and earn money
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </TouchableOpacity>
            </View>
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
    paddingBottom: 50,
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
    top: -80,
    right: -50,
  },
  patternCircle2: {
    width: 150,
    height: 150,
    bottom: -30,
    left: -40,
  },
  headerContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    alignItems: "center",
  },
  backButton: {
    position: "absolute",
    left: SPACING.lg,
    top: SPACING.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  welcomeIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginTop: SPACING.xl,
    marginBottom: SPACING.md,
  },
  welcomeEmoji: {
    fontSize: 36,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.white,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.md,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    marginTop: SPACING.xs,
  },
  formContainer: {
    flex: 1,
    marginTop: -30,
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
  generalErrorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.error + "10",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  generalErrorText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
  },
  inputHint: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: -SPACING.sm,
    marginBottom: SPACING.md,
    gap: 4,
  },
  inputHintText: {
    flex: 1,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },
  passwordContainer: {
    position: "relative",
    width: "100%",
  },
  eyeButton: {
    position: "absolute",
    right: SPACING.md,
    top: 38,
    padding: SPACING.xs,
    zIndex: 1,
  },
  forgotPassword: {
    alignSelf: "flex-end",
    marginBottom: SPACING.lg,
    marginTop: -SPACING.sm,
  },
  forgotPasswordText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },
  loginButton: {
    marginBottom: SPACING.md,
  },
  registerSection: {
    marginTop: SPACING.xl,
  },
  registerText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    marginBottom: SPACING.md,
  },
  registerOptions: {
    gap: SPACING.sm,
  },
  registerOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  registerOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  registerOptionContent: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  registerOptionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  registerOptionSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
});
