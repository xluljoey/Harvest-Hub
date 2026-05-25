import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import StarRating from "./StarRating";

interface ReviewModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment?: string) => Promise<void>;
  title: string;
  subtitle?: string;
  existingRating?: number;
  existingComment?: string;
  isEdit?: boolean;
}

export default function ReviewModal({
  visible,
  onClose,
  onSubmit,
  title,
  subtitle,
  existingRating = 0,
  existingComment = "",
  isEdit = false,
}: ReviewModalProps) {
  const [rating, setRating] = useState(existingRating);
  const [comment, setComment] = useState(existingComment);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      Alert.alert("Rating Required", "Please select a star rating.");
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit(rating, comment.trim() || undefined);
      setRating(0);
      setComment("");
      onClose();
    } catch (err: any) {
      Alert.alert(
        "Error",
        err?.response?.data?.message ||
          err?.message ||
          "Failed to submit review",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      setRating(existingRating);
      setComment(existingComment);
      onClose();
    }
  };

  const ratingLabels = ["", "Poor", "Fair", "Good", "Very Good", "Excellent"];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleClose}
        />

        <View style={styles.modalContainer}>
          <View style={styles.handle} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderText}>
                <Text style={styles.modalTitle}>
                  {isEdit ? "Edit Review" : title}
                </Text>
                {subtitle && (
                  <Text style={styles.modalSubtitle} numberOfLines={2}>
                    {subtitle}
                  </Text>
                )}
              </View>
              <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={COLORS.gray[500]} />
              </TouchableOpacity>
            </View>
            <View style={styles.ratingSection}>
              <Text style={styles.ratingLabel}>Tap to rate</Text>
              <StarRating
                rating={rating}
                size={40}
                editable
                onRate={setRating}
              />
              {rating > 0 && (
                <Text style={styles.ratingText}>{ratingLabels[rating]}</Text>
              )}
            </View>
            <View style={styles.commentSection}>
              <Text style={styles.commentLabel}>
                Write a review{" "}
                <Text style={styles.commentOptional}>(optional)</Text>
              </Text>
              <TextInput
                style={styles.commentInput}
                placeholder="Share your experience..."
                placeholderTextColor={COLORS.gray[300]}
                value={comment}
                onChangeText={setComment}
                multiline
                numberOfLines={4}
                maxLength={1000}
                textAlignVertical="top"
              />
              <Text style={styles.charCount}>{comment.length}/1000</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.submitBtn,
                (rating === 0 || submitting) && styles.submitBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={rating === 0 || submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="star" size={18} color={COLORS.white} />
                  <Text style={styles.submitBtnText}>
                    {isEdit ? "Update Review" : "Submit Review"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContainer: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl + 16,
    maxHeight: "85%",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.gray[200],
    alignSelf: "center",
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: SPACING.lg,
  },
  modalHeaderText: {
    flex: 1,
    marginRight: SPACING.md,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  modalSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 4,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.gray[100],
    justifyContent: "center",
    alignItems: "center",
  },
  ratingSection: {
    alignItems: "center",
    paddingVertical: SPACING.lg,
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.lg,
  },
  ratingLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginBottom: SPACING.md,
    fontWeight: "500",
  },
  ratingText: {
    marginTop: SPACING.sm,
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: "#F59E0B",
  },
  commentSection: {
    marginBottom: SPACING.lg,
  },
  commentLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "600",
    color: COLORS.gray[700],
    marginBottom: SPACING.sm,
  },
  commentOptional: {
    fontWeight: "400",
    color: COLORS.gray[400],
  },
  commentInput: {
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    minHeight: 100,
    backgroundColor: COLORS.white,
  },
  charCount: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[400],
    textAlign: "right",
    marginTop: 4,
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  submitBtnDisabled: {
    backgroundColor: COLORS.gray[300],
  },
  submitBtnText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.white,
  },
});
