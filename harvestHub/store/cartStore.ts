import {
  addToCart as addToCartApi,
  clearCartApi,
  getCart,
  removeFromCart,
  updateCartItemQuantity,
} from "@/api/cart";
import { CartItem, Product } from "@/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface CartState {
  items: CartItem[];
  isSyncing: boolean;
  isAddingToCart: boolean;
  lastSyncError: string | null;

  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;

  syncAddItem: (product: Product, quantity?: number) => Promise<void>;
  syncRemoveItem: (productId: string) => Promise<void>;
  syncUpdateQuantity: (productId: string, quantity: number) => Promise<void>;
  syncClearCart: () => Promise<void>;
  fetchCart: () => Promise<void>;

  getTotalItems: () => number;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isSyncing: false,
      isAddingToCart: false,
      lastSyncError: null,

      addItem: (product, quantity = 1) => {
        const items = get().items;
        const existingItem = items.find(
          (item) => item.product.id === product.id,
        );

        if (existingItem) {
          set({
            items: items.map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: item.quantity + quantity }
                : item,
            ),
          });
        } else {
          set({ items: [...items, { product, quantity }] });
        }
      },

      removeItem: (productId) => {
        set({
          items: get().items.filter((item) => item.product.id !== productId),
        });
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }

        set({
          items: get().items.map((item) =>
            item.product.id === productId ? { ...item, quantity } : item,
          ),
        });
      },

      clearCart: () => {
        set({ items: [] });
      },

      syncAddItem: async (product, quantity = 1) => {
        get().addItem(product, quantity);

        try {
          set({ isAddingToCart: true, lastSyncError: null });
          await addToCartApi(product.id, quantity);
        } catch (error: any) {
          const items = get().items;
          const existingItem = items.find(
            (item) => item.product.id === product.id,
          );
          if (existingItem) {
            if (existingItem.quantity <= quantity) {
              get().removeItem(product.id);
            } else {
              get().updateQuantity(
                product.id,
                existingItem.quantity - quantity,
              );
            }
          }
          set({
            lastSyncError:
              error?.response?.data?.message || "Failed to add item",
          });
          throw error;
        } finally {
          set({ isAddingToCart: false });
        }
      },

      syncRemoveItem: async (productId) => {
        const previousItems = [...get().items];

        get().removeItem(productId);

        try {
          set({ isSyncing: true, lastSyncError: null });
          await removeFromCart(productId);
        } catch (error: any) {
          set({ items: previousItems });
          set({
            lastSyncError:
              error?.response?.data?.message || "Failed to remove item",
          });
          throw error;
        } finally {
          set({ isSyncing: false });
        }
      },

      syncUpdateQuantity: async (productId, quantity) => {
        const previousItems = [...get().items];

        get().updateQuantity(productId, quantity);

        try {
          set({ isSyncing: true, lastSyncError: null });
          await updateCartItemQuantity(productId, quantity);
        } catch (error: any) {
          set({ items: previousItems });
          set({
            lastSyncError:
              error?.response?.data?.message || "Failed to update quantity",
          });
          throw error;
        } finally {
          set({ isSyncing: false });
        }
      },

      syncClearCart: async () => {
        const previousItems = [...get().items];

        get().clearCart();

        try {
          set({ isSyncing: true, lastSyncError: null });
          await clearCartApi();
        } catch (error: any) {
          set({ items: previousItems });
          set({
            lastSyncError:
              error?.response?.data?.message || "Failed to clear cart",
          });
          throw error;
        } finally {
          set({ isSyncing: false });
        }
      },

      fetchCart: async () => {
        try {
          set({ isSyncing: true, lastSyncError: null });
          const response = await getCart();

          if (response.success) {
            const cartData = response.data;

            const items: CartItem[] = cartData.items.map((item) => ({
              product: {
                id: item.product.id,
                farmerId: item.product.farmerProfile.id,
                name: item.product.name,
                description: item.product.description,
                category: item.product.category ?? "Other",
                price: item.product.price,
                unit: item.product.unit,
                quantity: item.product.quantity,
                images: item.product.images,
                isAvailable: item.product.isAvailable,
                createdAt: new Date(),
                farmer: {
                  id: item.product.farmerProfile.user.id,
                  username: item.product.farmerProfile.user.fullName,
                  phone: "",
                  fullName: item.product.farmerProfile.user.fullName,
                  role: "farmer" as const,
                  avatar: item.product.farmerProfile.user.avatar ?? undefined,
                  createdAt: new Date(),
                  farmName: item.product.farmerProfile.farmName,
                  location: item.product.farmerProfile.location,
                  region: item.product.farmerProfile.region,
                  verificationStatus:
                    item.product.farmerProfile.verificationStatus === "VERIFIED"
                      ? "verified"
                      : "pending",
                  rating: item.product.farmerProfile.rating,
                  totalSales: item.product.farmerProfile.totalSales,
                },
              } as Product,
              quantity: item.quantity,
            }));

            set({ items });
          }
        } catch (error: any) {
          set({
            lastSyncError:
              error?.response?.data?.message || "Failed to fetch cart",
          });
        } finally {
          set({ isSyncing: false });
        }
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getTotalPrice: () => {
        return get().items.reduce(
          (total, item) => total + item.product.price * item.quantity,
          0,
        );
      },
    }),
    {
      name: "cart-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        items: state.items,
      }),
    },
  ),
);
