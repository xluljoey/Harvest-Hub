/* eslint-disable @typescript-eslint/no-unused-vars */
import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface ProductFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ApiProduct {
  id: string;
  name: string;
  description: string;
  images: string[];
  unit: string;
  price: number;
  quantity: number;
  sold: number;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  isAvailable: boolean;
  rejectionReason: string | null;
  rejectedAt: string | null;
  approvedAt: string | null;
  resubmittedAt: string | null;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
  farmer: {
    id: string;
    userId: string;
    name: string;
    email: string;
    phone: string;
    avatar: string | null;
    farmName: string;
    farmLocation: string;
    totalProducts?: number;
  };
}

export interface PaginationData {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  limit: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ProductsResponse {
  success: boolean;
  data: {
    products: ApiProduct[];
    pagination: PaginationData;
  };
}

export interface SingleProductResponse {
  success: boolean;
  data: ApiProduct;
}

type AdminApiProduct = {
  id: string;
  name: string;
  description: string;
  images?: string[];
  unit: string;
  price: number;
  quantity: number;
  sold?: number;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  isAvailable?: boolean;
  rejectionReason?: string | null;
  rejectedAt?: string | null;
  approvedAt?: string | null;
  resubmittedAt?: string | null;
  reviewCount?: number;
  createdAt: string;
  updatedAt: string;

  farmerProfile?: {
    id: string;
    farmName: string;
    location: string;
    user: {
      id: string;
      fullName: string;
      email?: string | null;
      phone?: string | null;
      avatar?: string | null;
    };
  } | null;
};

type AdminAllProductsApiResponse = {
  success: boolean;
  data: AdminApiProduct[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

function mapToApiProduct(p: AdminApiProduct): ApiProduct {
  const fp = p.farmerProfile;
  const u = fp?.user;

  return {
    id: p.id,
    name: p.name,
    description: p.description,
    images: p.images ?? [],
    unit: p.unit,
    price: p.price,
    quantity: p.quantity,
    sold: p.sold ?? 0,
    approvalStatus: p.approvalStatus,
    isAvailable: p.isAvailable ?? false,
    rejectionReason: p.rejectionReason ?? null,
    rejectedAt: p.rejectedAt ?? null,
    approvedAt: p.approvedAt ?? null,
    resubmittedAt: p.resubmittedAt ?? null,
    reviewCount: p.reviewCount ?? 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,

    farmer: {
      id: fp?.id ?? "",
      userId: u?.id ?? "",
      name: u?.fullName ?? "Unknown Farmer",
      email: u?.email ?? "",
      phone: u?.phone ?? "",
      avatar: u?.avatar ?? null,
      farmName: fp?.farmName ?? "",
      farmLocation: fp?.location ?? "",
    },
  };
}

export const productApi = {
  getAll: async (filters: ProductFilters = {}): Promise<ProductsResponse> => {
    const response = await api.get(`/api/admin/all`, {
      params: {
        page: filters.page,
        limit: filters.limit,
        search: filters.search,
        approvalStatus:
          filters.status && filters.status !== "all"
            ? filters.status
            : undefined,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      },
    });

    const r = response.data;

    return {
      success: r.success,
      data: {
        products: (r.data ?? []).map(mapToApiProduct),
        pagination: {
          currentPage: r.pagination.page,
          totalPages: r.pagination.totalPages,
          totalCount: r.pagination.total,
          limit: r.pagination.limit,
          hasNextPage: r.pagination.hasNext,
          hasPrevPage: r.pagination.hasPrev,
        },
      },
    };
  },

  getById: async (productId: string): Promise<SingleProductResponse> => {
    const response = await api.get(`/api/admin/${productId}`);
    return response.data;
  },

  approve: async (
    productId: string,
  ): Promise<{ success: boolean; message: string }> => {
    const response = await api.patch(`/api/admin/${productId}/approve`);
    return response.data;
  },

  reject: async (
    productId: string,
    reason: string,
  ): Promise<{ success: boolean; message: string }> => {
    const response = await api.patch(`/api/admin/${productId}/reject`, {
      reason,
    });
    return response.data;
  },

  delete: async (
    productId: string,
  ): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete(`/api/admin/${productId}`);
    return response.data;
  },
};
