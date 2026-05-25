import { getFarmerById } from "@/api/farmer";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Animated,
  Clipboard,
  Dimensions,
  Image,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const isSmallDevice = SCREEN_WIDTH < 375;

interface FarmerProduct {
  id: string;
  name: string;
  category: string;
  subCategory: string;
  price: number;
  unit: string;
  images: string[];
  isAvailable: boolean;
  quantity: number;
  approvalStatus: string;
}

interface FarmerDetail {
  id: string;
  farmName: string;
  location: string;
  region: string;
  bio: string | null;
  rating: number;
  totalSales: number;
  farmImages: string[];
  verificationStatus: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    username?: string;
    avatar: string | null;
    phone?: string;
    createdAt: string;
  };
  products: FarmerProduct[];
  _count?: {
    products: number;
  };
}

function getMemberSince(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function getDefaultAvatar(name: string): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2D6A4F&color=fff&size=200`;
}

function getDefaultCover(farmImages: string[]): string {
  if (farmImages && farmImages.length > 0) return farmImages[0];
  return "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800";
}

function maskPhoneNumber(phone: string): string {
  if (!phone) return "";
  if (phone.length <= 4) return "****";
  return phone.slice(0, 3) + "****" + phone.slice(-3);
}

export default function FarmerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [farmer, setFarmer] = useState<FarmerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"products" | "about">("products");

  const [showContact, setShowContact] = useState(false);
  const [contactAnimation] = useState(new Animated.Value(0));

  const fetchFarmer = useCallback(async () => {
    if (!id) return;

    try {
      setError(null);
      const response = await getFarmerById(id);
      const data = response.data ?? response;
      setFarmer(data);
    } catch (err: any) {
      console.error("Failed to fetch farmer:", err);
      const message =
        err.response?.data?.message ||
        err.message ||
        "Failed to load farmer details";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchFarmer();
  }, [fetchFarmer]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchFarmer();
    setRefreshing(false);
  };

  const toggleContactVisibility = () => {
    if (!showContact) {
      setShowContact(true);
      Animated.spring(contactAnimation, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();
    } else {
      Animated.timing(contactAnimation, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setShowContact(false);
      });
    }
  };

  const handleCall = async () => {
    if (!farmer?.user.phone) return;

    const phoneUrl = `tel:${farmer.user.phone}`;
    const canOpen = await Linking.canOpenURL(phoneUrl);

    if (canOpen) {
      Linking.openURL(phoneUrl);
    } else {
      Alert.alert(
        "Cannot Make Call",
        "Your device doesn't support phone calls. Would you like to copy the number instead?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Copy Number",
            onPress: () => copyPhoneNumber(),
          },
        ],
      );
    }
  };

  const handleWhatsApp = async () => {
    if (!farmer?.user.phone) return;

    let phone = farmer.user.phone.replace(/\D/g, "");
    if (phone.startsWith("0")) {
      phone = "233" + phone.substring(1);
    }
    if (!phone.startsWith("233")) {
      phone = "233" + phone;
    }

    const whatsappUrl = `https://wa.me/${phone}`;
    const canOpen = await Linking.canOpenURL(whatsappUrl);

    if (canOpen) {
      Linking.openURL(whatsappUrl);
    } else {
      Alert.alert(
        "WhatsApp Not Available",
        "WhatsApp is not installed on this device.",
        [{ text: "OK" }],
      );
    }
  };

  const handleSMS = async () => {
    if (!farmer?.user.phone) return;

    const smsUrl = `sms:${farmer.user.phone}`;
    const canOpen = await Linking.canOpenURL(smsUrl);

    if (canOpen) {
      Linking.openURL(smsUrl);
    } else {
      Alert.alert("Cannot Send SMS", "Your device doesn't support SMS.", [
        { text: "OK" },
      ]);
    }
  };

  const copyPhoneNumber = () => {
    if (!farmer?.user.phone) return;

    Clipboard.setString(farmer.user.phone);
    Alert.alert("Copied!", "Phone number copied to clipboard.", [
      { text: "OK" },
    ]);
  };

  const availableProducts =
    farmer?.products?.filter(
      (p) => p.approvalStatus === "APPROVED" && p.isAvailable && p.quantity > 0,
    ) ?? [];

  const totalProducts = farmer?._count?.products ?? availableProducts.length;

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingHeader}>
          <TouchableOpacity
            style={styles.backButtonSimple}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading farmer details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !farmer) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingHeader}>
          <TouchableOpacity
            style={styles.backButtonSimple}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
          </TouchableOpacity>
        </View>
        <View style={styles.errorContainer}>
          <View style={styles.errorIconContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={48}
              color={COLORS.error}
            />
          </View>
          <Text style={styles.errorTitle}>Farmer Not Found</Text>
          <Text style={styles.errorMessage}>
            {error || "This farmer profile could not be loaded."}
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchFarmer}>
            <Ionicons name="refresh" size={18} color={COLORS.white} />
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.goBackButton}
            onPress={() => router.back()}
          >
            <Text style={styles.goBackText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const coverImage = getDefaultCover(farmer.farmImages);
  const avatarUri =
    farmer.user.avatar || getDefaultAvatar(farmer.user.fullName);

  const contactAnimationStyle = {
    opacity: contactAnimation,
    transform: [
      {
        translateY: contactAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: [-10, 0],
        }),
      },
      {
        scale: contactAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: [0.95, 1],
        }),
      },
    ],
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.coverContainer}>
          <Image source={{ uri: coverImage }} style={styles.coverImage} />
          <View style={styles.coverOverlay} />

          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <View style={styles.headerRightButtons}>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="share-outline" size={24} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </View>

          {farmer.farmImages.length > 1 && (
            <View style={styles.imageCounter}>
              <Ionicons name="images-outline" size={14} color={COLORS.white} />
              <Text style={styles.imageCounterText}>
                {farmer.farmImages.length} photos
              </Text>
            </View>
          )}
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
            {farmer.verificationStatus === "VERIFIED" && (
              <View style={styles.verifiedBadge}>
                <Ionicons
                  name="checkmark-circle"
                  size={24}
                  color={COLORS.success}
                />
              </View>
            )}
          </View>

          <Text style={styles.farmerName}>{farmer.user.fullName}</Text>

          <Text style={styles.farmNameLabel}>{farmer.farmName}</Text>

          <View style={styles.ratingRow}>
            <View style={styles.ratingStars}>
              {[...Array(5)].map((_, index) => (
                <Ionicons
                  key={index}
                  name={
                    index < Math.floor(farmer.rating || 0)
                      ? "star"
                      : index < Math.ceil(farmer.rating || 0)
                        ? "star-half"
                        : "star-outline"
                  }
                  size={16}
                  color={COLORS.accent}
                />
              ))}
            </View>
            <Text style={styles.ratingText}>
              {farmer.rating?.toFixed(1) || "New"}
            </Text>
          </View>

          <View style={styles.locationRow}>
            <Ionicons
              name="location-outline"
              size={16}
              color={COLORS.gray[500]}
            />
            <Text style={styles.location} numberOfLines={2}>
              {farmer.location}, {farmer.region}
            </Text>
          </View>

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{totalProducts}</Text>
              <Text style={styles.statLabel}>Products</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{farmer.totalSales}</Text>
              <Text style={styles.statLabel}>Sales</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text
                style={styles.statValue}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {getMemberSince(farmer.user.createdAt)}
              </Text>
              <Text style={styles.statLabel}>Joined</Text>
            </View>
          </View>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.messageButton}
              onPress={() => router.push(`/(buyer)/chat/${farmer.user.id}`)}
            >
              <Ionicons
                name="chatbubble-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.messageButtonText}>Message</Text>
            </TouchableOpacity>

            {farmer.user.phone && !showContact && (
              <TouchableOpacity
                style={styles.showContactButton}
                onPress={toggleContactVisibility}
              >
                <Ionicons name="eye-outline" size={20} color={COLORS.white} />
                <Text style={styles.showContactButtonText}>Show Contact</Text>
              </TouchableOpacity>
            )}

            {farmer.user.phone && showContact && (
              <TouchableOpacity
                style={styles.hideContactButton}
                onPress={toggleContactVisibility}
              >
                <Ionicons
                  name="eye-off-outline"
                  size={20}
                  color={COLORS.gray[600]}
                />
                <Text style={styles.hideContactButtonText}>Hide</Text>
              </TouchableOpacity>
            )}
          </View>
          {farmer.user.phone && showContact && (
            <Animated.View
              style={[styles.contactDetailsContainer, contactAnimationStyle]}
            >
              <View style={styles.phoneNumberCard}>
                <View style={styles.phoneNumberRow}>
                  <View style={styles.phoneIconContainer}>
                    <Ionicons name="call" size={20} color={COLORS.primary} />
                  </View>
                  <View style={styles.phoneNumberInfo}>
                    <Text style={styles.phoneNumberLabel}>Phone Number</Text>
                    <Text style={styles.phoneNumberText}>
                      {farmer.user.phone}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.copyButton}
                    onPress={copyPhoneNumber}
                  >
                    <Ionicons
                      name="copy-outline"
                      size={18}
                      color={COLORS.primary}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.contactActionsGrid}>
                <TouchableOpacity
                  style={styles.contactActionButton}
                  onPress={handleCall}
                >
                  <View
                    style={[
                      styles.contactActionIcon,
                      { backgroundColor: COLORS.success + "15" },
                    ]}
                  >
                    <Ionicons name="call" size={22} color={COLORS.success} />
                  </View>
                  <Text style={styles.contactActionText}>Call</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.contactActionButton}
                  onPress={handleWhatsApp}
                >
                  <View
                    style={[
                      styles.contactActionIcon,
                      { backgroundColor: "#25D366" + "15" },
                    ]}
                  >
                    <Ionicons name="logo-whatsapp" size={22} color="#25D366" />
                  </View>
                  <Text style={styles.contactActionText}>WhatsApp</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.contactActionButton}
                  onPress={handleSMS}
                >
                  <View
                    style={[
                      styles.contactActionIcon,
                      { backgroundColor: COLORS.primary + "15" },
                    ]}
                  >
                    <Ionicons name="chatbox" size={22} color={COLORS.primary} />
                  </View>
                  <Text style={styles.contactActionText}>SMS</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.privacyNote}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={14}
                  color={COLORS.gray[400]}
                />
                <Text style={styles.privacyNoteText}>
                  Contact information is verified
                </Text>
              </View>
            </Animated.View>
          )}
          {farmer.user.phone && !showContact && (
            <View style={styles.maskedPhoneContainer}>
              <Ionicons
                name="call-outline"
                size={16}
                color={COLORS.gray[400]}
              />
              <Text style={styles.maskedPhoneText}>
                {maskPhoneNumber(farmer.user.phone)}
              </Text>
              <Text style={styles.maskedPhoneHint}>
                Tap &quot;Show Contact&quot; to reveal
              </Text>
            </View>
          )}
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "products" && styles.activeTab]}
            onPress={() => setActiveTab("products")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "products" && styles.activeTabText,
              ]}
            >
              Products ({availableProducts.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "about" && styles.activeTab]}
            onPress={() => setActiveTab("about")}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "about" && styles.activeTabText,
              ]}
            >
              About
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === "products" ? (
          availableProducts.length > 0 ? (
            <View style={styles.productsGrid}>
              {availableProducts.map((product) => (
                <TouchableOpacity
                  key={product.id}
                  style={styles.productCard}
                  onPress={() => router.push(`/(buyer)/product/${product.id}`)}
                >
                  <Image
                    source={{
                      uri:
                        product.images?.[0] ||
                        "https://via.placeholder.com/400?text=No+Image",
                    }}
                    style={styles.productImage}
                  />
                  {product.quantity <= 5 && product.quantity > 0 && (
                    <View style={styles.lowStockBadge}>
                      <Text style={styles.lowStockText}>
                        Only {product.quantity} left
                      </Text>
                    </View>
                  )}
                  <View style={styles.productInfo}>
                    <Text style={styles.productCategory} numberOfLines={1}>
                      {product.category}
                    </Text>
                    <Text style={styles.productName} numberOfLines={1}>
                      {product.name}
                    </Text>
                    <Text style={styles.productPrice}>
                      GH₵ {product.price.toFixed(2)}
                      <Text style={styles.productUnit}>
                        /{product.unit.toLowerCase()}
                      </Text>
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.emptyProducts}>
              <Ionicons
                name="leaf-outline"
                size={48}
                color={COLORS.gray[300]}
              />
              <Text style={styles.emptyTitle}>No products available</Text>
              <Text style={styles.emptySubtitle}>
                This farmer doesn&apos;t have any products listed yet
              </Text>
            </View>
          )
        ) : (
          <View style={styles.aboutContainer}>
            {farmer.bio ? (
              <View style={styles.aboutCard}>
                <View style={styles.aboutCardHeader}>
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.aboutCardTitle}>About the Farmer</Text>
                </View>
                <Text style={styles.aboutText}>{farmer.bio}</Text>
              </View>
            ) : null}

            <View style={styles.aboutCard}>
              <View style={styles.aboutCardHeader}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.aboutCardTitle}>Farm Details</Text>
              </View>

              <View style={styles.detailRow}>
                <Ionicons
                  name="business-outline"
                  size={16}
                  color={COLORS.gray[500]}
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Farm Name</Text>
                  <Text style={styles.detailValue} numberOfLines={2}>
                    {farmer.farmName}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={COLORS.gray[500]}
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Location</Text>
                  <Text style={styles.detailValue} numberOfLines={2}>
                    {farmer.location}, {farmer.region}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Ionicons
                  name="calendar-outline"
                  size={16}
                  color={COLORS.gray[500]}
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Member Since</Text>
                  <Text style={styles.detailValue}>
                    {getMemberSince(farmer.user.createdAt)}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={16}
                  color={COLORS.success}
                />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Verification</Text>
                  <Text style={[styles.detailValue, { color: COLORS.success }]}>
                    Verified Farmer ✓
                  </Text>
                </View>
              </View>

              {farmer.user.phone && (
                <View style={styles.detailRow}>
                  <Ionicons
                    name="call-outline"
                    size={16}
                    color={COLORS.gray[500]}
                  />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Contact</Text>
                    {showContact ? (
                      <TouchableOpacity onPress={handleCall}>
                        <Text
                          style={[
                            styles.detailValue,
                            { color: COLORS.primary },
                          ]}
                        >
                          {farmer.user.phone}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity onPress={toggleContactVisibility}>
                        <Text
                          style={[
                            styles.detailValue,
                            { color: COLORS.primary },
                          ]}
                        >
                          Tap to reveal contact
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
            </View>

            {farmer.farmImages.length > 0 && (
              <View style={styles.aboutCard}>
                <View style={styles.aboutCardHeader}>
                  <Ionicons
                    name="images-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.aboutCardTitle}>
                    Farm Photos ({farmer.farmImages.length})
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.farmImagesScroll}
                >
                  {farmer.farmImages.map((img, idx) => (
                    <Image
                      key={idx}
                      source={{ uri: img }}
                      style={styles.farmImageThumbnail}
                    />
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.aboutCard}>
              <View style={styles.aboutCardHeader}>
                <Ionicons
                  name="stats-chart-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.aboutCardTitle}>Performance</Text>
              </View>

              <View style={styles.performanceGrid}>
                <View style={styles.performanceItem}>
                  <View
                    style={[
                      styles.performanceIcon,
                      { backgroundColor: COLORS.primary + "15" },
                    ]}
                  >
                    <Ionicons name="leaf" size={20} color={COLORS.primary} />
                  </View>
                  <Text style={styles.performanceValue}>{totalProducts}</Text>
                  <Text style={styles.performanceLabel}>Products</Text>
                </View>

                <View style={styles.performanceItem}>
                  <View
                    style={[
                      styles.performanceIcon,
                      { backgroundColor: COLORS.success + "15" },
                    ]}
                  >
                    <Ionicons
                      name="bag-check"
                      size={20}
                      color={COLORS.success}
                    />
                  </View>
                  <Text style={styles.performanceValue}>
                    {farmer.totalSales}
                  </Text>
                  <Text style={styles.performanceLabel}>Total Sales</Text>
                </View>

                <View style={styles.performanceItem}>
                  <View
                    style={[
                      styles.performanceIcon,
                      { backgroundColor: COLORS.accent + "15" },
                    ]}
                  >
                    <Ionicons name="star" size={20} color={COLORS.accent} />
                  </View>
                  <Text style={styles.performanceValue}>
                    {farmer.rating?.toFixed(1) || "New"}
                  </Text>
                  <Text style={styles.performanceLabel}>Rating</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  loadingHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backButtonSimple: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: SPACING.xl,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.error + "10",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  errorTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.xs,
  },
  errorMessage: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 22,
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.lg,
  },
  retryButtonText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },
  goBackButton: {
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  goBackText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
    fontWeight: "600",
  },

  coverContainer: {
    position: "relative",
    height: 200,
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  headerButtons: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 40,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerRightButtons: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  imageCounter: {
    position: "absolute",
    bottom: SPACING.md + 50,
    right: SPACING.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  imageCounterText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.white,
    fontWeight: "600",
  },

  profileCard: {
    backgroundColor: COLORS.white,
    marginTop: -50,
    marginHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    alignItems: "center",
    ...SHADOWS.md,
  },
  avatarContainer: {
    position: "relative",
    marginTop: -60,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: COLORS.white,
  },
  verifiedBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: 12,
  },
  farmerName: {
    marginTop: SPACING.sm,
    fontSize: isSmallDevice ? FONTS.sizes.lg : FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
    textAlign: "center",
  },
  farmNameLabel: {
    fontSize: isSmallDevice ? FONTS.sizes.xs : FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: "600",
    marginTop: 2,
    textAlign: "center",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    maxWidth: "100%",
  },
  locationIcon: {
    marginTop: 2,
    marginRight: 4,
    flexShrink: 0,
  },
  location: {
    flex: 1,
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    color: COLORS.gray[500],
    marginLeft: 4,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.sm,
    gap: SPACING.xs,
  },
  ratingStars: {
    flexDirection: "row",
  },
  ratingText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: SPACING.lg,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    width: "100%",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: SPACING.xs,
  },
  statValue: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    textAlign: "center",
  },
  statLabel: {
    fontSize: isSmallDevice ? 10 : FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.gray[200],
  },
  actionButtons: {
    flexDirection: "row",
    marginTop: SPACING.lg,
    gap: SPACING.sm,
    width: "100%",
  },
  messageButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    gap: SPACING.xs,
    minHeight: 48,
  },
  messageButtonText: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },

  showContactButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary,
    gap: SPACING.xs,
    minHeight: 48,
  },
  showContactButtonText: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.white,
  },

  hideContactButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[100],
    gap: SPACING.xs,
    minHeight: 48,
  },
  hideContactButtonText: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[600],
  },

  contactDetailsContainer: {
    width: "100%",
    marginTop: SPACING.md,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },

  phoneNumberCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  phoneNumberRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  phoneIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  phoneNumberInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  phoneNumberLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  phoneNumberText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginTop: 2,
  },
  copyButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
  },

  contactActionsGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: SPACING.sm,
  },
  contactActionButton: {
    alignItems: "center",
    flex: 1,
  },
  contactActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  contactActionText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.gray[700],
  },

  privacyNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
  privacyNoteText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
  },

  maskedPhoneContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
    width: "100%",
  },
  maskedPhoneText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[400],
    letterSpacing: 1,
  },
  maskedPhoneHint: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    marginLeft: SPACING.xs,
  },

  tabContainer: {
    flexDirection: "row",
    marginTop: SPACING.lg,
    marginHorizontal: SPACING.md,
    backgroundColor: COLORS.gray[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: "center",
    borderRadius: BORDER_RADIUS.md,
  },
  activeTab: {
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
  },
  tabText: {
    fontSize: isSmallDevice ? FONTS.sizes.xs : FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[500],
  },
  activeTabText: {
    color: COLORS.primary,
  },

  productsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
    justifyContent: "space-between",
  },
  productCard: {
    width: "48%",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    overflow: "hidden",
    ...SHADOWS.sm,
  },
  productImage: {
    width: "100%",
    height: isSmallDevice ? 100 : 120,
  },
  lowStockBadge: {
    position: "absolute",
    top: SPACING.xs,
    left: SPACING.xs,
    backgroundColor: COLORS.error + "E0",
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    maxWidth: "80%",
  },
  lowStockText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.white,
  },
  productInfo: {
    padding: SPACING.sm,
  },
  productCategory: {
    fontSize: isSmallDevice ? 10 : FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  productName: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginTop: 2,
  },
  productPrice: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: SPACING.xs,
  },
  productUnit: {
    fontSize: isSmallDevice ? FONTS.sizes.xs : FONTS.sizes.sm,
    fontWeight: "400",
    color: COLORS.gray[500],
  },

  emptyProducts: {
    alignItems: "center",
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[600],
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[400],
    marginTop: SPACING.xs,
    textAlign: "center",
  },

  aboutContainer: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
  },
  aboutCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  aboutCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  aboutCardTitle: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    flex: 1,
  },
  aboutText: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    color: COLORS.gray[600],
    lineHeight: 22,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: isSmallDevice ? 10 : FONTS.sizes.xs,
    color: COLORS.gray[400],
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: isSmallDevice ? FONTS.sizes.sm : FONTS.sizes.md,
    color: COLORS.gray[800],
    fontWeight: "500",
    marginTop: 2,
  },

  farmImagesScroll: {
    gap: SPACING.sm,
  },
  farmImageThumbnail: {
    width: isSmallDevice ? 120 : 140,
    height: isSmallDevice ? 80 : 100,
    borderRadius: BORDER_RADIUS.lg,
  },

  performanceGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  performanceItem: {
    alignItems: "center",
    flex: 1,
  },
  performanceIcon: {
    width: isSmallDevice ? 36 : 44,
    height: isSmallDevice ? 36 : 44,
    borderRadius: isSmallDevice ? 18 : 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  performanceValue: {
    fontSize: isSmallDevice ? FONTS.sizes.md : FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  performanceLabel: {
    fontSize: isSmallDevice ? 10 : FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
    textAlign: "center",
  },
});
