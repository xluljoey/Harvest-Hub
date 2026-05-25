import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  getRiderProfile,
  RiderProfileData,
  toggleRiderAvailability,
} from "@/api/auth";
import { Delivery, DeliveryStatus, RiderAvailability } from "@/types";
import { useAuthStore } from "./authStore";

export interface RiderStats {
  totalDeliveries: number;
  completedDeliveries: number;
  cancelledDeliveries: number;
  averageRating: number;
  totalRatings: number;
  completionRate: number;
  averageDeliveryTime: number;
  onTimeRate: number;
  totalEarnings: number;
}

export interface RiderProfileFlat {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  phone: string;
  avatar: string | null;
  role: string;
  accountStatus: string;
  suspensionReason: string | null;
  suspendedAt: string | null;
  createdAt: string;

  profileId: string;
  region: string;
  city: string;
  location: string;
  vehicleType: string;
  vehiclePlateNumber: string | null;
  vehicleImage: string | null;
  idNumber: string;
  idDocument: string | null;
  driversLicenseNo: string | null;
  driversLicense: string | null;

  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED" | "UNVERIFIED";
  rejectionReason: string | null;
  rejectedAt: string | null;

  availability: RiderAvailability;
  isAvailable: boolean;

  rating: number;
  totalDeliveries: number;
  totalEarnings: number;
}

function mapProfileData(data: RiderProfileData): RiderProfileFlat {
  return {
    id: data.id,
    username: data.username,
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    avatar: data.avatar,
    role: data.role,
    accountStatus: data.accountStatus,
    suspensionReason: data.suspensionReason,
    suspendedAt: data.suspendedAt,
    createdAt: data.createdAt,

    profileId: data.riderProfile.id,
    region: data.riderProfile.region,
    city: data.riderProfile.city,
    location: data.riderProfile.location,
    vehicleType: data.riderProfile.vehicleType,
    vehiclePlateNumber: data.riderProfile.vehiclePlateNumber,
    vehicleImage: data.riderProfile.vehicleImage,
    idNumber: data.riderProfile.idNumber,
    idDocument: data.riderProfile.idDocument,
    driversLicenseNo: data.riderProfile.driversLicenseNo,
    driversLicense: data.riderProfile.driversLicense,

    verificationStatus: data.riderProfile.verificationStatus,
    rejectionReason: data.riderProfile.rejectionReason,
    rejectedAt: data.riderProfile.rejectedAt,

    availability:
      data.riderProfile.availability.toLowerCase() as RiderAvailability,
    isAvailable: data.riderProfile.isAvailable,

    rating: data.riderProfile.rating,
    totalDeliveries: data.riderProfile.totalDeliveries,
    totalEarnings: data.riderProfile.totalEarnings,
  };
}

interface RiderStore {
  profile: RiderProfileFlat | null;

  availability: RiderAvailability;
  isOnline: boolean;
  availableDeliveries: Delivery[];
  activeDelivery: Delivery | null;
  completedDeliveries: Delivery[];
  cancelledDeliveries: Delivery[];

  stats: RiderStats;

  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;

  fetchProfile: () => Promise<void>;
  clearProfile: () => void;

  toggleOnline: () => Promise<void>;

  fetchAvailableDeliveries: () => Promise<void>;
  setActiveDelivery: (delivery: Delivery | null) => void;
  acceptDelivery: (deliveryId: string) => Promise<boolean>;
  declineDelivery: (deliveryId: string) => void;
  updateDeliveryStatus: (
    deliveryId: string,
    status: DeliveryStatus,
    extras?: {
      note?: string;
      photo?: string;
      cancellationReason?: string;
    }
  ) => Promise<boolean>;
  startPickup: (deliveryId: string) => Promise<boolean>;
  confirmPickup: (deliveryId: string) => Promise<boolean>;
  startDelivery: (deliveryId: string) => Promise<boolean>;
  completeDelivery: (
    deliveryId: string,
    proof?: { photo?: string; note?: string }
  ) => Promise<boolean>;
  cancelDelivery: (deliveryId: string, reason: string) => Promise<boolean>;

  refresh: () => Promise<void>;
  reset: () => void;
}

const initialStats: RiderStats = {
  totalDeliveries: 0,
  completedDeliveries: 0,
  cancelledDeliveries: 0,
  averageRating: 0,
  totalRatings: 0,
  completionRate: 0,
  averageDeliveryTime: 0,
  onTimeRate: 0,
  totalEarnings: 0,
};

export const useRiderStore = create<RiderStore>()(
  persist(
    (set, get) => ({
      profile: null,
      availability: "offline",
      isOnline: false,
      availableDeliveries: [],
      activeDelivery: null,
      completedDeliveries: [],
      cancelledDeliveries: [],
      stats: initialStats,
      isLoading: false,
      isRefreshing: false,
      error: null,

      fetchProfile: async () => {
        const { token, isAuthenticated } = useAuthStore.getState();
        if (!token || !isAuthenticated) return;
        const currentProfile = get().profile;
        if (!currentProfile) {
          set({ isLoading: true });
        }
        set({ error: null });

        try {
          const data = await getRiderProfile();
          const profile = mapProfileData(data);

          set({
            profile,
            isOnline:
              profile.accountStatus === "SUSPENDED"
                ? false
                : profile.isAvailable,
            availability:
              profile.accountStatus === "SUSPENDED"
                ? "offline"
                : profile.availability,
            stats: {
              ...get().stats,
              totalDeliveries: profile.totalDeliveries,
              averageRating: profile.rating,
              totalEarnings: profile.totalEarnings,
            },
            isLoading: false,
          });
        } catch (error: any) {
          const status = error?.response?.status;
          const responseData = error?.response?.data;

          if (
            status === 403 &&
            responseData?.errors?.accountStatus === "SUSPENDED"
          ) {
            const existingProfile = get().profile;
            if (existingProfile) {
              set({
                profile: {
                  ...existingProfile,
                  accountStatus: "SUSPENDED",
                  suspensionReason:
                    responseData?.message || "Your account has been suspended.",
                },
                isOnline: false,
                availability: "offline",
                isLoading: false,
                error: null,
              });
            } else {
              set({
                isLoading: false,
                isOnline: false,
                availability: "offline",
                error:
                  responseData?.message || "Your account has been suspended.",
              });
            }
            return;
          }

          if (status !== 401) {
            console.warn("Failed to fetch rider profile:", error?.message);
          }
          set({
            isLoading: false,
            error: responseData?.message || "Failed to load profile",
          });
        }
      },

      clearProfile: () => {
        set({
          profile: null,
          availability: "offline",
          isOnline: false,
          availableDeliveries: [],
          activeDelivery: null,
          completedDeliveries: [],
          cancelledDeliveries: [],
          stats: initialStats,
          isLoading: false,
          isRefreshing: false,
          error: null,
        });
      },

      toggleOnline: async () => {
        const { profile } = get();
        const { token, isAuthenticated } = useAuthStore.getState();

        if (!token || !isAuthenticated || !profile) return;
        if (profile.verificationStatus !== "VERIFIED" && !get().isOnline) {
          set({ error: "Your account must be verified to go online" });
          return;
        }

        if (profile.accountStatus === "SUSPENDED") {
          set({ error: "Your account is suspended" });
          return;
        }

        const previousOnline = get().isOnline;

        set({
          isOnline: !previousOnline,
          availability: !previousOnline ? "online" : "offline",
        });

        try {
          const result = await toggleRiderAvailability();
          set({
            isOnline: result.isAvailable,
            availability:
              result.availability.toLowerCase() as RiderAvailability,
          });

          if (result.isAvailable) {
            get().fetchAvailableDeliveries();
          } else {
            set({ availableDeliveries: [] });
          }
        } catch (error: any) {
          set({
            isOnline: previousOnline,
            availability: previousOnline ? "online" : "offline",
            error:
              error?.response?.data?.message || "Failed to update availability",
          });
        }
      },

      fetchAvailableDeliveries: async () => {
        const { profile } = get();
        if (!profile || profile.verificationStatus !== "VERIFIED") {
          set({ availableDeliveries: [] });
          return;
        }

        set({ isLoading: true });
        try {
          await new Promise((r) => setTimeout(r, 500));
          set({ availableDeliveries: [] });
        } catch (error) {
          console.warn("Error fetching deliveries:", error);
        } finally {
          set({ isLoading: false });
        }
      },

      setActiveDelivery: (delivery) => {
        set({
          activeDelivery: delivery,
          availability: delivery ? "busy" : "online",
        });
      },

      acceptDelivery: async (deliveryId) => {
        const { availableDeliveries } = get();
        const delivery = availableDeliveries.find((d) => d.id === deliveryId);
        if (!delivery) return false;

        set({ isLoading: true });
        try {
          await new Promise((r) => setTimeout(r, 800));

          const acceptedDelivery: Delivery = {
            ...delivery,
            status: "ACCEPTED",
            acceptedAt: new Date(),
          };

          set({
            activeDelivery: acceptedDelivery,
            availableDeliveries: availableDeliveries.filter(
              (d) => d.id !== deliveryId
            ),
            availability: "busy",
          });

          return true;
        } catch (error) {
          console.error("Error accepting delivery:", error);
          return false;
        } finally {
          set({ isLoading: false });
        }
      },

      declineDelivery: (deliveryId) => {
        const { availableDeliveries } = get();
        set({
          availableDeliveries: availableDeliveries.filter(
            (d) => d.id !== deliveryId
          ),
        });
      },

      updateDeliveryStatus: async (deliveryId, status, extras) => {
        const { activeDelivery } = get();
        if (!activeDelivery || activeDelivery.id !== deliveryId) return false;

        set({ isLoading: true });
        try {
          await new Promise((r) => setTimeout(r, 500));

          const now = new Date();
          const updates: Partial<Delivery> = { status };

          switch (status) {
            case "PICKED_UP":
              updates.pickedUpAt = now;
              break;
            case "DELIVERED":
              updates.deliveredAt = now;
              if (extras?.photo) updates.deliveryPhoto = extras.photo;
              if (extras?.note) updates.deliveryNote = extras.note;
              break;
            case "CANCELLED":
              updates.cancelledAt = now;
              if (extras?.cancellationReason) {
                updates.cancellationReason = extras.cancellationReason;
              }
              break;
          }

          set({
            activeDelivery: { ...activeDelivery, ...updates },
          });

          return true;
        } catch (error) {
          console.error("Error updating delivery status:", error);
          return false;
        } finally {
          set({ isLoading: false });
        }
      },

      startPickup: async (deliveryId) => {
        return get().updateDeliveryStatus(deliveryId, "PICKING_UP");
      },

      confirmPickup: async (deliveryId) => {
        return get().updateDeliveryStatus(deliveryId, "PICKED_UP");
      },

      startDelivery: async (deliveryId) => {
        return get().updateDeliveryStatus(deliveryId, "IN_TRANSIT");
      },

      completeDelivery: async (deliveryId, proof) => {
        const { activeDelivery, completedDeliveries } = get();
        if (!activeDelivery || activeDelivery.id !== deliveryId) return false;

        const success = await get().updateDeliveryStatus(
          deliveryId,
          "DELIVERED",
          proof
        );

        if (success) {
          set({
            activeDelivery: null,
            completedDeliveries: [
              {
                ...activeDelivery,
                status: "DELIVERED",
                deliveredAt: new Date(),
              },
              ...completedDeliveries,
            ],
            availability: "online",
          });
        }

        return success;
      },

      cancelDelivery: async (deliveryId, reason) => {
        const { activeDelivery, cancelledDeliveries } = get();
        if (!activeDelivery || activeDelivery.id !== deliveryId) return false;

        const success = await get().updateDeliveryStatus(
          deliveryId,
          "CANCELLED",
          { cancellationReason: reason }
        );

        if (success) {
          set({
            activeDelivery: null,
            cancelledDeliveries: [
              {
                ...activeDelivery,
                status: "CANCELLED",
                cancelledAt: new Date(),
                cancellationReason: reason,
              },
              ...cancelledDeliveries,
            ],
            availability: "online",
          });
        }

        return success;
      },

      refresh: async () => {
        const { token, isAuthenticated } = useAuthStore.getState();
        if (!token || !isAuthenticated) return;

        set({ isRefreshing: true });
        try {
          const data = await getRiderProfile();
          const profile = mapProfileData(data);

          set({
            profile,
            isOnline:
              profile.accountStatus === "SUSPENDED"
                ? false
                : profile.isAvailable,
            availability:
              profile.accountStatus === "SUSPENDED"
                ? "offline"
                : profile.availability,
            stats: {
              ...get().stats,
              totalDeliveries: profile.totalDeliveries,
              averageRating: profile.rating,
              totalEarnings: profile.totalEarnings,
            },
            error: null,
          });

          if (
            profile.isAvailable &&
            profile.verificationStatus === "VERIFIED" &&
            profile.accountStatus !== "SUSPENDED"
          ) {
            await get().fetchAvailableDeliveries();
          }
        } catch (error: any) {
          const status = error?.response?.status;
          const responseData = error?.response?.data;

          if (
            status === 403 &&
            responseData?.errors?.accountStatus === "SUSPENDED"
          ) {
            const existingProfile = get().profile;
            if (existingProfile) {
              set({
                profile: {
                  ...existingProfile,
                  accountStatus: "SUSPENDED",
                  suspensionReason:
                    responseData?.message || "Your account has been suspended.",
                },
                isOnline: false,
                availability: "offline",
              });
            }
            return;
          }

          if (status !== 401) {
            console.warn("Refresh error:", error?.message);
          }
        } finally {
          set({ isRefreshing: false });
        }
      },

      reset: () => {
        set({
          profile: null,
          availability: "offline",
          isOnline: false,
          availableDeliveries: [],
          activeDelivery: null,
          completedDeliveries: [],
          cancelledDeliveries: [],
          stats: initialStats,
          isLoading: false,
          isRefreshing: false,
          error: null,
        });
      },
    }),
    {
      name: "rider-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        profile: state.profile,
        completedDeliveries: state.completedDeliveries.slice(0, 50),
        cancelledDeliveries: state.cancelledDeliveries.slice(0, 20),
        stats: state.stats,
      }),
    }
  )
);

export const useRiderIsOnline = () => useRiderStore((s) => s.isOnline);
export const useRiderHasActiveDelivery = () =>
  useRiderStore((s) => s.activeDelivery !== null);
export const useRiderIsVerified = () =>
  useRiderStore((s) => s.profile?.verificationStatus === "VERIFIED");
