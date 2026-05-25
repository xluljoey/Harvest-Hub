
import apiClient from "./client";

export interface AdminRider {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  email: string | null;
  phone: string;
  location: string;
  region: string;
  city: string;
  accountStatus: string;
  verificationStatus: string;
  vehicleType: string;
  vehiclePlateNumber: string | null;
  vehicleImage: string | null;
  idNumber: string;
  idDocument: string | null;
  driversLicenseNo: string | null;
  driversLicense: string | null;
  totalDeliveries: number;
  rating: number;
  totalEarnings: number;
  availability: string;
  isAvailable: boolean;
  joined: string;
  rejectionReason: string | null;
  rejectedAt: string | null;
  resubmittedAt: string | null;
  reviewCount: number;
  suspensionReason: string | null;
  suspendedAt: string | null;
}

export interface RidersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface RidersCounts {
  all: number;
  active: number;
  suspended: number;
  pending: number;
  verified: number;
  rejected: number;
  resubmitted: number;
}

export interface GetRidersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  verificationStatus?: string;
  resubmitted?: boolean;
}

export interface GetRidersResponse {
  riders: AdminRider[];
  pagination: RidersPagination;
  counts: RidersCounts;
}

export interface ActionResponse {
  message: string;
}

export interface RiderStatsResponse {
  overview: {
    totalRiders: number;
    activeRiders: number;
    pendingRiders: number;
    suspendedRiders: number;
    verifiedRiders: number;
    rejectedRiders: number;
    resubmittedRiders: number;
    onlineRiders: number;
    recentRegistrations: number;
  };
  vehicleBreakdown: { type: string; count: number }[];
  regionBreakdown: { region: string; count: number }[];
  performance: {
    averageRating: number;
    averageDeliveries: number;
    totalDeliveriesAllRiders: number;
    totalEarningsAllRiders: number;
    maxDeliveriesByOne: number;
    maxEarningsByOne: number;
    highestRating: number;
  };
  topRiders: {
    id: string;
    name: string;
    username: string;
    avatar: string | null;
    totalDeliveries: number;
    totalEarnings: number;
    rating: number;
    vehicleType: string;
  }[];
}

const DEFAULT_COUNTS: RidersCounts = {
  all: 0,
  active: 0,
  suspended: 0,
  pending: 0,
  verified: 0,
  rejected: 0,
  resubmitted: 0,
};

const DEFAULT_PAGINATION: RidersPagination = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

function normalizeRider(raw: Record<string, unknown>): AdminRider {
  const user = (raw.user as Record<string, unknown>) || raw;
  const profile = (raw.riderProfile as Record<string, unknown>) || raw;

  return {
    id: (raw.id || user.id || "") as string,
    name: (raw.name || user.fullName || raw.fullName || "") as string,
    username: (raw.username || user.username || "") as string,
    avatar: (raw.avatar || user.avatar || null) as string | null,
    email: (raw.email || user.email || null) as string | null,
    phone: (raw.phone || user.phone || "") as string,
    location: (raw.location || profile.location || "") as string,
    region: (raw.region || profile.region || "") as string,
    city: (raw.city || profile.city || "") as string,
    accountStatus: (raw.accountStatus ||
      user.accountStatus ||
      "ACTIVE") as string,
    verificationStatus: (raw.verificationStatus ||
      profile.verificationStatus ||
      "PENDING") as string,
    vehicleType: (raw.vehicleType || profile.vehicleType || "") as string,
    vehiclePlateNumber: (raw.vehiclePlateNumber ||
      profile.vehiclePlateNumber ||
      null) as string | null,
    vehicleImage: (raw.vehicleImage || profile.vehicleImage || null) as
      | string
      | null,
    idNumber: (raw.idNumber || profile.idNumber || "") as string,
    idDocument: (raw.idDocument || profile.idDocument || null) as string | null,
    driversLicenseNo: (raw.driversLicenseNo ||
      profile.driversLicenseNo ||
      null) as string | null,
    driversLicense: (raw.driversLicense || profile.driversLicense || null) as
      | string
      | null,
    totalDeliveries: Number(
      raw.totalDeliveries || profile.totalDeliveries || 0,
    ),
    rating: Number(raw.rating || profile.rating || 0),
    totalEarnings: Number(raw.totalEarnings || profile.totalEarnings || 0),
    availability: (raw.availability ||
      profile.availability ||
      "OFFLINE") as string,
    isAvailable: Boolean(raw.isAvailable ?? profile.isAvailable ?? false),
    joined: (raw.joined || raw.createdAt || user.createdAt || "") as string,
    rejectionReason: (raw.rejectionReason ||
      profile.rejectionReason ||
      null) as string | null,
    rejectedAt: (raw.rejectedAt || profile.rejectedAt || null) as string | null,
    resubmittedAt: (raw.resubmittedAt || profile.resubmittedAt || null) as
      | string
      | null,
    reviewCount: Number(raw.reviewCount || profile.reviewCount || 0),
    suspensionReason: (raw.suspensionReason ||
      user.suspensionReason ||
      null) as string | null,
    suspendedAt: (raw.suspendedAt || user.suspendedAt || null) as string | null,
  };
}

export async function getAdminRiders(
  params: GetRidersParams = {},
): Promise<GetRidersResponse> {
  const queryParams: Record<string, string | number | undefined> = {
    page: params.page,
    limit: params.limit,
    search: params.search,
    status: params.status,
    verification: params.verificationStatus,
  };

  if (params.resubmitted) {
    queryParams.resubmitted = "true";
  }

  const { data } = await apiClient.get("/api/admin/riders", {
    params: queryParams,
  });

  const rawRiders: Record<string, unknown>[] =
    data.riders || data.data?.riders || data.data || [];
  const riders: AdminRider[] = rawRiders.map(normalizeRider);

  const pagination: RidersPagination = data.pagination ||
    data.data?.pagination || {
      ...DEFAULT_PAGINATION,
      page: params.page || 1,
      total: riders.length,
      totalPages: 1,
    };

  let counts: RidersCounts = data.counts || data.data?.counts || DEFAULT_COUNTS;

  if (counts === DEFAULT_COUNTS && data.meta) {
    counts = {
      ...DEFAULT_COUNTS,
      resubmitted: data.meta.resubmittedCount || 0,
    };
  }

  return { riders, pagination, counts };
}

export async function getAdminRiderById(id: string): Promise<AdminRider> {
  const { data } = await apiClient.get(`/api/admin/riders/${id}`);
  const raw = data.rider || data.data?.rider || data.data || data;
  return normalizeRider(raw as Record<string, unknown>);
}

export async function approveRider(id: string): Promise<ActionResponse> {
  const { data } = await apiClient.put(`/api/admin/riders/${id}/approve`);
  return { message: data.message || "Rider approved successfully" };
}

export async function rejectRider(
  id: string,
  reason: string,
): Promise<ActionResponse> {
  const { data } = await apiClient.put(`/api/admin/riders/${id}/reject`, {
    reason,
  });
  return { message: data.message || "Rider rejected successfully" };
}

export async function suspendRider(
  id: string,
  reason: string,
): Promise<ActionResponse> {
  const { data } = await apiClient.put(`/api/admin/riders/${id}/suspend`, {
    reason,
  });
  return { message: data.message || "Rider suspended successfully" };
}

export async function reactivateRider(id: string): Promise<ActionResponse> {
  const { data } = await apiClient.put(`/api/admin/riders/${id}/reactivate`);
  return { message: data.message || "Rider reactivated successfully" };
}

export async function getRiderStats(): Promise<RiderStatsResponse> {
  const { data } = await apiClient.get("/api/admin/riders/stats");
  return data.data || data;
}
