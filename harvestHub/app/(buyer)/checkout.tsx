/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { BuyerAddress, getBuyerAddresses } from "@/api/buyer";
import {
  checkout,
  CheckoutPayload,
  CheckoutResponse,
  verifyPayment,
} from "@/api/orders";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { useCartStore } from "@/store/cartStore";
import { CartItem } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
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
import { WebView } from "react-native-webview";

type FulfillmentType = "DELIVERY" | "PICKUP";
type Step = "fulfillment" | "details" | "review" | "payment";
type AddressMode = "saved" | "manual";

const GHANA_REGIONS = [
  { label: "Greater Accra", value: "GREATER_ACCRA" },
  { label: "Ashanti", value: "ASHANTI" },
  { label: "Western", value: "WESTERN" },
  { label: "Eastern", value: "EASTERN" },
  { label: "Central", value: "CENTRAL" },
  { label: "Volta", value: "VOLTA" },
  { label: "Northern", value: "NORTHERN" },
  { label: "Upper East", value: "UPPER_EAST" },
  { label: "Upper West", value: "UPPER_WEST" },
  { label: "Brong Ahafo", value: "BRONG_AHAFO" },
  { label: "Western North", value: "WESTERN_NORTH" },
  { label: "Ahafo", value: "AHAFO" },
  { label: "Bono East", value: "BONO_EAST" },
  { label: "Oti", value: "OTI" },
  { label: "North East", value: "NORTH_EAST" },
  { label: "Savannah", value: "SAVANNAH" },
];

// const DELIVERY_FEES: Record<string, number> = {
//   GREATER_ACCRA: 10,
//   ASHANTI: 15,
//   WESTERN: 20,
//   EASTERN: 15,
//   CENTRAL: 15,
//   VOLTA: 20,
//   NORTHERN: 25,
//   UPPER_EAST: 30,
//   UPPER_WEST: 30,
//   BRONG_AHAFO: 20,
//   WESTERN_NORTH: 25,
//   AHAFO: 20,
//   BONO_EAST: 20,
//   OTI: 25,
//   NORTH_EAST: 30,
//   SAVANNAH: 30,
// };

const MOMO_PROVIDERS = [
  {
    label: "MTN Mobile Money",
    value: "MTN",
    color: "#FFCC00",
    icon: "phone-portrait-outline" as const,
  },
  {
    label: "Vodafone Cash",
    value: "VODAFONE",
    color: "#E60000",
    icon: "phone-portrait-outline" as const,
  },
  {
    label: "AirtelTigo Money",
    value: "AIRTELTIGO",
    color: "#E4002B",
    icon: "phone-portrait-outline" as const,
  },
];

type MomoProvider = "MTN" | "VODAFONE" | "AIRTELTIGO" | null;

export default function CheckoutScreen() {
  const items = useCartStore((state) => state.items);
  const getTotalPrice = useCartStore((state) => state.getTotalPrice);
  const getTotalItems = useCartStore((state) => state.getTotalItems);
  const clearCart = useCartStore((state) => state.clearCart);

  const subtotal = getTotalPrice();
  const totalItems = getTotalItems();

  const [currentStep, setCurrentStep] = useState<Step>("fulfillment");
  const [fulfillmentType, setFulfillmentType] =
    useState<FulfillmentType | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRegionPicker, setShowRegionPicker] = useState(false);

  const [momoProvider, setMomoProvider] = useState<MomoProvider>(null);
  const [momoNumber, setMomoNumber] = useState("");
  const [showMomoProviderPicker, setShowMomoProviderPicker] = useState(false);
  const [paymentReference, setPaymentReference] = useState("");
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [showPaymentPending, setShowPaymentPending] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<
    "PENDING" | "SUCCESS" | "FAILED" | null
  >(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("");
  const [deliveryRegion, setDeliveryRegion] = useState("");
  const [deliveryPhone, setDeliveryPhone] = useState("");
  const [pickupNote, setPickupNote] = useState("");

  const [savedAddresses, setSavedAddresses] = useState<BuyerAddress[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [addressMode, setAddressMode] = useState<AddressMode>("saved");
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );
  const [addressesFetched, setAddressesFetched] = useState(false);

  const fetchCart = useCartStore((state) => state.fetchCart);
  const isSyncing = useCartStore((state) => state.isSyncing);

  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  useEffect(() => {
    fetchCart();
  }, []);

  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (contactPhone && !momoNumber) {
      setMomoNumber(contactPhone);
    }
  }, [contactPhone]);

  const startPaymentPolling = (reference: string, orderIdValue: string) => {
    let attempts = 0;
    const maxAttempts = 60;

    pollingIntervalRef.current = setInterval(async () => {
      attempts++;

      try {
        const result = await verifyPayment(reference, orderIdValue);

        if (result.success && result.data.payment.status === "PAID") {
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
          }
          setPaymentStatus("SUCCESS");
          setShowPaymentPending(false);
          clearCart();

          Toast.show({
            type: "success",
            text1: "Payment Successful!",
            text2: `Order ${orderIdValue} confirmed`,
            visibilityTime: 3000,
          });

          router.replace(`/(buyer)/order-success?orderId=${orderIdValue}`);
        } else if (result.data.payment.status === "FAILED") {
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
          }
          setPaymentStatus("FAILED");
          setShowPaymentPending(false);

          Toast.show({
            type: "error",
            text1: "Payment Failed",
            text2: "Your payment could not be processed",
            visibilityTime: 3000,
          });
        }
      } catch (error) {
        console.error("Payment verification error:", error);
      }

      if (attempts >= maxAttempts) {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
        }
        setShowPaymentPending(false);

        Alert.alert(
          "Payment Timeout",
          "We couldn't confirm your payment. Please check your order history or contact support.",
          [
            {
              text: "View Orders",
              onPress: () => router.replace("/(buyer)/(tabs)/orders"),
            },
            { text: "OK", style: "cancel" },
          ],
        );
      }
    }, 5000);
  };

  const handleManualVerify = async () => {
    if (!paymentReference || !orderId) return;

    setIsVerifyingPayment(true);

    try {
      const result = await verifyPayment(paymentReference, orderId);

      if (result.success && result.data.payment.status === "PAID") {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
        }
        setPaymentStatus("SUCCESS");
        setShowPaymentPending(false);
        clearCart();

        Toast.show({
          type: "success",
          text1: "Payment Successful!",
          text2: `Order ${orderId} confirmed`,
          visibilityTime: 3000,
        });

        router.replace(`/(buyer)/order-success?orderId=${orderId}`);
      } else if (result.data.payment.status === "FAILED") {
        setPaymentStatus("FAILED");
        Toast.show({
          type: "error",
          text1: "Payment Failed",
          text2: "Your payment could not be processed",
          visibilityTime: 3000,
        });
      } else {
        Toast.show({
          type: "info",
          text1: "Payment Pending",
          text2: "Please approve the payment on your phone",
          visibilityTime: 3000,
        });
      }
    } catch (error) {
      console.error("Manual verify error:", error);
      Toast.show({
        type: "error",
        text1: "Verification Failed",
        text2: "Please try again",
        visibilityTime: 3000,
      });
    } finally {
      setIsVerifyingPayment(false);
    }
  };

  const handleCancelPayment = () => {
    Alert.alert(
      "Cancel Payment",
      "Are you sure you want to cancel this payment?",
      [
        { text: "Continue Waiting", style: "cancel" },
        {
          text: "Cancel",
          style: "destructive",
          onPress: () => {
            if (pollingIntervalRef.current) {
              clearInterval(pollingIntervalRef.current);
            }
            setShowPaymentPending(false);
            setPaymentStatus(null);
            setPaymentReference("");
            setOrderId(null);
          },
        },
      ],
    );
  };

  useEffect(() => {
    if (fulfillmentType === "DELIVERY" && !addressesFetched) {
      fetchAddresses();
    }
  }, [fulfillmentType]);

  const fetchAddresses = async () => {
    setIsLoadingAddresses(true);
    try {
      const addresses = await getBuyerAddresses();
      setSavedAddresses(addresses);
      setAddressesFetched(true);

      if (addresses.length > 0) {
        setAddressMode("saved");

        const defaultAddr = addresses.find((a) => a.isDefault);
        if (defaultAddr) {
          selectAddress(defaultAddr);
        }
      } else {
        setAddressMode("manual");
      }
    } catch (error) {
      console.error("Failed to fetch addresses:", error);
      setAddressMode("manual");
      setAddressesFetched(true);
    } finally {
      setIsLoadingAddresses(false);
    }
  };

  const selectAddress = (address: BuyerAddress) => {
    setSelectedAddressId(address.id);
    setDeliveryAddress(address.fullAddress);
    setDeliveryCity(address.city);
    setDeliveryRegion(address.region);
    if (address.phone) {
      setDeliveryPhone(address.phone);
    }
  };

  const clearAddressFields = () => {
    setSelectedAddressId(null);
    setDeliveryAddress("");
    setDeliveryCity("");
    setDeliveryRegion("");
    setDeliveryPhone("");
  };

  const progressAnim = useRef(new Animated.Value(0)).current;

  // const deliveryFee = useMemo(() => {
  //   if (fulfillmentType !== "DELIVERY" || !deliveryRegion) return 0;
  //   if (subtotal >= 200) return 0;
  //   return DELIVERY_FEES[deliveryRegion] || 20;
  // }, [fulfillmentType, deliveryRegion, subtotal]);

  const grandTotal = subtotal;

  const steps: Step[] = ["fulfillment", "details", "review"];
  const currentStepIndex = steps.indexOf(currentStep);

  const animateProgress = (stepIndex: number) => {
    Animated.spring(progressAnim, {
      toValue: stepIndex / (steps.length - 1),
      useNativeDriver: false,
      tension: 50,
      friction: 8,
    }).start();
  };

  const goToStep = (step: Step) => {
    setCurrentStep(step);
    animateProgress(steps.indexOf(step));
  };

  const canProceedFromFulfillment = fulfillmentType !== null;

  const canProceedFromDetails = () => {
    if (!contactName.trim() || !contactPhone.trim()) return false;
    if (fulfillmentType === "DELIVERY") {
      return (
        !!deliveryAddress.trim() && !!deliveryCity.trim() && !!deliveryRegion
      );
    }
    return true;
  };

  const canProceedFromReview = () => {
    if (!momoProvider) return false;
    if (!momoNumber.trim() || momoNumber.trim().length < 10) return false;
    return true;
  };

  const handleCheckout = async () => {
    if (isSubmitting) return;

    if (items.length === 0) {
      Toast.show({
        type: "error",
        text1: "Cart Empty",
        text2: "Please add items to your cart first",
      });
      return;
    }

    if (!momoProvider) {
      Toast.show({
        type: "error",
        text1: "Select Payment Method",
        text2: "Please select your mobile money provider",
      });
      return;
    }

    if (!momoNumber.trim() || momoNumber.trim().length < 10) {
      Toast.show({
        type: "error",
        text1: "Invalid Phone Number",
        text2: "Please enter a valid MoMo phone number",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: CheckoutPayload = {
        fulfillmentType: fulfillmentType!,
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        momoProvider: momoProvider,
        momoNumber: momoNumber.trim(),
      };

      if (notes.trim()) {
        payload.notes = notes.trim();
      }

      if (fulfillmentType === "DELIVERY") {
        payload.deliveryAddress = deliveryAddress.trim();
        payload.deliveryCity = deliveryCity.trim();
        payload.deliveryRegion = deliveryRegion;

        const trimmedDeliveryPhone = deliveryPhone.trim();
        if (trimmedDeliveryPhone.length >= 10) {
          payload.deliveryPhone = trimmedDeliveryPhone;
        }
      }

      if (fulfillmentType === "PICKUP" && pickupNote.trim()) {
        payload.pickupNote = pickupNote.trim();
      }

      const response = await checkout(payload);

      if (response.success && response.data?.order && response.data?.payment) {
        const { order, payment } = response.data;

        setPaymentReference(payment.reference);
        setOrderId(order.id);
        setPaymentStatus("PENDING");
        setShowPaymentPending(true);

        startPaymentPolling(payment.reference, order.id);

        Toast.show({
          type: "info",
          text1: "Payment Request Sent",
          text2: "Please approve the payment on your phone",
          visibilityTime: 5000,
        });
      } else {
        console.error("Invalid response structure:", response);
        Toast.show({
          type: "error",
          text1: "Checkout Failed",
          text2: response.message || "Invalid response from server",
          visibilityTime: 4000,
        });
      }
    } catch (err: unknown) {
      console.error("❌ Checkout error:", err);

      let errorMessage = "Checkout failed. Please try again.";

      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as {
          response?: {
            status: number;
            data?: {
              message?: string;
              data?: { errors?: Record<string, string[]> };
            };
          };
        };

        const serverMsg = axiosErr.response?.data?.message;
        const errors = axiosErr.response?.data?.data?.errors;

        console.error("Server error:", {
          status: axiosErr.response?.status,
          message: serverMsg,
          errors,
        });

        if (serverMsg) {
          errorMessage = serverMsg;
        }
        if (errors && Object.keys(errors).length > 0) {
          const details = Object.entries(errors)
            .map(
              ([field, msgs]) => `• ${field}: ${(msgs as string[]).join(", ")}`,
            )
            .join("\n");

          Alert.alert("Checkout Error", `${errorMessage}\n\n${details}`);
          return;
        }
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }

      Toast.show({
        type: "error",
        text1: "Checkout Failed",
        text2: errorMessage,
        visibilityTime: 5000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderPaymentPendingScreen = () => (
    <SafeAreaView style={styles.container}>
      <View style={styles.paymentPendingContainer}>
        <View style={styles.paymentPendingContent}>
          <View style={styles.paymentPendingIconContainer}>
            <View style={styles.paymentPendingIconBg}>
              <Ionicons
                name="phone-portrait"
                size={60}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.paymentPendingPulse} />
          </View>

          <Text style={styles.paymentPendingTitle}>
            Waiting for Payment Approval
          </Text>

          <Text style={styles.paymentPendingSubtitle}>
            Payment of{" "}
            <Text style={styles.paymentPendingAmount}>
              GH₵ {grandTotal.toFixed(2)}
            </Text>{" "}
            to MTN MoMo
          </Text>

          <View style={styles.paymentPendingPhoneContainer}>
            <View style={styles.paymentPendingProviderBadge}>
              <Text style={styles.paymentPendingProviderText}>
                {MOMO_PROVIDERS.find((p) => p.value === momoProvider)?.label}
              </Text>
            </View>
            <Text style={styles.paymentPendingPhone}>{momoNumber}</Text>
          </View>

          <View style={styles.sandboxNotice}>
            <Ionicons name="information-circle" size={20} color="#F59E0B" />
            <Text style={styles.sandboxNoticeText}>
              Sandbox Mode: Payment will auto-approve in 5-10 seconds
            </Text>
          </View>

          <View style={styles.paymentPendingSteps}>
            <View style={styles.paymentPendingStep}>
              <View style={styles.paymentPendingStepNumber}>
                <Text style={styles.paymentPendingStepNumberText}>1</Text>
              </View>
              <Text style={styles.paymentPendingStepText}>
                Payment request sent to MoMo
              </Text>
            </View>
            <View style={styles.paymentPendingStep}>
              <View style={styles.paymentPendingStepNumber}>
                <Text style={styles.paymentPendingStepNumberText}>2</Text>
              </View>
              <Text style={styles.paymentPendingStepText}>
                Sandbox will auto-approve shortly
              </Text>
            </View>
            <View style={styles.paymentPendingStep}>
              <View style={styles.paymentPendingStepNumber}>
                <Text style={styles.paymentPendingStepNumberText}>3</Text>
              </View>
              <Text style={styles.paymentPendingStepText}>
                Order will be confirmed automatically
              </Text>
            </View>
          </View>

          <View style={styles.paymentPendingLoading}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.paymentPendingLoadingText}>
              Checking payment status...
            </Text>
          </View>

          <View style={styles.paymentPendingActions}>
            <TouchableOpacity
              style={styles.paymentPendingVerifyBtn}
              onPress={handleManualVerify}
              disabled={isVerifyingPayment}
            >
              {isVerifyingPayment ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="refresh" size={18} color={COLORS.white} />
                  <Text style={styles.paymentPendingVerifyBtnText}>
                    Check Status Now
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.paymentPendingCancelBtn}
              onPress={handleCancelPayment}
            >
              <Text style={styles.paymentPendingCancelBtnText}>
                Cancel Payment
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.paymentPendingInfo}>
            <Text style={styles.paymentPendingInfoLabel}>Order ID:</Text>
            <Text style={styles.paymentPendingInfoValue}>{orderId}</Text>
          </View>

          <Text style={styles.paymentPendingRef}>Ref: {paymentReference}</Text>
        </View>
      </View>
    </SafeAreaView>
  );

  if (showPaymentPending) {
    return renderPaymentPendingScreen();
  }

  const renderFulfillmentStep = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>
        How would you like to get your order?
      </Text>
      <Text style={styles.stepSubtitle}>
        Choose delivery or pickup your order
      </Text>

      <TouchableOpacity
        style={[
          styles.fulfillmentCard,
          fulfillmentType === "DELIVERY" && styles.fulfillmentCardActive,
        ]}
        onPress={() => setFulfillmentType("DELIVERY")}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.fulfillmentIconWrapper,
            fulfillmentType === "DELIVERY" &&
              styles.fulfillmentIconWrapperActive,
          ]}
        >
          <Ionicons
            name="bicycle"
            size={28}
            color={
              fulfillmentType === "DELIVERY" ? COLORS.white : COLORS.primary
            }
          />
        </View>
        <View style={styles.fulfillmentInfo}>
          <Text style={styles.fulfillmentTitle}>Delivery</Text>
          <Text style={styles.fulfillmentDesc}>
            Get your order delivered to your doorstep
          </Text>
        </View>
        <View
          style={[
            styles.radioOuter,
            fulfillmentType === "DELIVERY" && styles.radioOuterActive,
          ]}
        >
          {fulfillmentType === "DELIVERY" && <View style={styles.radioInner} />}
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.fulfillmentCard,
          fulfillmentType === "PICKUP" && styles.fulfillmentCardActive,
        ]}
        onPress={() => setFulfillmentType("PICKUP")}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.fulfillmentIconWrapper,
            fulfillmentType === "PICKUP" && styles.fulfillmentIconWrapperActive,
          ]}
        >
          <Ionicons
            name="storefront"
            size={28}
            color={fulfillmentType === "PICKUP" ? COLORS.white : COLORS.primary}
          />
        </View>
        <View style={styles.fulfillmentInfo}>
          <Text style={styles.fulfillmentTitle}>Pickup</Text>
          <Text style={styles.fulfillmentDesc}>
            Pick up your order from the farmer
          </Text>
        </View>
        <View
          style={[
            styles.radioOuter,
            fulfillmentType === "PICKUP" && styles.radioOuterActive,
          ]}
        >
          {fulfillmentType === "PICKUP" && <View style={styles.radioInner} />}
        </View>
      </TouchableOpacity>
    </View>
  );

  const renderSavedAddresses = () => (
    <View style={styles.formSection}>
      <View style={styles.addressModeHeader}>
        <Text style={styles.formSectionTitle}>Delivery Address</Text>
        {savedAddresses.length > 0 && (
          <View style={styles.addressModeTabs}>
            <TouchableOpacity
              style={[
                styles.addressModeTab,
                addressMode === "saved" && styles.addressModeTabActive,
              ]}
              onPress={() => {
                setAddressMode("saved");
                if (selectedAddressId) {
                  const addr = savedAddresses.find(
                    (a) => a.id === selectedAddressId,
                  );
                  if (addr) selectAddress(addr);
                } else {
                  const defaultAddr = savedAddresses.find((a) => a.isDefault);
                  if (defaultAddr) selectAddress(defaultAddr);
                }
              }}
            >
              <Ionicons
                name="bookmark-outline"
                size={14}
                color={
                  addressMode === "saved" ? COLORS.white : COLORS.gray[600]
                }
              />
              <Text
                style={[
                  styles.addressModeTabText,
                  addressMode === "saved" && styles.addressModeTabTextActive,
                ]}
              >
                Saved
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.addressModeTab,
                addressMode === "manual" && styles.addressModeTabActive,
              ]}
              onPress={() => {
                setAddressMode("manual");
                clearAddressFields();
              }}
            >
              <Ionicons
                name="create-outline"
                size={14}
                color={
                  addressMode === "manual" ? COLORS.white : COLORS.gray[600]
                }
              />
              <Text
                style={[
                  styles.addressModeTabText,
                  addressMode === "manual" && styles.addressModeTabTextActive,
                ]}
              >
                New
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {isLoadingAddresses ? (
        <View style={styles.addressLoadingContainer}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.addressLoadingText}>
            Loading saved addresses...
          </Text>
        </View>
      ) : addressMode === "saved" && savedAddresses.length > 0 ? (
        <View style={styles.savedAddressList}>
          {savedAddresses.map((address) => (
            <TouchableOpacity
              key={address.id}
              style={[
                styles.savedAddressCard,
                selectedAddressId === address.id &&
                  styles.savedAddressCardActive,
              ]}
              onPress={() => selectAddress(address)}
              activeOpacity={0.7}
            >
              <View style={styles.savedAddressRadio}>
                <View
                  style={[
                    styles.radioOuter,
                    selectedAddressId === address.id && styles.radioOuterActive,
                  ]}
                >
                  {selectedAddressId === address.id && (
                    <View style={styles.radioInner} />
                  )}
                </View>
              </View>
              <View style={styles.savedAddressContent}>
                <View style={styles.savedAddressLabelRow}>
                  <Text style={styles.savedAddressLabel}>{address.label}</Text>
                  {address.isDefault && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultBadgeText}>Default</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.savedAddressText} numberOfLines={2}>
                  {address.fullAddress}
                </Text>
                <Text style={styles.savedAddressCityRegion}>
                  {address.city},{" "}
                  {GHANA_REGIONS.find((r) => r.value === address.region)?.label}
                </Text>
                {address.phone && (
                  <View style={styles.savedAddressPhoneRow}>
                    <Ionicons
                      name="call-outline"
                      size={12}
                      color={COLORS.gray[400]}
                    />
                    <Text style={styles.savedAddressPhone}>
                      {address.phone}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        renderManualAddressFields()
      )}
    </View>
  );

  const renderManualAddressFields = () => (
    <>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Address *</Text>
        <View style={styles.inputWrapper}>
          <Ionicons
            name="location-outline"
            size={18}
            color={COLORS.gray[400]}
          />
          <TextInput
            style={styles.input}
            placeholder="Enter delivery address"
            placeholderTextColor={COLORS.gray[400]}
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.inputLabel}>City *</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="City"
              placeholderTextColor={COLORS.gray[400]}
              value={deliveryCity}
              onChangeText={setDeliveryCity}
            />
          </View>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Region *</Text>
        <TouchableOpacity
          style={styles.inputWrapper}
          onPress={() => setShowRegionPicker(!showRegionPicker)}
        >
          <Ionicons name="map-outline" size={18} color={COLORS.gray[400]} />
          <Text
            style={[
              styles.input,
              !deliveryRegion && { color: COLORS.gray[400] },
            ]}
          >
            {deliveryRegion
              ? GHANA_REGIONS.find((r) => r.value === deliveryRegion)?.label
              : "Select region"}
          </Text>
          <Ionicons name="chevron-down" size={18} color={COLORS.gray[400]} />
        </TouchableOpacity>
      </View>

      {showRegionPicker && (
        <View style={styles.regionPicker}>
          <ScrollView style={styles.regionList} nestedScrollEnabled>
            {GHANA_REGIONS.map((region) => (
              <TouchableOpacity
                key={region.value}
                style={[
                  styles.regionItem,
                  deliveryRegion === region.value && styles.regionItemActive,
                ]}
                onPress={() => {
                  setDeliveryRegion(region.value);
                  setShowRegionPicker(false);
                }}
              >
                <Text
                  style={[
                    styles.regionItemText,
                    deliveryRegion === region.value &&
                      styles.regionItemTextActive,
                  ]}
                >
                  {region.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Delivery Phone (optional)</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="call-outline" size={18} color={COLORS.gray[400]} />
          <TextInput
            style={styles.input}
            placeholder="Same as contact phone"
            placeholderTextColor={COLORS.gray[400]}
            value={deliveryPhone}
            onChangeText={setDeliveryPhone}
            keyboardType="phone-pad"
          />
        </View>
      </View>
    </>
  );

  const renderDetailsStep = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Your Details</Text>
      <Text style={styles.stepSubtitle}>
        {fulfillmentType === "DELIVERY"
          ? "Enter your delivery information"
          : "Enter your contact information"}
      </Text>
      <View style={styles.formSection}>
        <Text style={styles.formSectionTitle}>Contact Information</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Full Name *</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="person-outline"
              size={18}
              color={COLORS.gray[400]}
            />
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor={COLORS.gray[400]}
              value={contactName}
              onChangeText={setContactName}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Phone Number *</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="call-outline" size={18} color={COLORS.gray[400]} />
            <TextInput
              style={styles.input}
              placeholder="0XX XXX XXXX"
              placeholderTextColor={COLORS.gray[400]}
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
            />
          </View>
        </View>
      </View>

      {fulfillmentType === "DELIVERY" && renderSavedAddresses()}

      {fulfillmentType === "PICKUP" && (
        <View style={styles.formSection}>
          <Text style={styles.formSectionTitle}>Pickup Details</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Note (optional)</Text>
            <View style={[styles.inputWrapper, { minHeight: 80 }]}>
              <TextInput
                style={[styles.input, { textAlignVertical: "top" }]}
                placeholder="Any special instructions for pickup..."
                placeholderTextColor={COLORS.gray[400]}
                value={pickupNote}
                onChangeText={setPickupNote}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>
        </View>
      )}

      <View style={styles.formSection}>
        <Text style={styles.formSectionTitle}>Additional Notes (optional)</Text>
        <View style={[styles.inputWrapper, { minHeight: 80 }]}>
          <TextInput
            style={[styles.input, { textAlignVertical: "top" }]}
            placeholder="Any special requests..."
            placeholderTextColor={COLORS.gray[400]}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </View>
      </View>
    </View>
  );

  const renderReviewStep = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Review Your Order</Text>
      <Text style={styles.stepSubtitle}>
        Confirm everything looks good before payment
      </Text>

      <View style={styles.reviewCard}>
        <View style={styles.reviewCardHeader}>
          <Ionicons
            name={fulfillmentType === "DELIVERY" ? "bicycle" : "storefront"}
            size={20}
            color={COLORS.primary}
          />
          <Text style={styles.reviewCardTitle}>
            {fulfillmentType === "DELIVERY" ? "Delivery" : "Pickup"}
          </Text>
          <TouchableOpacity onPress={() => goToStep("fulfillment")}>
            <Text style={styles.editBtn}>Edit</Text>
          </TouchableOpacity>
        </View>
        {fulfillmentType === "DELIVERY" && (
          <View style={styles.reviewDetails}>
            <Text style={styles.reviewDetailText}>{deliveryAddress}</Text>
            <Text style={styles.reviewDetailText}>
              {deliveryCity},{" "}
              {GHANA_REGIONS.find((r) => r.value === deliveryRegion)?.label}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.reviewCard}>
        <View style={styles.reviewCardHeader}>
          <Ionicons name="person-outline" size={20} color={COLORS.primary} />
          <Text style={styles.reviewCardTitle}>Contact</Text>
          <TouchableOpacity onPress={() => goToStep("details")}>
            <Text style={styles.editBtn}>Edit</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.reviewDetails}>
          <Text style={styles.reviewDetailText}>{contactName}</Text>
          <Text style={styles.reviewDetailText}>{contactPhone}</Text>
        </View>
      </View>

      <View style={styles.reviewCard}>
        <View style={styles.reviewCardHeader}>
          <Ionicons name="wallet-outline" size={20} color={COLORS.primary} />
          <Text style={styles.reviewCardTitle}>Payment Method</Text>
        </View>

        <View style={styles.momoSection}>
          <Text style={styles.momoSectionLabel}>
            Select Mobile Money Provider *
          </Text>

          <View style={styles.momoProviderList}>
            {MOMO_PROVIDERS.map((provider) => (
              <TouchableOpacity
                key={provider.value}
                style={[
                  styles.momoProviderCard,
                  momoProvider === provider.value &&
                    styles.momoProviderCardActive,
                ]}
                onPress={() => setMomoProvider(provider.value as MomoProvider)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.momoProviderIcon,
                    { backgroundColor: provider.color + "20" },
                  ]}
                >
                  <Ionicons
                    name={provider.icon}
                    size={20}
                    color={provider.color}
                  />
                </View>
                <Text style={styles.momoProviderLabel}>{provider.label}</Text>
                <View
                  style={[
                    styles.radioOuter,
                    momoProvider === provider.value && styles.radioOuterActive,
                  ]}
                >
                  {momoProvider === provider.value && (
                    <View style={styles.radioInner} />
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>MoMo Phone Number *</Text>
            <View style={styles.inputWrapper}>
              <Ionicons
                name="call-outline"
                size={18}
                color={COLORS.gray[400]}
              />
              <TextInput
                style={styles.input}
                placeholder="0XX XXX XXXX"
                placeholderTextColor={COLORS.gray[400]}
                value={momoNumber}
                onChangeText={setMomoNumber}
                keyboardType="phone-pad"
              />
            </View>
            <Text style={styles.momoHint}>
              You&apos;ll receive a payment prompt on this number
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.reviewCard}>
        <View style={styles.reviewCardHeader}>
          <Ionicons name="cart-outline" size={20} color={COLORS.primary} />
          <Text style={styles.reviewCardTitle}>Items ({totalItems})</Text>
        </View>
        {items.map((item: CartItem) => (
          <View key={item.product.id} style={styles.reviewItem}>
            <Image
              source={{
                uri:
                  item.product.images[0] ?? "https://via.placeholder.com/100",
              }}
              style={styles.reviewItemImage}
            />
            <View style={styles.reviewItemInfo}>
              <Text style={styles.reviewItemName} numberOfLines={1}>
                {item.product.name}
              </Text>
              <Text style={styles.reviewItemQty}>
                {item.quantity} × GH₵ {item.product.price.toFixed(2)}
              </Text>
            </View>
            <Text style={styles.reviewItemTotal}>
              GH₵ {(item.product.price * item.quantity).toFixed(2)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.priceSummary}>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Subtotal</Text>
          <Text style={styles.priceValue}>GH₵ {subtotal.toFixed(2)}</Text>
        </View>

        <View style={styles.priceDivider} />
        <View style={styles.priceRow}>
          <Text style={styles.priceTotalLabel}>Total</Text>
          <Text style={styles.priceTotalValue}>
            GH₵ {grandTotal.toFixed(2)}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            if (currentStepIndex > 0) {
              goToStep(steps[currentStepIndex - 1]);
            } else {
              router.back();
            }
          }}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          />
        </View>
        <View style={styles.progressLabels}>
          {steps.map((step, index) => (
            <Text
              key={step}
              style={[
                styles.progressLabel,
                index <= currentStepIndex && styles.progressLabelActive,
              ]}
            >
              {step === "fulfillment"
                ? "Method"
                : step === "details"
                  ? "Details"
                  : "Review"}
            </Text>
          ))}
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {currentStep === "fulfillment" && renderFulfillmentStep()}
          {currentStep === "details" && renderDetailsStep()}
          {currentStep === "review" && renderReviewStep()}

          <View style={{ height: 120 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.bottomBar}>
        <View style={styles.bottomBarInner}>
          {currentStep === "review" && (
            <View style={styles.bottomTotal}>
              <Text style={styles.bottomTotalLabel}>Total</Text>
              <Text style={styles.bottomTotalValue}>
                GH₵ {grandTotal.toFixed(2)}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.nextBtn,
              currentStep === "review" && styles.payBtn,
              ((currentStep === "fulfillment" && !canProceedFromFulfillment) ||
                (currentStep === "details" && !canProceedFromDetails()) ||
                (currentStep === "review" && !canProceedFromReview()) ||
                isSubmitting) &&
                styles.nextBtnDisabled,
            ]}
            onPress={() => {
              if (currentStep === "fulfillment") {
                goToStep("details");
              } else if (currentStep === "details") {
                goToStep("review");
              } else {
                handleCheckout();
              }
            }}
            disabled={
              (currentStep === "fulfillment" && !canProceedFromFulfillment) ||
              (currentStep === "details" && !canProceedFromDetails()) ||
              (currentStep === "review" && !canProceedFromReview()) ||
              isSubmitting
            }
            activeOpacity={0.8}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                {currentStep === "review" && (
                  <Ionicons name="lock-closed" size={18} color={COLORS.white} />
                )}
                <Text style={styles.nextBtnText}>
                  {currentStep === "review"
                    ? `Pay GH₵ ${grandTotal.toFixed(2)}`
                    : "Continue"}
                </Text>
                {currentStep !== "review" && (
                  <Ionicons
                    name="arrow-forward"
                    size={18}
                    color={COLORS.white}
                  />
                )}
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.gray[50],
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.gray[50],
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },

  progressContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
  },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.gray[200],
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: SPACING.xs,
  },
  progressLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    fontWeight: "500",
  },
  progressLabelActive: {
    color: COLORS.primary,
    fontWeight: "600",
  },

  content: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
  },

  stepContent: {},
  stepTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: 4,
  },
  stepSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginBottom: SPACING.lg,
  },

  fulfillmentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.gray[200],
    ...SHADOWS.sm,
  },
  fulfillmentCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "05",
  },
  fulfillmentIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  fulfillmentIconWrapperActive: {
    backgroundColor: COLORS.primary,
  },
  fulfillmentInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  fulfillmentTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  fulfillmentDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  fulfillmentFee: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.primary,
    marginTop: 4,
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

  formSection: {
    marginBottom: SPACING.lg,
  },
  formSectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[700],
    marginBottom: SPACING.md,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "500",
    color: COLORS.gray[600],
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    paddingVertical: 0,
  },
  inputRow: {
    flexDirection: "row",
    gap: SPACING.md,
  },

  regionPicker: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    marginTop: -SPACING.sm,
    marginBottom: SPACING.md,
    overflow: "hidden",
  },
  regionList: {
    maxHeight: 250,
  },
  regionItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  regionItemActive: {
    backgroundColor: COLORS.primary + "10",
  },
  regionItemText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
  },
  regionItemTextActive: {
    color: COLORS.primary,
    fontWeight: "600",
  },
  regionFee: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },

  addressModeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  addressModeTabs: {
    flexDirection: "row",
    backgroundColor: COLORS.gray[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: 3,
  },
  addressModeTab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.md,
    gap: 4,
  },
  addressModeTabActive: {
    backgroundColor: COLORS.primary,
  },
  addressModeTabText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.gray[600],
  },
  addressModeTabTextActive: {
    color: COLORS.white,
  },
  addressLoadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.xl,
    gap: SPACING.sm,
  },
  addressLoadingText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  savedAddressList: {
    gap: SPACING.sm,
  },
  savedAddressCard: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.gray[200],
    ...SHADOWS.sm,
  },
  savedAddressCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "05",
  },
  savedAddressRadio: {
    paddingTop: 2,
    marginRight: SPACING.sm,
  },
  savedAddressContent: {
    flex: 1,
  },
  savedAddressLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: 4,
  },
  savedAddressLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  defaultBadge: {
    backgroundColor: COLORS.primary + "15",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  defaultBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.primary,
  },
  savedAddressText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },
  savedAddressCityRegion: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  savedAddressPhoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  savedAddressPhone: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },

  reviewCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  reviewCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  reviewCardTitle: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  editBtn: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.primary,
  },
  reviewDetails: {
    paddingLeft: 28,
  },
  reviewDetailText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 20,
  },
  reviewItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  reviewItemImage: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.gray[100],
  },
  reviewItemInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  reviewItemName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  reviewItemQty: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  reviewItemTotal: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "700",
    color: COLORS.primary,
  },
  priceSummary: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: SPACING.sm,
  },
  priceLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
  },
  priceValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
  },
  priceDivider: {
    height: 1,
    backgroundColor: COLORS.gray[200],
    marginVertical: SPACING.sm,
  },
  priceTotalLabel: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  priceTotalValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.primary,
  },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },
  bottomBarInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
  },
  bottomTotal: {
    flex: 1,
  },
  bottomTotalLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },
  bottomTotalValue: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  nextBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
    ...SHADOWS.md,
  },
  payBtn: {
    flex: 0,
    paddingHorizontal: SPACING.xl,
  },
  nextBtnDisabled: {
    backgroundColor: COLORS.gray[300],
  },
  nextBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },

  webViewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  webViewTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  webViewLoading: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.white,
  },
  webViewLoadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
  },

  momoSection: {
    marginTop: SPACING.sm,
  },
  momoSectionLabel: {
    fontSize: 14,
    fontFamily: FONTS.medium,
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
  },
  momoProviderList: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  momoProviderCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  momoProviderCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + "08",
  },
  momoProviderIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.sm,
  },
  momoProviderLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: FONTS.medium,
    color: COLORS.gray[800],
  },
  momoHint: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.gray[500],
    marginTop: SPACING.xs,
  },

  paymentPendingContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.xl,
  },
  paymentPendingContent: {
    width: "100%",
    alignItems: "center",
  },
  paymentPendingIconContainer: {
    position: "relative",
    marginBottom: SPACING.xl,
  },
  paymentPendingIconBg: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  paymentPendingPulse: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: COLORS.primary + "30",
    top: -10,
    left: -10,
  },
  paymentPendingTitle: {
    fontSize: 22,
    fontFamily: FONTS.bold,
    color: COLORS.gray[800],
    textAlign: "center",
    marginBottom: SPACING.sm,
  },
  paymentPendingSubtitle: {
    fontSize: 15,
    fontFamily: FONTS.regular,
    color: COLORS.gray[600],
    textAlign: "center",
    lineHeight: 22,
  },
  paymentPendingAmount: {
    fontFamily: FONTS.bold,
    color: COLORS.primary,
  },
  paymentPendingPhoneContainer: {
    alignItems: "center",
    marginTop: SPACING.md,
    marginBottom: SPACING.xl,
  },
  paymentPendingProviderBadge: {
    backgroundColor: COLORS.primary + "15",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.xs,
  },
  paymentPendingProviderText: {
    fontSize: 12,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  paymentPendingPhone: {
    fontSize: 24,
    fontFamily: FONTS.bold,
    color: COLORS.gray[800],
    letterSpacing: 1,
  },
  paymentPendingSteps: {
    width: "100%",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.xl,
  },
  paymentPendingStep: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
  },
  paymentPendingStepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.sm,
  },
  paymentPendingStepNumberText: {
    fontSize: 12,
    fontFamily: FONTS.bold,
    color: COLORS.white,
  },
  paymentPendingStepText: {
    flex: 1,
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.gray[700],
  },
  paymentPendingLoading: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.xl,
  },
  paymentPendingLoadingText: {
    fontSize: 14,
    fontFamily: FONTS.regular,
    color: COLORS.gray[600],
    marginLeft: SPACING.sm,
  },
  paymentPendingActions: {
    width: "100%",
    gap: SPACING.sm,
  },
  paymentPendingVerifyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.xs,
  },
  paymentPendingVerifyBtnText: {
    fontSize: 16,
    fontFamily: FONTS.medium,
    color: COLORS.white,
  },
  paymentPendingCancelBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
  },
  paymentPendingCancelBtnText: {
    fontSize: 14,
    fontFamily: FONTS.medium,
    color: COLORS.gray[600],
  },
  paymentPendingRef: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    color: COLORS.gray[400],
    marginTop: SPACING.lg,
  },

  sandboxNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    backgroundColor: "#FEF3C7",
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: "#F59E0B",
  },
  sandboxNoticeText: {
    flex: 1,
    fontSize: 13,
    color: "#92400E",
    fontWeight: "500",
  },
  paymentPendingInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    marginTop: SPACING.md,
  },
  paymentPendingInfoLabel: {
    fontSize: 12,
    color: COLORS.gray[500],
    fontWeight: "500",
  },
  paymentPendingInfoValue: {
    fontSize: 12,
    color: COLORS.gray[700],
    fontWeight: "600",
  },
});
