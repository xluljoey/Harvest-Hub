/* eslint-disable @typescript-eslint/no-unused-vars */

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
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

import apiClient from "@/api/clients";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";

type RequestMethod = "username" | "phone";
type FlowStep = "request" | "verify" | "reset";

function normalizeUsername(v: string) {
  return v.toLowerCase().replace(/[^a-z0-9_]/g, "");
}

function normalizePhone(v: string) {
  return v.replace(/\s/g, "");
}

function isValidGhanaPhone(phone: string) {
  return /^(\+233|0)[0-9]{9}$/.test(phone);
}

function maskPhone(phone: string) {
  const p = phone.replace(/\s/g, "");
  if (p.length < 6) return p;
  return p.slice(0, 4) + "****" + p.slice(-3);
}

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState<FlowStep>("request");
  const [method, setMethod] = useState<RequestMethod>("username");

  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");

  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [deliveryPhone, setDeliveryPhone] = useState<string>("");

  const [secondsLeft, setSecondsLeft] = useState(0);

  const canResend = secondsLeft === 0;

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  const clearFieldError = (key: string) => {
    if (!errors[key]) return;
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validateRequest = () => {
    const newErrors: Record<string, string> = {};

    if (method === "username") {
      if (!username.trim()) newErrors.username = "Username is required";
      else if (username.trim().length < 3)
        newErrors.username = "Username must be at least 3 characters";
    } else {
      const p = normalizePhone(phone);
      if (!p) newErrors.phone = "Phone number is required";
      else if (!isValidGhanaPhone(p))
        newErrors.phone = "Enter a valid Ghana phone number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateVerify = () => {
    const newErrors: Record<string, string> = {};
    if (!otp.trim()) newErrors.otp = "OTP is required";
    else if (otp.trim().length !== 6) newErrors.otp = "OTP must be 6 digits";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateReset = () => {
    const newErrors: Record<string, string> = {};

    if (!newPassword) newErrors.newPassword = "New password is required";
    else if (newPassword.length < 6)
      newErrors.newPassword = "Password must be at least 6 characters";

    if (!confirmNewPassword)
      newErrors.confirmNewPassword = "Please confirm your password";
    else if (confirmNewPassword !== newPassword)
      newErrors.confirmNewPassword = "Passwords do not match";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendOtp = async () => {
    if (!validateRequest()) return;

    setLoading(true);
    setErrors({});

    try {
      const payload: Record<string, string> = { method };

      if (method === "username") {
        payload.username = username.trim().toLowerCase();
      } else {
        payload.phone = normalizePhone(phone);
      }

      const res = await apiClient.post(
        "/auth/forgot-password/request",
        payload,
      );

      const data = res.data;
      const maskedPhone = data.data?.phone || "***";
      const cooldown = data.data?.cooldownSeconds || 60;

      setDeliveryPhone(maskedPhone);
      setSecondsLeft(cooldown);
      setStep("verify");

      Toast.show({
        type: "success",
        text1: "Code Sent",
        text2: `A verification code has been sent to ${maskedPhone}`,
      });
    } catch (error: any) {
      const status = error.response?.status;
      const message =
        error.response?.data?.message ||
        "Could not send OTP. Please try again.";
      const cooldown = error.response?.data?.data?.cooldownSeconds;

      if (status === 429 && cooldown) {
        setSecondsLeft(cooldown);
        setErrors({
          general: message,
        });
      } else if (status === 403) {
        setErrors({ general: message });
      } else {
        setErrors({ general: message });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!canResend) return;

    setLoading(true);
    setErrors({});

    try {
      const payload: Record<string, string> = { method };

      if (method === "username") {
        payload.username = username.trim().toLowerCase();
      } else {
        payload.phone = normalizePhone(phone);
      }

      const res = await apiClient.post(
        "/auth/forgot-password/request",
        payload,
      );

      const cooldown = res.data.data?.cooldownSeconds || 60;
      setSecondsLeft(cooldown);

      Toast.show({
        type: "success",
        text1: "Code Resent",
        text2: "A new verification code has been sent.",
      });
    } catch (error: any) {
      const cooldown = error.response?.data?.data?.cooldownSeconds;
      if (cooldown) {
        setSecondsLeft(cooldown);
      }
      setErrors({
        general:
          error.response?.data?.message ||
          "Could not resend code. Please wait and try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!validateVerify()) return;

    setLoading(true);
    setErrors({});

    try {
      const payload: Record<string, string> = {
        method,
        otp: otp.trim(),
      };

      if (method === "username") {
        payload.username = username.trim().toLowerCase();
      } else {
        payload.phone = normalizePhone(phone);
      }

      await apiClient.post("/auth/forgot-password/verify", payload);

      setStep("reset");

      Toast.show({
        type: "success",
        text1: "Verified!",
        text2: "You can now set your new password.",
      });
    } catch (error: any) {
      const message =
        error.response?.data?.message || "Invalid code. Please try again.";
      const remaining = error.response?.data?.data?.remainingAttempts;

      setErrors({
        otp: remaining !== undefined ? `${message}` : message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!validateReset()) return;

    setLoading(true);
    setErrors({});

    try {
      const payload: Record<string, string> = {
        method,
        newPassword,
        confirmPassword: confirmNewPassword,
      };

      if (method === "username") {
        payload.username = username.trim().toLowerCase();
      } else {
        payload.phone = normalizePhone(phone);
      }

      await apiClient.post("/auth/forgot-password/reset", payload);

      Toast.show({
        type: "success",
        text1: "Password Reset!",
        text2: "You can now log in with your new password.",
        visibilityTime: 3000,
      });

      setTimeout(() => {
        router.replace("/(auth)/login");
      }, 1000);
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        "Could not reset password. Please try again.";

      if (error.response?.status === 403) {
        setErrors({
          general: message + " Please request a new code.",
        });
        setStep("request");
        setOtp("");
      } else {
        setErrors({ general: message });
      }
    } finally {
      setLoading(false);
    }
  };

  const headerTitle = useMemo(() => {
    if (step === "request") return "Forgot Password";
    if (step === "verify") return "Verify OTP";
    return "Set New Password";
  }, [step]);

  const headerSubtitle = useMemo(() => {
    if (step === "request") return "We'll send a 6-digit code to your phone";
    if (step === "verify") return `Code sent to ${deliveryPhone || "***"}`;
    return "Create a new password for your account";
  }, [step, deliveryPhone]);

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
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                if (step === "verify") {
                  setStep("request");
                  setOtp("");
                  setErrors({});
                } else if (step === "reset") {
                  setStep("request");
                  setOtp("");
                  setNewPassword("");
                  setConfirmNewPassword("");
                  setErrors({});
                } else {
                  router.back();
                }
              }}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.white} />
            </TouchableOpacity>

            <View style={styles.headerCenter}>
              <View style={styles.headerIconCircle}>
                <Ionicons
                  name={
                    step === "request"
                      ? "key-outline"
                      : step === "verify"
                        ? "shield-checkmark-outline"
                        : "lock-closed-outline"
                  }
                  size={26}
                  color={COLORS.white}
                />
              </View>
              <Text style={styles.headerTitle}>{headerTitle}</Text>
              <Text style={styles.headerSubtitle}>{headerSubtitle}</Text>
            </View>

            <View style={{ width: 40 }} />
          </View>
        </SafeAreaView>
      </LinearGradient>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.body}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <View style={styles.stepPills}>
              <View
                style={[
                  styles.pill,
                  step === "request" && styles.pillActive,
                  (step === "verify" || step === "reset") && styles.pillDone,
                ]}
              >
                <Text style={[styles.pillText, styles.pillTextActive]}>1</Text>
              </View>

              <View
                style={[
                  styles.pillLine,
                  (step === "verify" || step === "reset") &&
                    styles.pillLineDone,
                ]}
              />

              <View
                style={[
                  styles.pill,
                  step === "verify" && styles.pillActive,
                  step === "reset" && styles.pillDone,
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    (step === "verify" || step === "reset") &&
                      styles.pillTextActive,
                  ]}
                >
                  2
                </Text>
              </View>

              <View
                style={[
                  styles.pillLine,
                  step === "reset" && styles.pillLineDone,
                ]}
              />

              <View
                style={[styles.pill, step === "reset" && styles.pillActive]}
              >
                <Text
                  style={[
                    styles.pillText,
                    step === "reset" && styles.pillTextActive,
                  ]}
                >
                  3
                </Text>
              </View>
            </View>

            {errors.general ? (
              <View style={styles.generalError}>
                <Ionicons name="alert-circle" size={18} color={COLORS.error} />
                <Text style={styles.generalErrorText}>{errors.general}</Text>
              </View>
            ) : null}

            {step === "request" && (
              <>
                <View style={styles.toggleWrap}>
                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      method === "username" && styles.toggleBtnActive,
                    ]}
                    onPress={() => {
                      setMethod("username");
                      setErrors({});
                    }}
                  >
                    <Ionicons
                      name="at-outline"
                      size={18}
                      color={
                        method === "username" ? COLORS.white : COLORS.gray[600]
                      }
                    />
                    <Text
                      style={[
                        styles.toggleText,
                        method === "username" && styles.toggleTextActive,
                      ]}
                    >
                      Username
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.toggleBtn,
                      method === "phone" && styles.toggleBtnActive,
                    ]}
                    onPress={() => {
                      setMethod("phone");
                      setErrors({});
                    }}
                  >
                    <Ionicons
                      name="call-outline"
                      size={18}
                      color={
                        method === "phone" ? COLORS.white : COLORS.gray[600]
                      }
                    />
                    <Text
                      style={[
                        styles.toggleText,
                        method === "phone" && styles.toggleTextActive,
                      ]}
                    >
                      Phone
                    </Text>
                  </TouchableOpacity>
                </View>

                {method === "username" ? (
                  <>
                    <Input
                      label="Username"
                      placeholder="Enter your username"
                      value={username}
                      onChangeText={(t) => {
                        setUsername(normalizeUsername(t));
                        clearFieldError("username");
                      }}
                      autoCapitalize="none"
                      autoCorrect={false}
                      leftIcon="at-outline"
                      error={errors.username}
                    />
                    <View style={styles.hintRow}>
                      <Ionicons
                        name="information-circle-outline"
                        size={14}
                        color={COLORS.gray[400]}
                      />
                      <Text style={styles.hintText}>
                        We&apos;ll send the OTP to the phone number on this
                        account.
                      </Text>
                    </View>
                  </>
                ) : (
                  <>
                    <Input
                      label="Phone Number"
                      placeholder="0XX XXX XXXX"
                      value={phone}
                      onChangeText={(t) => {
                        setPhone(t);
                        clearFieldError("phone");
                      }}
                      keyboardType="phone-pad"
                      leftIcon="call-outline"
                      error={errors.phone}
                    />
                    <View style={styles.hintRow}>
                      <Ionicons
                        name="information-circle-outline"
                        size={14}
                        color={COLORS.gray[400]}
                      />
                      <Text style={styles.hintText}>
                        Use the phone number you registered with.
                      </Text>
                    </View>
                  </>
                )}

                <Button
                  title="Send OTP"
                  onPress={handleSendOtp}
                  loading={loading}
                  fullWidth
                  size="lg"
                  icon={
                    <Ionicons
                      name="paper-plane-outline"
                      size={18}
                      color={COLORS.white}
                    />
                  }
                />
              </>
            )}

            {step === "verify" && (
              <>
                <Input
                  label="OTP Code"
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChangeText={(t) => {
                    const clean = t.replace(/[^0-9]/g, "").slice(0, 6);
                    setOtp(clean);
                    clearFieldError("otp");
                  }}
                  keyboardType="number-pad"
                  leftIcon="shield-checkmark-outline"
                  error={errors.otp}
                />

                <View style={styles.resendRow}>
                  <Text style={styles.resendText}>
                    Didn&apos;&t receive code?
                  </Text>
                  <TouchableOpacity
                    disabled={!canResend || loading}
                    onPress={handleResendOtp}
                  >
                    <Text
                      style={[
                        styles.resendLink,
                        (!canResend || loading) && { opacity: 0.5 },
                      ]}
                    >
                      Resend{!canResend ? ` (${secondsLeft}s)` : ""}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Button
                  title="Verify OTP"
                  onPress={handleVerifyOtp}
                  loading={loading}
                  fullWidth
                  size="lg"
                  icon={
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={18}
                      color={COLORS.white}
                    />
                  }
                />

                <TouchableOpacity
                  style={styles.secondaryAction}
                  onPress={() => {
                    setOtp("");
                    setStep("request");
                    setErrors({});
                  }}
                >
                  <Text style={styles.secondaryActionText}>
                    Change username/phone
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {step === "reset" && (
              <>
                <Input
                  label="New Password"
                  placeholder="Create a new password"
                  value={newPassword}
                  onChangeText={(t) => {
                    setNewPassword(t);
                    clearFieldError("newPassword");
                  }}
                  isPassword
                  leftIcon="lock-closed-outline"
                  error={errors.newPassword}
                />

                <Input
                  label="Confirm New Password"
                  placeholder="Confirm your new password"
                  value={confirmNewPassword}
                  onChangeText={(t) => {
                    setConfirmNewPassword(t);
                    clearFieldError("confirmNewPassword");
                  }}
                  isPassword
                  leftIcon="lock-closed-outline"
                  error={errors.confirmNewPassword}
                />

                <Button
                  title="Reset Password"
                  onPress={handleResetPassword}
                  loading={loading}
                  fullWidth
                  size="lg"
                  icon={
                    <Ionicons
                      name="refresh-outline"
                      size={18}
                      color={COLORS.white}
                    />
                  }
                />

                <TouchableOpacity
                  style={styles.secondaryAction}
                  onPress={() => router.replace("/(auth)/login")}
                >
                  <Text style={styles.secondaryActionText}>
                    Back to Sign In
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          <View style={{ height: SPACING.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  headerGradient: { paddingBottom: SPACING.xl },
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
  headerCenter: { flex: 1, alignItems: "center" },
  headerIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.white,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.md,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    marginTop: SPACING.xs,
  },

  body: { flex: 1, marginTop: -SPACING.lg },
  scrollContent: { paddingHorizontal: SPACING.lg },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.lg,
  },

  stepPills: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.lg,
  },
  pill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.gray[200],
    justifyContent: "center",
    alignItems: "center",
  },
  pillActive: { backgroundColor: COLORS.primary },
  pillDone: { backgroundColor: COLORS.success },
  pillText: { fontSize: 12, fontWeight: "700", color: COLORS.gray[600] },
  pillTextActive: { color: COLORS.white },
  pillLine: {
    width: 50,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.gray[200],
    marginHorizontal: SPACING.sm,
  },
  pillLineDone: {
    backgroundColor: COLORS.success,
  },

  generalError: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.error + "10",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
  },
  generalErrorText: { flex: 1, color: COLORS.error, fontSize: FONTS.sizes.sm },

  toggleWrap: {
    flexDirection: "row",
    backgroundColor: COLORS.gray[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: 4,
    marginBottom: SPACING.lg,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: SPACING.xs,
  },
  toggleBtnActive: { backgroundColor: COLORS.primary },
  toggleText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  toggleTextActive: { color: COLORS.white },

  hintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -SPACING.sm,
    marginBottom: SPACING.md,
  },
  hintText: { flex: 1, fontSize: FONTS.sizes.xs, color: COLORS.gray[400] },

  resendRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: SPACING.xs,
    marginBottom: SPACING.lg,
    gap: 6,
  },
  resendText: { fontSize: FONTS.sizes.sm, color: COLORS.gray[500] },
  resendLink: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "700",
  },

  secondaryAction: { alignItems: "center", marginTop: SPACING.md },
  secondaryActionText: {
    color: COLORS.gray[500],
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
  },
});
