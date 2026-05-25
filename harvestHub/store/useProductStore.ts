import productService, {
  CreateProductPayload,
  ProductResponse,
  UpdateProductPayload,
} from "@/services/product.service";
import { create } from "zustand";

interface ProductState {
  myProducts: ProductResponse[];
  selectedProduct: ProductResponse | null;

  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isTogglingAvailability: string | null;
  isUploadingImages: boolean;

  error: string | null;

  currentPage: number;
  totalPages: number;
  totalProducts: number;

  fetchMyProducts: (page?: number) => Promise<void>;
  fetchProductById: (productId: string) => Promise<void>;
  createProduct: (payload: CreateProductPayload) => Promise<ProductResponse>;
  uploadImages: (imageUris: string[]) => Promise<string[]>;
  updateProduct: (
    productId: string,
    payload: UpdateProductPayload
  ) => Promise<void>;
  toggleAvailability: (productId: string) => Promise<void>;
  resubmitProduct: (
    productId: string,
    payload: { name?: string; description?: string; images?: string[] }
  ) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  clearError: () => void;
  clearSelectedProduct: () => void;
  reset: () => void;
}

const initialState = {
  myProducts: [],
  selectedProduct: null,
  isLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  isTogglingAvailability: null,
  isUploadingImages: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
  totalProducts: 0,
};

export const useProductStore = create<ProductState>((set, get) => ({
  ...initialState,

  fetchMyProducts: async (page = 1) => {
    set({ isLoading: true, error: null });
    try {
      const response = await productService.getMyProducts({
        page,
        limit: 20,
      });

      const data = response.data;
      const pagination = response.pagination;

      if (pagination) {
        set({
          myProducts: page === 1 ? data : [...get().myProducts, ...data],
          currentPage: pagination.page,
          totalPages: pagination.totalPages,
          totalProducts: pagination.total,
          isLoading: false,
        });
      } else if (Array.isArray(data)) {
        set({
          myProducts: data,
          totalProducts: data.length,
          totalPages: 1,
          currentPage: 1,
          isLoading: false,
        });
      }
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to fetch products";
      set({ error: message, isLoading: false });
    }
  },

  fetchProductById: async (productId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await productService.getMyProductById(productId);
      set({ selectedProduct: response.data, isLoading: false });
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to fetch product";
      set({ error: message, isLoading: false });
    }
  },

  uploadImages: async (imageUris: string[]) => {
    set({ isUploadingImages: true, error: null });
    try {
      const urls = await productService.uploadProductImages(imageUris);
      set({ isUploadingImages: false });
      return urls;
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to upload images";
      set({ error: message, isUploadingImages: false });
      throw new Error(message);
    }
  },

  createProduct: async (payload: CreateProductPayload) => {
    set({ isCreating: true, error: null });
    try {
      const response = await productService.createProduct(payload);
      const newProduct = response.data;

      set((state) => ({
        myProducts: [newProduct, ...state.myProducts],
        totalProducts: state.totalProducts + 1,
        isCreating: false,
      }));

      return newProduct;
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to create product";
      set({ error: message, isCreating: false });
      throw new Error(message);
    }
  },
  updateProduct: async (productId: string, payload: UpdateProductPayload) => {
    set({ isUpdating: true, error: null });
    try {
      const response = await productService.updateProduct(productId, payload);
      const updated = response.data;

      set((state) => ({
        myProducts: state.myProducts.map((p) =>
          p.id === productId ? updated : p
        ),
        selectedProduct:
          state.selectedProduct?.id === productId
            ? updated
            : state.selectedProduct,
        isUpdating: false,
      }));
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to update product";
      set({ error: message, isUpdating: false });
      throw new Error(message);
    }
  },

  toggleAvailability: async (productId: string) => {
    set({ isTogglingAvailability: productId, error: null });
    try {
      const response = await productService.toggleAvailability(productId);
      const updated = response.data;

      set((state) => ({
        myProducts: state.myProducts.map((p) =>
          p.id === productId ? updated : p
        ),
        isTogglingAvailability: null,
      }));
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to toggle availability";
      set({ error: message, isTogglingAvailability: null });
    }
  },

  resubmitProduct: async (productId, payload) => {
    set({ isUpdating: true, error: null });
    try {
      const response = await productService.resubmitProduct(productId, payload);
      const updated = response.data;

      set((state) => ({
        myProducts: state.myProducts.map((p) =>
          p.id === productId ? updated : p
        ),
        selectedProduct:
          state.selectedProduct?.id === productId
            ? updated
            : state.selectedProduct,
        isUpdating: false,
      }));
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to resubmit product";
      set({ error: message, isUpdating: false });
      throw new Error(message);
    }
  },

  deleteProduct: async (productId: string) => {
    set({ isDeleting: true, error: null });
    try {
      await productService.deleteProduct(productId);

      set((state) => ({
        myProducts: state.myProducts.filter((p) => p.id !== productId),
        totalProducts: state.totalProducts - 1,
        selectedProduct:
          state.selectedProduct?.id === productId
            ? null
            : state.selectedProduct,
        isDeleting: false,
      }));
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "Failed to delete product";
      set({ error: message, isDeleting: false });
      throw new Error(message);
    }
  },

  clearError: () => set({ error: null }),
  clearSelectedProduct: () => set({ selectedProduct: null }),
  reset: () => set(initialState),
}));
