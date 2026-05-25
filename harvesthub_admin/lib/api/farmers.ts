
import apiClient from "./client";

export interface AdminFarmer {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  accountStatus: string;
  farm: string;
  location: string;
  region: string;
  verification: string;
  rejectionReason: string | null;
  rejectedAt: string | null;
  resubmittedAt: string | null;   
  reviewCount: number;             
  idDocument: string;
  farmPhotos: string[];
  bio: string;
  rating: number;
  totalSales: number;
  products: number;
  joined: string;
  suspensionReason: string | null;
  suspendedAt: string | null;
}

export interface FarmersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface FarmersCounts {
  all: number;
  active: number;
  suspended: number;
  pending: number;
  verified: number;
  rejected: number;
}

interface GetFarmersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  verification?: string;
}

interface FarmersApiResponse {
  success: boolean;
  data: {
    farmers: AdminFarmer[];
    pagination: FarmersPagination;
    counts: FarmersCounts;
  };
}

export async function getAdminFarmers(params: GetFarmersParams) {
  const { data } = await apiClient.get<FarmersApiResponse>(
    "/api/admin/farmers",
    { params },
  );

  return {
    farmers: data.data.farmers,
    pagination: data.data.pagination,
    counts: data.data.counts,
  };
}

export async function approveFarmer(id: string) {
  const { data } = await apiClient.put(`/api/admin/farmers/${id}/approve`);
  return data;
}

export async function rejectFarmer(id: string, reason: string) {
  const { data } = await apiClient.put(`/api/admin/farmers/${id}/reject`, {
    reason,
  });
  return data;
}

export async function suspendFarmer(id: string, reason: string) {
  const { data } = await apiClient.put(`/api/admin/farmers/${id}/suspend`, {
    reason,
  });
  return data;
}

export async function reactivateFarmer(id: string) {
  const { data } = await apiClient.put(
    `/api/admin/farmers/${id}/reactivate`,
  );
  return data;
}