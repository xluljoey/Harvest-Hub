import {
  addAddress,
  AddressDTO,
  deleteAddress as deleteAddressApi,
  getAddresses,
  setDefaultAddress as setDefaultApi,
  updateAddress as updateAddressApi,
} from "@/api/addresses";
import {
  BORDER_RADIUS,
  COLORS,
  FONTS,
  SHADOWS,
  SPACING,
} from "@/constants/theme";
import { GhanaRegion } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

const humanizeEnum = (value?: string | null) => {
  if (!value) return "";
  return value
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

type AddressForm = {
  label: string;
  fullAddress: string;
  region: GhanaRegion | null;
  city: string;
  phone: string;
  isDefault: boolean;
};

const emptyForm: AddressForm = {
  label: "",
  fullAddress: "",
  region: null,
  city: "",
  phone: "",
  isDefault: false,
};

export default function AddressesScreen() {
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [loading, setLoading] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressForm>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);

  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const modalTitle = editingId ? "Edit Address" : "Add Address";

  const sortedAddresses = useMemo(() => {
    return [...addresses].sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault),
    );
  }, [addresses]);

  const GHANA_REGIONS: { value: GhanaRegion; label: string }[] = [
    { value: "GREATER_ACCRA", label: "Greater Accra" },
    { value: "ASHANTI", label: "Ashanti" },
    { value: "WESTERN", label: "Western" },
    { value: "EASTERN", label: "Eastern" },
    { value: "CENTRAL", label: "Central" },
    { value: "VOLTA", label: "Volta" },
    { value: "NORTHERN", label: "Northern" },
    { value: "UPPER_EAST", label: "Upper East" },
    { value: "UPPER_WEST", label: "Upper West" },
    { value: "BRONG_AHAFO", label: "Brong-Ahafo" },
    { value: "WESTERN_NORTH", label: "Western North" },
    { value: "AHAFO", label: "Ahafo" },
    { value: "BONO_EAST", label: "Bono East" },
    { value: "OTI", label: "Oti" },
    { value: "NORTH_EAST", label: "North East" },
    { value: "SAVANNAH", label: "Savannah" },
  ];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAddresses();
      setAddresses(list);
    } catch (e: any) {
      console.log("Load addresses error:", e?.response?.data || e?.message);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to load addresses",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (addr: AddressDTO) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label ?? "",
      fullAddress: addr.fullAddress ?? "",
      city: addr.city ?? "",
      region: (addr.region as GhanaRegion) ?? null,
      phone: addr.phone ?? "",
      isDefault: !!addr.isDefault,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const validateForm = () => {
    if (!form.label.trim()) return "Label is required";
    if (!form.fullAddress.trim()) return "Full address is required";
    if (!form.city.trim()) return "City is required";
    if (!form.region) return "Region is required";
    return null;
  };

  const handleSave = async () => {
    if (isSaving) return;

    const err = validateForm();
    if (err) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: err,
      });
      return;
    }

    if (!form.region) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: "Region is required",
      });
      return;
    }

    const payload = {
      label: form.label.trim(),
      fullAddress: form.fullAddress.trim(),
      city: form.city.trim(),
      region: form.region,
      phone: form.phone.trim() || undefined,
      isDefault: form.isDefault,
    };
    setIsSaving(true);

    try {
      if (editingId) {
        await updateAddressApi(editingId, payload);
      } else {
        await addAddress(payload);
      }

      closeModal();
      await load();
      Toast.show({
        type: "success",
        text1: "Success",
        text2: editingId
          ? "Address updated successfully"
          : "Address added successfully",
      });
    } catch (e: any) {
      console.log("Save address error:", e?.response?.data || e?.message);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: e?.response?.data?.message || "Failed to save address",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);

      Toast.show({
        type: "info",
        text1: "Confirm Deletion",
        text2: "Tap delete again to remove this address",
      });

      setTimeout(() => {
        setConfirmDeleteId(null);
      }, 3000);

      return;
    }

    try {
      await deleteAddressApi(id);

      Toast.show({
        type: "success",
        text1: "Deleted",
        text2: "Address deleted successfully",
      });

      setConfirmDeleteId(null);
      await load();
    } catch (e: any) {
      console.log("Delete address error:", e?.response?.data || e?.message);

      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to delete address",
      });
    }
  };
  const handleSetDefault = async (id: string) => {
    if (settingDefaultId) return;

    setSettingDefaultId(id);

    try {
      const updatedList = await setDefaultApi(id);
      setAddresses(updatedList);
      Toast.show({
        type: "success",
        text1: "updated",
        text2: "Dafault setting updated successfully",
      });
    } catch (e: any) {
      console.log("Set default error:", e?.response?.data || e?.message);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to set default address",
      });
    } finally {
      setSettingDefaultId(null);
    }
  };

  function RegionPicker({
    value,
    onChange,
  }: {
    value: GhanaRegion | null;
    onChange: (v: GhanaRegion) => void;
  }) {
    const [open, setOpen] = useState(false);

    const selectedLabel = value
      ? GHANA_REGIONS.find((r) => r.value === value)?.label
      : "Select Region";

    return (
      <>
        <TouchableOpacity
          style={styles.modalInput}
          onPress={() => setOpen(true)}
          activeOpacity={0.7}
        >
          <Text style={{ color: value ? COLORS.gray[800] : COLORS.gray[400] }}>
            {selectedLabel}
          </Text>
        </TouchableOpacity>

        <Modal
          visible={open}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Ionicons name="close" size={24} color={COLORS.gray[800]} />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Select Region</Text>
              <View style={{ width: 40 }} />
            </View>

            <FlatList
              data={GHANA_REGIONS}
              keyExtractor={(i) => i.value}
              contentContainerStyle={{ padding: SPACING.lg }}
              renderItem={({ item }) => {
                const selected = item.value === value;
                return (
                  <TouchableOpacity
                    style={{
                      backgroundColor: COLORS.white,
                      padding: SPACING.md,
                      borderRadius: BORDER_RADIUS.lg,
                      marginBottom: SPACING.sm,
                      borderWidth: 1,
                      borderColor: selected ? COLORS.primary : COLORS.gray[200],
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                  >
                    <Text
                      style={{
                        color: COLORS.gray[800],
                        fontWeight: selected ? "700" : "500",
                      }}
                    >
                      {item.label}
                    </Text>
                    {selected && (
                      <Ionicons
                        name="checkmark"
                        size={20}
                        color={COLORS.primary}
                      />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </SafeAreaView>
        </Modal>
      </>
    );
  }

  const renderAddress = ({ item }: { item: AddressDTO }) => (
    <View style={styles.addressCard}>
      <View style={styles.addressHeader}>
        <View style={styles.labelRow}>
          <Ionicons
            name={item.label?.toLowerCase() === "home" ? "home" : "business"}
            size={20}
            color={COLORS.primary}
          />
          <Text style={styles.addressLabel}>{item.label}</Text>
          {item.isDefault && (
            <View style={styles.defaultBadge}>
              <Text style={styles.defaultText}>Default</Text>
            </View>
          )}
        </View>

        <TouchableOpacity onPress={() => handleDelete(item.id)}>
          <Ionicons
            name={
              confirmDeleteId === item.id ? "warning-outline" : "trash-outline"
            }
            size={20}
            color={COLORS.error}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.addressText}>{item.fullAddress}</Text>
      <Text style={styles.addressRegion}>
        {item.city}, {humanizeEnum(item.region)}
      </Text>

      {!!item.phone && <Text style={styles.addressPhone}>{item.phone}</Text>}

      <View style={styles.addressActions}>
        {!item.isDefault && (
          <TouchableOpacity
            style={[
              styles.setDefaultBtn,
              settingDefaultId === item.id && { opacity: 0.6 },
            ]}
            onPress={() => handleSetDefault(item.id)}
            disabled={settingDefaultId !== null}
            activeOpacity={0.7}
          >
            {settingDefaultId === item.id ? (
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.setDefaultText}>Setting...</Text>
              </View>
            ) : (
              <Text style={styles.setDefaultText}>Set as Default</Text>
            )}
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.editAddressBtn}
          onPress={() => openEditModal(item)}
        >
          <Ionicons name="pencil" size={16} color={COLORS.primary} />
          <Text style={styles.editAddressText}>Edit</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.gray[800]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Delivery Addresses</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
          <Ionicons name="add" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={sortedAddresses}
        keyExtractor={(item) => item.id}
        renderItem={renderAddress}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshing={loading}
        onRefresh={load}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons
              name="location-outline"
              size={64}
              color={COLORS.gray[300]}
            />
            <Text style={styles.emptyTitle}>No addresses yet</Text>
            <Text style={styles.emptySubtitle}>
              Add a delivery address to get started
            </Text>
          </View>
        }
      />

      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeModal} disabled={isSaving}>
              <Ionicons
                name="close"
                size={24}
                color={isSaving ? COLORS.gray[400] : COLORS.gray[800]}
              />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>{modalTitle}</Text>

            <TouchableOpacity
              onPress={handleSave}
              disabled={isSaving}
              style={[
                styles.modalSaveBtn,
                isSaving && styles.modalSaveBtnDisabled,
              ]}
            >
              {isSaving ? (
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.modalSaveText}>Saving...</Text>
                </View>
              ) : (
                <Text style={styles.modalSaveText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {[
              { label: "Label (e.g. Home, Office)", key: "label" },
              { label: "Full Address", key: "fullAddress" },
              { label: "City", key: "city" },
              {
                label: "Phone (optional)",
                key: "phone",
                keyboard: "phone-pad",
              },
            ].map((field) => (
              <View key={field.key} style={styles.modalInputGroup}>
                <Text style={styles.modalInputLabel}>{field.label}</Text>
                <TextInput
                  style={styles.modalInput}
                  value={(form as any)[field.key]}
                  onChangeText={(text) =>
                    setForm((p) => ({ ...p, [field.key]: text }))
                  }
                  placeholder={field.label}
                  placeholderTextColor={COLORS.gray[400]}
                  keyboardType={(field.keyboard as any) || "default"}
                />
              </View>
            ))}

            <View style={styles.modalInputGroup}>
              <Text style={styles.modalInputLabel}>Region</Text>
              <RegionPicker
                value={form.region}
                onChange={(v) => setForm((p) => ({ ...p, region: v }))}
              />
            </View>

            <View style={styles.defaultToggleRow}>
              <View>
                <Text style={styles.modalInputLabel}>Default Address</Text>
                <Text style={styles.defaultToggleHint}>
                  If enabled, this address will be used by default.
                </Text>
              </View>

              <Switch
                value={form.isDefault}
                onValueChange={(v) => setForm((p) => ({ ...p, isDefault: v }))}
                trackColor={{
                  false: COLORS.gray[200],
                  true: COLORS.primary + "50",
                }}
                thumbColor={form.isDefault ? COLORS.primary : COLORS.gray[400]}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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

  modalSaveBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modalSaveBtnDisabled: {
    opacity: 0.6,
  },

  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: { padding: SPACING.lg },

  addressCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  addressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.sm,
  },
  labelRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  addressLabel: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.gray[800],
  },
  defaultBadge: {
    backgroundColor: COLORS.primary + "15",
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
  },
  defaultText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: "600",
    color: COLORS.primary,
  },
  addressText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[700],
    lineHeight: 22,
  },
  addressRegion: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 4,
  },
  addressPhone: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray[500],
    marginTop: 2,
  },
  addressActions: {
    flexDirection: "row",
    marginTop: SPACING.md,
    gap: SPACING.md,
  },
  setDefaultBtn: {
    backgroundColor: COLORS.primary + "10",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  setDefaultText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "500",
    color: COLORS.primary,
  },
  editAddressBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  editAddressText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "500",
    color: COLORS.primary,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: SPACING.xxl * 2,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "600",
    color: COLORS.gray[600],
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[400],
    marginTop: SPACING.xs,
  },

  modalContainer: { flex: 1, backgroundColor: COLORS.background },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: "700",
    color: COLORS.gray[800],
  },
  modalSaveText: {
    fontSize: FONTS.sizes.md,
    fontWeight: "600",
    color: COLORS.primary,
  },
  modalContent: { padding: SPACING.lg },
  modalInputGroup: { marginBottom: SPACING.md },
  modalInputLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: "500",
    color: COLORS.gray[700],
    marginBottom: SPACING.xs,
  },
  modalInput: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray[800],
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  defaultToggleRow: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  defaultToggleHint: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray[500],
    marginTop: 4,
    maxWidth: 240,
  },
});
