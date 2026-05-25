import apiClient from "./clients";

export interface FarmerProfile {
  id: string;
  userId: string;
  farmName: string;
  location: string;
  region: string;
  verificationStatus: "PENDING" | "VERIFIED" | "UNVERIFIED" | "REJECTED";
  rejectionReason: string | null;
  rejectedAt: string | null;
  idDocument: string | null;
  farmImages: string[];
  bio: string | null;
  rating: number;
  totalSales: number;
  payoutMethod: "MOMO" | "BANK" | null;
  momoProvider: string | null;
  momoNumber: string | null;
  momoName: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountName: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    username: string;
    email: string | null;
    phone: string;
    fullName: string;
    avatar: string | null;
    role: string;
    accountStatus: string;
    suspensionReason: string | null;
    suspendedAt: string | null;
    createdAt: string;
  };
  _count?: {
    products: number;
  };
  products?: any[];
}

export interface GetFarmersParams {
  page?: number;
  limit?: number;
  search?: string;
  region?: string;
  sortBy?: "rating" | "totalSales" | "newest" | "name";
  sortOrder?: "asc" | "desc";
}

export interface VerifiedFarmer {
  id: string;
  farmName: string;
  location: string;
  region: string;
  bio: string | null;
  rating: number;
  totalSales: number;
  farmImages: string[];
  totalProducts: number;
  isVerified: boolean;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    avatar: string | null;
  };
}

export interface FarmersResponse {
  success: boolean;
  data: VerifiedFarmer[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface PayoutDetails {
  payoutMethod: "MOMO" | "BANK" | null;
  momo: {
    provider: string | null;
    number: string | null;
    name: string | null;
  };
  bank: {
    name: string | null;
    accountNumber: string | null;
    accountName: string | null;
  };
  hasPayoutDetails: boolean;
}

export const farmerApi = {
  getMyProfile: async (): Promise<FarmerProfile> => {
    const response = await apiClient.get("/farmer/profile");
    const result = response.data?.data ?? response.data;

    if (result?.farmerProfile) {
      const { farmerProfile, password, ...userData } = result;
      return { ...farmerProfile, user: userData };
    }

    if (result?.farmName || result?.id) {
      return result;
    }

    throw new Error("Invalid profile data received");
  },

  getVerificationStatus: async (): Promise<{
    verificationStatus: string;
    rejectionReason: string | null;
    rejectedAt: string | null;
    hasIdDocument: boolean;
    message: string;
  }> => {
    const response = await apiClient.get("/farmer/verification-status");
    return response.data?.data ?? response.data;
  },

  updateProfile: async (data: FormData): Promise<FarmerProfile> => {
    const response = await apiClient.put("/farmer/profile", data, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    const result = response.data?.data ?? response.data;

    if (result?.farmerProfile) {
      const { farmerProfile, password, ...userData } = result;
      return { ...farmerProfile, user: userData };
    }

    return result;
  },

  getPayoutDetails: async (): Promise<PayoutDetails> => {
    const response = await apiClient.get("/farmer/payout");
    return response.data?.data ?? response.data;
  },

  updatePayoutDetails: async (data: {
    
    momoProvider?: string;
    momoNumber?: string;
    momoName?: string;
   
  }): Promise<PayoutDetails> => {
    const response = await apiClient.put("/farmer/payout", data);
    return response.data?.data ?? response.data;
  },
};

export async function getVerifiedFarmers(
  params: GetFarmersParams = {},
): Promise<FarmersResponse> {
  const query = new URLSearchParams();

  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  if (params.region) query.set("region", params.region);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  const queryString = query.toString();
  const url = `/farmer/verified${queryString ? `?${queryString}` : ""}`;

  const response = await apiClient.get(url);
  return response.data;
}

export async function getFarmerById(id: string) {
  const response = await apiClient.get(`/farmer/${id}`);
  return response.data;
}
