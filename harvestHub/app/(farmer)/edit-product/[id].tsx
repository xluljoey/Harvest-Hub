import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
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

import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { CATEGORIES, PRODUCT_UNITS } from "@/constants/categories";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { UpdateProductPayload } from "@/services/product.service";
import { useProductStore } from "@/store/useProductStore";

type PickerOption = { label: string; value: string };

function currency(value: string) {
  return value.replace(/[^0-9.]/g, "");
}
function isPositiveNumberString(v: string) {
  if (!v) return false;
  const n = Number(v);
  return Number.isFinite(n) && n > 0;
}
function isNonNegativeNumberString(v: string) {
  if (!v) return false;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0;
}

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const {
    myProducts,
    fetchMyProducts,
    updateProduct,
    deleteProduct,
    uploadImages: uploadProductImages,
    isUploadingImages,
  } = useProductStore();

  const [isLoadingProduct, setIsLoadingProduct] = useState(false);

  const product = useMemo(
    () => myProducts.find((p) => p.id === id),
    [myProducts, id],
  );

  useEffect(() => {
    if (!product && id) {
      setIsLoadingProduct(true);
      fetchMyProducts().finally(() => setIsLoadingProduct(false));
    }
  }, [fetchMyProducts, id, product]);

  const [images, setImages] = useState<string[]>([]);
  const [form, setForm] = useState({
    name: "",
    category: "",
    subCategory: "",
    description: "",
    price: "",
    unit: "",
    quantity: "",
    isAvailable: true,
  });
  const [formInitialized, setFormInitialized] = useState(false);

  useEffect(() => {
    if (product && !formInitialized) {
      setImages(product.images ?? []);
      setForm({
        name: product.name ?? "",
        category: product.category ?? "",
        subCategory: product.subCategory ?? "",
        description: product.description ?? "",
        price: String(product.price ?? ""),
        unit: product.unit ?? "",
        quantity: String(product.quantity ?? ""),
        isAvailable: product.isAvailable ?? true,
      });
      setFormInitialized(true);
    }
  }, [product, formInitialized]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [categoryModal, setCategoryModal] = useState(false);
  const [subCategoryModal, setSubCategoryModal] = useState(false);
  const [unitModal, setUnitModal] = useState(false);

  const selectedCategory = useMemo(() => {
    return CATEGORIES.find((c) => c.name === form.category) ?? null;
  }, [form.category]);

  const subCategoryOptions: PickerOption[] = useMemo(() => {
    if (!selectedCategory) return [];
    return selectedCategory.subCategories.map((s) => ({ label: s, value: s }));
  }, [selectedCategory]);

  const unitOptions: PickerOption[] = useMemo(() => {
    return PRODUCT_UNITS.map((u) => ({ label: u.label, value: u.value }));
  }, []);

  if (isLoadingProduct) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text
          style={{
            marginTop: SPACING.md,
            color: COLORS.gray[500],
            fontSize: FONTS.sizes.md,
          }}
        >
          Loading product...
        </Text>
      </SafeAreaView>
    );
  }
  if (!product) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <Ionicons
          name="alert-circle-outline"
          size={40}
          color={COLORS.gray[400]}
        />
        <Text
          style={{
            marginTop: SPACING.md,
            color: COLORS.gray[600],
            fontSize: FONTS.sizes.md,
          }}
        >
          Product not found
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: SPACING.lg }}
        >
          <Text style={{ color: COLORS.primary, fontWeight: "700" }}>
            Go back
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const updateField = (key: keyof typeof form, value: any) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Product name is required";
    if (!form.category) e.category = "Please select a category";
    if (!form.subCategory) e.subCategory = "Please select a product type";
    if (!form.description.trim()) e.description = "Description is required";
    if (!isPositiveNumberString(form.price)) e.price = "Enter a valid price";
    if (!form.unit) e.unit = "Please select a unit";
    if (!isNonNegativeNumberString(form.quantity))
      e.quantity = "Enter a valid quantity";
    if (images.length === 0) e.images = "Add at least 1 product photo";
    setErrors(e);

    if (Object.keys(e).length > 0) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: "Please fix the highlighted fields before saving.",
        position: "top",
        visibilityTime: 3000,
      });
      return false;
    }

    return true;
  };

  const requestPermissionIfNeeded = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Toast.show({
        type: "error",
        text1: "Permission Required",
        text2: "Please allow access to your photo library in settings.",
        position: "top",
        visibilityTime: 4000,
      });
      throw new Error("Permission denied");
    }
  };

  const pickImages = async () => {
    try {
      await requestPermissionIfNeeded();

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        allowsMultipleSelection: true,
        selectionLimit: 6 - images.length,
      });

      if (res.canceled) return;

      const newUris = res.assets.map((a) => a.uri);
      setImages((prev) => [...prev, ...newUris].slice(0, 6));
      if (errors.images) setErrors((p) => ({ ...p, images: "" }));

      Toast.show({
        type: "success",
        text1: "Photos Added",
        text2: `${newUris.length} photo${newUris.length > 1 ? "s" : ""} added successfully.`,
        position: "top",
        visibilityTime: 2000,
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Image Error",
        text2: "Could not pick images. Please try again.",
        position: "top",
        visibilityTime: 3000,
      });
    }
  };

  const removeImage = (uri: string) => {
    setImages((prev) => prev.filter((x) => x !== uri));
    Toast.show({
      type: "info",
      text1: "Photo Removed",
      position: "top",
      visibilityTime: 1500,
    });
  };

  const onSelectCategory = (value: string) => {
    updateField("category", value);
    updateField("subCategory", "");
    setCategoryModal(false);
  };

  const onSelectSubCategory = (value: string) => {
    updateField("subCategory", value);
    setSubCategoryModal(false);
  };

  const onSelectUnit = (value: string) => {
    updateField("unit", value);
    setUnitModal(false);
  };

  const handleSave = async () => {
    if (!validate()) return;

    setSaving(true);
    try {
      const existingUrls = images.filter((uri) => uri.startsWith("http"));
      const newLocalImages = images.filter((uri) => !uri.startsWith("http"));

      let finalImageUrls = [...existingUrls];

      if (newLocalImages.length > 0) {
        Toast.show({
          type: "info",
          text1: "Uploading Images...",
          text2: `Uploading ${newLocalImages.length} new photo${newLocalImages.length > 1 ? "s" : ""}`,
          position: "top",
          visibilityTime: 2000,
        });

        try {
          const uploadedUrls = await uploadProductImages(newLocalImages);
          finalImageUrls = [...finalImageUrls, ...uploadedUrls];
        } catch (uploadErr: any) {
          Toast.show({
            type: "error",
            text1: "Image Upload Failed",
            text2:
              uploadErr.message ||
              "Could not upload new images. Please try again.",
            position: "top",
            visibilityTime: 4000,
          });
          setSaving(false);
          return;
        }
      }

      const payload: UpdateProductPayload = {
        name: form.name.trim(),
        category: form.category,
        subCategory: form.subCategory,
        description: form.description.trim(),
        price: parseFloat(form.price),
        unit: form.unit as any,
        quantity: parseInt(form.quantity, 10),
        isAvailable: form.isAvailable,
        images: finalImageUrls,
      };

      await updateProduct(id!, payload);

      Toast.show({
        type: "success",
        text1: "Product Updated!",
        text2: "Your product has been updated successfully.",
        position: "top",
        visibilityTime: 3000,
      });

      setTimeout(() => {
        router.back();
      }, 800);
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Update Failed",
        text2: err.message || "Something went wrong. Please try again.",
        position: "top",
        visibilityTime: 4000,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Product",
      "Are you sure you want to delete this product? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteProduct(id!);

              Toast.show({
                type: "success",
                text1: "Product Deleted",
                text2: "The product has been removed successfully.",
                position: "top",
                visibilityTime: 3000,
              });

              setTimeout(() => {
                router.back();
              }, 800);
            } catch (err: any) {
              Toast.show({
                type: "error",
                text1: "Delete Failed",
                text2:
                  err.message || "Could not delete product. Please try again.",
                position: "top",
                visibilityTime: 4000,
              });
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  const isBusy = saving || deleting || isUploadingImages;

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <LinearGradient
        colors={[COLORS.primary, COLORS.primaryLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => router.back()}
            disabled={isBusy}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Edit Product</Text>
            <Text style={styles.headerSubtitle}>
              Update your listing details
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.headerBtn, deleting && { opacity: 0.5 }]}
            onPress={handleDelete}
            disabled={isBusy}
          >
            {deleting ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Ionicons name="trash-outline" size={20} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {product.approvalStatus === "REJECTED" && product.rejectionReason && (
            <View style={styles.rejectionBanner}>
              <View style={styles.rejectionHeader}>
                <Ionicons name="alert-circle" size={20} color={COLORS.error} />
                <Text style={styles.rejectionTitle}>Product Rejected</Text>
              </View>
              <Text style={styles.rejectionReason}>
                {product.rejectionReason}
              </Text>
              <Text style={styles.rejectionHint}>
                Update the product details and save to resubmit for review.
              </Text>
            </View>
          )}

          {product.approvalStatus === "PENDING" && (
            <View style={styles.pendingBanner}>
              <Ionicons name="time" size={20} color={COLORS.secondary} />
              <Text style={styles.pendingText}>
                This product is pending admin approval. You can still edit it.
              </Text>
            </View>
          )}

          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <Ionicons
                  name="images-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.cardTitle}>Product Photos</Text>
              </View>
              <Text style={styles.cardMeta}>{images.length}/6</Text>
            </View>

            {errors.images ? (
              <Text style={styles.errorText}>{errors.images}</Text>
            ) : null}

            <View style={styles.imageGrid}>
              {images.map((uri, index) => (
                <View key={`${uri}-${index}`} style={styles.imageTile}>
                  <Image source={{ uri }} style={styles.image} />
                  {index === 0 && (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryBadgeText}>Main</Text>
                    </View>
                  )}
                  <TouchableOpacity
                    style={styles.removeImageBtn}
                    onPress={() => removeImage(uri)}
                    disabled={isBusy}
                  >
                    <Ionicons
                      name="close-circle"
                      size={22}
                      color={COLORS.error}
                    />
                  </TouchableOpacity>
                </View>
              ))}

              {images.length < 6 && (
                <TouchableOpacity
                  style={styles.addImageTile}
                  onPress={pickImages}
                  disabled={isBusy}
                >
                  <Ionicons name="add" size={28} color={COLORS.gray[500]} />
                  <Text style={styles.addImageText}>Add</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.helperText}>
              First photo will be the cover image. Add clear photos to increase
              trust.
            </Text>
          </View>
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.cardTitle}>Product Information</Text>
              </View>
            </View>

            <Input
              label="Product Name"
              placeholder="e.g., Fresh Tomatoes"
              value={form.name}
              onChangeText={(t) => updateField("name", t)}
              leftIcon="pricetag-outline"
              error={errors.name}
              editable={!isBusy}
            />

            <View style={{ marginBottom: SPACING.md }}>
              <Text style={styles.fieldLabel}>Category</Text>
              <TouchableOpacity
                style={[
                  styles.pickerBtn,
                  errors.category ? styles.pickerBtnError : undefined,
                ]}
                onPress={() => setCategoryModal(true)}
                disabled={isBusy}
              >
                <Ionicons
                  name="apps-outline"
                  size={20}
                  color={COLORS.gray[400]}
                />
                <Text
                  style={[
                    styles.pickerText,
                    !form.category && styles.pickerPlaceholder,
                  ]}
                >
                  {form.category || "Select category"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </TouchableOpacity>
              {errors.category ? (
                <Text style={styles.errorText}>{errors.category}</Text>
              ) : null}
            </View>

            <View style={{ marginBottom: SPACING.md }}>
              <Text style={styles.fieldLabel}>Product Type</Text>
              <TouchableOpacity
                style={[
                  styles.pickerBtn,
                  !form.category ? styles.pickerBtnDisabled : undefined,
                  errors.subCategory ? styles.pickerBtnError : undefined,
                ]}
                onPress={() => {
                  if (!form.category) return;
                  setSubCategoryModal(true);
                }}
                activeOpacity={form.category ? 0.7 : 1}
                disabled={isBusy || !form.category}
              >
                <Ionicons
                  name="list-outline"
                  size={20}
                  color={COLORS.gray[400]}
                />
                <Text
                  style={[
                    styles.pickerText,
                    !form.subCategory && styles.pickerPlaceholder,
                  ]}
                >
                  {form.subCategory ||
                    (form.category
                      ? "Select product type"
                      : "Select category first")}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </TouchableOpacity>
              {errors.subCategory ? (
                <Text style={styles.errorText}>{errors.subCategory}</Text>
              ) : null}
            </View>

            <Input
              label="Description"
              placeholder="Describe quality, freshness, packaging, etc."
              value={form.description}
              onChangeText={(t) => updateField("description", t)}
              multiline
              numberOfLines={4}
              style={styles.textArea}
              error={errors.description}
              editable={!isBusy}
            />
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderLeft}>
                <Ionicons
                  name="cash-outline"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.cardTitle}>Pricing & Stock</Text>
              </View>
            </View>

            <Input
              label="Price (GH₵)"
              placeholder="e.g., 15"
              value={form.price}
              onChangeText={(t) => updateField("price", currency(t))}
              keyboardType="decimal-pad"
              leftIcon="cash-outline"
              error={errors.price}
              editable={!isBusy}
            />

            <View style={{ marginBottom: SPACING.md }}>
              <Text style={styles.fieldLabel}>Unit</Text>
              <TouchableOpacity
                style={[
                  styles.pickerBtn,
                  errors.unit ? styles.pickerBtnError : undefined,
                ]}
                onPress={() => setUnitModal(true)}
                disabled={isBusy}
              >
                <Ionicons
                  name="cube-outline"
                  size={20}
                  color={COLORS.gray[400]}
                />
                <Text
                  style={[
                    styles.pickerText,
                    !form.unit && styles.pickerPlaceholder,
                  ]}
                >
                  {form.unit || "Select unit (kg, bag, bunch...)"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={COLORS.gray[400]}
                />
              </TouchableOpacity>
              {errors.unit ? (
                <Text style={styles.errorText}>{errors.unit}</Text>
              ) : null}
            </View>

            <Input
              label="Quantity Available"
              placeholder="e.g., 50"
              value={form.quantity}
              onChangeText={(t) =>
                updateField("quantity", t.replace(/[^0-9]/g, ""))
              }
              keyboardType="number-pad"
              leftIcon="layers-outline"
              error={errors.quantity}
              editable={!isBusy}
            />

            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchTitle}>Available for Sale</Text>
                <Text style={styles.switchSubtitle}>
                  Turn off if out of stock
                </Text>
              </View>
              <Switch
                value={form.isAvailable}
                onValueChange={(v) => updateField("isAvailable", v)}
                trackColor={{
                  false: COLORS.gray[200],
                  true: COLORS.primary + "55",
                }}
                thumbColor={
                  form.isAvailable ? COLORS.primary : COLORS.gray[400]
                }
                disabled={isBusy}
              />
            </View>
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <Button
            title={
              saving
                ? isUploadingImages
                  ? "Uploading Images..."
                  : "Saving..."
                : "Save Changes"
            }
            onPress={handleSave}
            loading={saving}
            disabled={isBusy}
            fullWidth
            size="lg"
            icon={
              !saving ? (
                <Ionicons name="save-outline" size={18} color={COLORS.white} />
              ) : undefined
            }
          />
        </View>
      </KeyboardAvoidingView>

      <PickerModal
        visible={categoryModal}
        title="Select Category"
        options={CATEGORIES.map((c) => ({
          label: `${c.icon}  ${c.name}`,
          value: c.name,
        }))}
        selectedValue={form.category}
        onClose={() => setCategoryModal(false)}
        onSelect={onSelectCategory}
      />

      <PickerModal
        visible={subCategoryModal}
        title={form.category ? `Select ${form.category} Type` : "Select Type"}
        options={subCategoryOptions}
        selectedValue={form.subCategory}
        onClose={() => setSubCategoryModal(false)}
        onSelect={onSelectSubCategory}
      />

      <PickerModal
        visible={unitModal}
        title="Select Unit"
        options={unitOptions}
        selectedValue={form.unit}
        onClose={() => setUnitModal(false)}
        onSelect={onSelectUnit}
      />
    </SafeAreaView>
  );
}

function PickerModal({
  visible,
  title,
  options,
  selectedValue,
  onClose,
  onSelect,
}: {
  visible: boolean;
  title: string;
  options: PickerOption[];
  selectedValue?: string;
  onClose: () => void;
  onSelect: (value: string) => void;
}) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity style={styles.modalCard} activeOpacity={1}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={COLORS.gray[500]} />
            </TouchableOpacity>
          </View>

          <FlatList
            data={options}
            keyExtractor={(item) => item.value}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const active = item.value === selectedValue;
              return (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    active ? styles.modalItemActive : undefined,
                  ]}
                  onPress={() => onSelect(item.value)}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      active ? styles.modalItemTextActive : undefined,
                    ]}
                  >
                    {item.label}
                  </Text>
                  {active ? (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={COLORS.primary}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            }}
            ItemSeparatorComponent={() => (
              <View style={styles.modalSeparator} />
            )}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const TILE = 76;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  headerGradient: { paddingBottom: SPACING.lg },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: "800",
    color: COLORS.white,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: "rgba(255,255,255,0.85)",
    marginTop: 2,
  },

  scrollContent: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg },

  rejectionBanner: {
    backgroundColor: COLORS.error + "10",
    borderWidth: 1,
    borderColor: COLORS.error + "25",
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  rejectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  rejectionTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.error,
  },
  rejectionReason: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.error,
    lineHeight: 20,
    marginBottom: SPACING.xs,
  },
  rejectionHint: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[600],
    fontStyle: "italic",
  },

  pendingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.secondary + "10",
    borderWidth: 1,
    borderColor: COLORS.secondary + "25",
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  pendingText: {
    flex: 1,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[700],
    lineHeight: 18,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },

  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  cardTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  cardMeta: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    fontWeight: "600",
  },

  imageGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  imageTile: {
    width: TILE,
    height: TILE,
    borderRadius: BORDER_RADIUS.lg,
    overflow: "hidden",
    backgroundColor: COLORS.gray[100],
  },
  image: { width: "100%", height: "100%" },
  primaryBadge: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingVertical: 2,
    alignItems: "center",
  },
  primaryBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: COLORS.white,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  removeImageBtn: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    ...SHADOWS.sm,
  },

  addImageTile: {
    width: TILE,
    height: TILE,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[100],
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: COLORS.gray[300],
    justifyContent: "center",
    alignItems: "center",
  },
  addImageText: {
    marginTop: 4,
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    fontWeight: "600",
  },

  helperText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    lineHeight: 18,
  },

  fieldLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[700],
    marginBottom: SPACING.xs,
  },
  pickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  pickerBtnDisabled: { opacity: 0.6 },
  pickerBtnError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.error + "08",
  },
  pickerText: { flex: 1, fontSize: FONTS.sizes.md, color: COLORS.gray[800] },
  pickerPlaceholder: { color: COLORS.gray[400] },

  textArea: { height: 110, textAlignVertical: "top" },

  switchRow: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[50],
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  switchTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  switchSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },

  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    ...SHADOWS.lg,
  },

  errorText: {
    marginTop: SPACING.xs,
    color: COLORS.error,
    fontSize: FONTS.sizes.sm,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
    maxHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "800",
    color: COLORS.gray[800],
  },
  modalItem: {
    paddingVertical: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalItemActive: {
    backgroundColor: COLORS.primary + "08",
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  modalItemText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    fontWeight: "600",
  },
  modalItemTextActive: { color: COLORS.primary },
  modalSeparator: { height: 1, backgroundColor: COLORS.gray[100] },
});
