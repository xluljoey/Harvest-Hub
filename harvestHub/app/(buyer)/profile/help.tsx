import {
    BORDER_RADIUS,
    COLORS,
    FONTS,
    SHADOWS,
    SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    Linking,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface FAQ {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FAQ[] = [
  {
    id: "1",
    question: "How do I place an order?",
    answer:
      "Browse products on the home screen, add items to your cart, and proceed to checkout. You can pay using mobile money or cash on delivery.",
  },
  {
    id: "2",
    question: "How long does delivery take?",
    answer:
      "Delivery typically takes 1-3 days depending on your location and the farmer's location. Same-day delivery is available for some products in Greater Accra.",
  },
  {
    id: "3",
    question: "Can I return products?",
    answer:
      "Yes, if the product quality doesn't match the description, you can request a refund within 24 hours of delivery. Contact the farmer or our support team.",
  },
  {
    id: "4",
    question: "How do I contact a farmer?",
    answer:
      "You can message any farmer directly through the in-app chat. Go to the farmer's profile and tap the 'Message' button.",
  },
  {
    id: "5",
    question: "What payment methods are accepted?",
    answer:
      "We accept Mobile Money (MTN, Vodafone Cash, AirtelTigo Money), bank transfers, and cash on delivery.",
  },
];

export default function HelpScreen() {
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);

  const contactOptions = [
    {
      icon: "chatbubble-outline",
      label: "Live Chat",
      subtitle: "Chat with our support team",
      action: () => {},
    },
    {
      icon: "call-outline",
      label: "Call Us",
      subtitle: "+233 30 123 4567",
      action: () => Linking.openURL("tel:+233301234567"),
    },
    {
      icon: "mail-outline",
      label: "Email",
      subtitle: "support@harvesthub.com",
      action: () => Linking.openURL("mailto:support@harvesthub.com"),
    },
    {
      icon: "logo-whatsapp",
      label: "WhatsApp",
      subtitle: "+233 20 123 4567",
      action: () => Linking.openURL("https://wa.me/233201234567"),
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.sectionTitle}>Contact Us</Text>
        <View style={styles.contactGrid}>
          {contactOptions.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={styles.contactCard}
              onPress={option.action}
            >
              <View style={styles.contactIcon}>
                <Ionicons
                  name={option.icon as any}
                  size={24}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.contactLabel}>{option.label}</Text>
              <Text style={styles.contactSubtitle}>{option.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        {FAQS.map((faq) => (
          <TouchableOpacity
            key={faq.id}
            style={styles.faqCard}
            onPress={() =>
              setExpandedFaq(expandedFaq === faq.id ? null : faq.id)
            }
          >
            <View style={styles.faqHeader}>
              <Text style={styles.faqQuestion}>{faq.question}</Text>
              <Ionicons
                name={expandedFaq === faq.id ? "chevron-up" : "chevron-down"}
                size={20}
                color={COLORS.gray[500]}
              />
            </View>
            {expandedFaq === faq.id && (
              <Text style={styles.faqAnswer}>{faq.answer}</Text>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.sm,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  content: { padding: SPACING.lg },
  sectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
    marginBottom: SPACING.md,
    marginTop: SPACING.lg,
  },
  contactGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  contactCard: {
    width: "48%",
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: "center",
    ...SHADOWS.sm,
  },
  contactIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  contactLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  contactSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 2,
    textAlign: "center",
  },
  faqCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  faqHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  faqQuestion: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
    marginRight: SPACING.sm,
  },
  faqAnswer: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[600],
    lineHeight: 22,
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
  },
});
