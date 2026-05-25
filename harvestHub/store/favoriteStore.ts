import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type FavoriteProduct = {
  id: string;
  name: string;
  price: number;
  unit: string;
  category: string | null;
  images: string[];
  quantity: number;
  isAvailable: boolean;
  description: string;
  farmerProfile: {
    id: string;
    farmName: string;
    location: string;
    region: string;
    rating: number;
    verificationStatus: string;
    user: {
      id: string;
      fullName: string;
      avatar: string | null;
    };
  };
  addedAt: number;
};

interface FavoritesState {
  favorites: FavoriteProduct[];
  addFavorite: (product: Omit<FavoriteProduct, "addedAt">) => void;
  removeFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  toggleFavorite: (product: Omit<FavoriteProduct, "addedAt">) => boolean;
  clearFavorites: () => void;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favorites: [],

      addFavorite: (product) => {
        const exists = get().favorites.some((f) => f.id === product.id);
        if (!exists) {
          set((state) => ({
            favorites: [
              { ...product, addedAt: Date.now() },
              ...state.favorites,
            ],
          }));
        }
      },

      removeFavorite: (productId) => {
        set((state) => ({
          favorites: state.favorites.filter((f) => f.id !== productId),
        }));
      },

      isFavorite: (productId) => {
        return get().favorites.some((f) => f.id === productId);
      },

      toggleFavorite: (product) => {
        const exists = get().favorites.some((f) => f.id === product.id);
        if (exists) {
          set((state) => ({
            favorites: state.favorites.filter((f) => f.id !== product.id),
          }));
          return false;
        } else {
          set((state) => ({
            favorites: [
              { ...product, addedAt: Date.now() },
              ...state.favorites,
            ],
          }));
          return true;
        }
      },

      clearFavorites: () => set({ favorites: [] }),
    }),
    {
      name: "favorites-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
