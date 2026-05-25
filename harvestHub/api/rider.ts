import apiClient from "./clients";

export interface VerifiedRider {
  id: string;
  vehicleType: string;
  vehicleNumber: string;
  licenseNumber: string;
  location: string;
  region: string;
  isAvailable: boolean;
  availability: string;
  rating: number;
  totalDeliveries: number;
  verificationStatus: string;
  bio: string | null;
  riderImages: string[];
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    username?: string;
    avatar: string | null;
    phone?: string;
    createdAt: string;
  };
}

export interface RiderDetail {
  id: string;
  vehicleType: string;
  vehicleNumber: string;
  licenseNumber: string;
  location: string;
  region: string;
  isAvailable: boolean;
  availability: string;
  rating: number;
  totalDeliveries: number;
  verificationStatus: string;
  riderImages: string[];
  bio: string | null;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    username?: string;
    avatar: string | null;
    phone?: string;
    createdAt: string;
  };
}

interface GetVerifiedRidersParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  vehicleType?: string;
}

interface PaginatedRiderResponse {
  success: boolean;
  data: VerifiedRider[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export const getVerifiedRiders = async (
  params: GetVerifiedRidersParams = {},
): Promise<PaginatedRiderResponse> => {
  const response = await apiClient.get("/rider/riders", { params });
  return response.data;
};

export const getRiderById = async (id: string): Promise<any> => {
  const response = await apiClient.get(`/rider/riders/${id}`);
  return response.data;
};
