
import apiClient from "./client";

export interface BuyerAddress {
  id: string;
  label: string;
  address: string;
  isDefault: boolean;
}

export interface AdminBuyer {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  avatar: string;
  accountStatus: string;
  joined: string;
  updatedAt: string;
  orders: number;
  totalSpent: number;
  addresses: BuyerAddress[];
}

export interface BuyersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BuyersCounts {
  all: number;
  active: number;
  suspended: number;
  inactive: number;
}

export interface BuyersListResponse {
  success: boolean;
  data: {
    buyers: AdminBuyer[];
    pagination: BuyersPagination;
    counts: BuyersCounts;
  };
}

export const getAdminBuyers = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}): Promise<BuyersListResponse["data"]> => {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.limit) searchParams.set("limit", params.limit.toString());
  if (params.search) searchParams.set("search", params.search);
  if (params.status) searchParams.set("status", params.status);

  const response = await apiClient.get<BuyersListResponse>(
    `/api/admin/buyers?${searchParams.toString()}`,
  );
  return response.data.data;
};




export const getAdminBuyerById = async (id: string): Promise<AdminBuyer> => {
  const response = await apiClient.get<{ success: boolean; data: AdminBuyer }>(
    `/api/admin/buyers/${id}`,
  );
  return response.data.data;
};

export const suspendBuyer = async (
  id: string,
  reason: string,
): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.put(`/api/admin/buyers/${id}/suspend`, {
    reason,
  });
  return response.data;
};

export const reactivateBuyer = async (
  id: string,
): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.put(`/api/admin/buyers/${id}/reactivate`);
  return response.data;
};
