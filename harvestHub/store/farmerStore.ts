
import { FarmerProfile, farmerApi } from "@/api/farmer";
import { create } from "zustand";

interface FarmerState {
  profile: FarmerProfile | null;
  isLoading: boolean;
  error: string | null;

  fetchProfile: () => Promise<void>;
  clearProfile: () => void;

  isVerified: () => boolean;
  verificationStatus: () => string;
}

export const useFarmerStore = create<FarmerState>()((set, get) => ({
  profile: null,
  isLoading: false,
  error: null,

  fetchProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await farmerApi.getMyProfile();
      set({ profile: data, isLoading: false });
    } catch (error: any) {
      const message =
        error.response?.data?.message || "Failed to fetch profile";
      console.error("Farmer profile error:", message);
      set({ error: message, isLoading: false });
    }
  },

  clearProfile: () => set({ profile: null, error: null }),

  isVerified: () => {
    return get().profile?.verificationStatus === "VERIFIED";
  },

  verificationStatus: () => {
    return get().profile?.verificationStatus || "PENDING";
  },
}));
