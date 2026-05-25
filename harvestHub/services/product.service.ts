import apiClient from "@/api/clients";

export interface CreateProductPayload {
  name: string;
  description: string;
  category: string;
  subCategory: string;
  price: number;
  unit: string;
  quantity: number;
  images: string[];
}

export interface UpdateProductPayload {
  name?: string;
  description?: string;
  category: string;
  subCategory: string;
  price?: number;
  unit?: string;
  quantity?: number;
  images?: string[];
  isAvailable?: boolean;
}

export interface ProductResponse {
  id: string;
  farmerProfileId: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  quantity: number;
  images: string[];
  isAvailable: boolean;
  category: string;
  subCategory: string;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  rejectedAt: string | null;
  resubmittedAt: string | null;
  approvedAt: string | null;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
  farmerProfile?: {
    farmName: string;
    location: string;
    region: string;
    rating?: number;
    user?: {
      id: string;
      fullName: string;
      avatar: string | null;
    };
  };
  _count?: {
    orderItems: number;
  };
}

interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

interface ApiPaginatedResponse<T> {
  success: true;
  message: string;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

const productService = {
  uploadProductImages: async (imageUris: string[]): Promise<string[]> => {
    const formData = new FormData();

    imageUris.forEach((uri, index) => {
      const name = uri.split("/").pop() || `product-image-${index}.jpg`;
      const ext = name.split(".").pop()?.toLowerCase() || "jpg";
      const mimeType =
        ext === "png"
          ? "image/png"
          : ext === "webp"
            ? "image/webp"
            : "image/jpeg";

      formData.append("images", {
        uri,
        name,
        type: mimeType,
      } as any);
    });

    const response = await apiClient.post<
      ApiSuccessResponse<{ urls: string[] }>
    >("/products/upload-images", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    const data = response.data?.data ?? response.data;
    return (data as any).urls;
  },

  createProduct: async (
    payload: CreateProductPayload,
  ): Promise<ApiSuccessResponse<ProductResponse>> => {
    const response = await apiClient.post<ApiSuccessResponse<ProductResponse>>(
      "/products",
      payload,
    );
    return response.data;
  },

  getMyProducts: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    approvalStatus?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<ApiPaginatedResponse<ProductResponse>> => {
    const response = await apiClient.get<ApiPaginatedResponse<ProductResponse>>(
      "/products/my-products",
      { params },
    );
    return response.data;
  },

  getMyProductById: async (
    productId: string,
  ): Promise<ApiSuccessResponse<ProductResponse>> => {
    const response = await apiClient.get<ApiSuccessResponse<ProductResponse>>(
      `/products/my-products/${productId}`,
    );
    return response.data;
  },

  updateProduct: async (
    productId: string,
    payload: UpdateProductPayload,
  ): Promise<ApiSuccessResponse<ProductResponse>> => {
    const response = await apiClient.put<ApiSuccessResponse<ProductResponse>>(
      `/products/${productId}`,
      payload,
    );
    return response.data;
  },

  toggleAvailability: async (
    productId: string,
  ): Promise<ApiSuccessResponse<ProductResponse>> => {
    const response = await apiClient.patch<ApiSuccessResponse<ProductResponse>>(
      `/products/${productId}/toggle-availability`,
    );
    return response.data;
  },

  resubmitProduct: async (
    productId: string,
    payload: {
      name?: string;
      description?: string;
      images?: string[];
    },
  ): Promise<ApiSuccessResponse<ProductResponse>> => {
    const response = await apiClient.patch<ApiSuccessResponse<ProductResponse>>(
      `/products/${productId}/resubmit`,
      payload,
    );
    return response.data;
  },

  deleteProduct: async (productId: string): Promise<void> => {
    await apiClient.delete(`/products/${productId}`);
  },
};

export default productService;
