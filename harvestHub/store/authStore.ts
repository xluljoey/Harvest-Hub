import { AuthUser } from "@/api/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  hasHydrated: boolean;
  setHasHydrated: (v: boolean) => void;

  login: (user: AuthUser, token: string) => void;
  logout: () => void;
  updateUser: (user: Partial<AuthUser>) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      hasHydrated: false,
      setHasHydrated: (v) => set({ hasHydrated: v }),

      login: (user, token) => {
        import("@/store/farmerStore").then(({ useFarmerStore }) => {
          useFarmerStore.getState().clearProfile();
        });

        set({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
        });
      },

      logout: () => {
        import("@/store/farmerStore").then(({ useFarmerStore }) => {
          useFarmerStore.getState().clearProfile();
        });

        import("@/store/notificationsStore").then(
          ({ useNotificationsStore }) => {
            useNotificationsStore.setState({
              notifications: [],
              unreadCount: 0,
            });
          },
        );

        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
      },

      updateUser: (userData) => {
        const currentUser = get().user;
        if (currentUser) set({ user: { ...currentUser, ...userData } });
      },

      setLoading: (loading) => set({ isLoading: loading }),
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
