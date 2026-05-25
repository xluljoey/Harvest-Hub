import { isAxiosError } from "axios";
import apiClient from "./clients";

export interface RegisterBuyerPayload {
  fullName: string;
  username: string;
  email?: string;
  phone: string;
  password: string;
}

export interface RegisterFarmerPayload {
  fullName: string;
  username: string;
  email?: string;
  phone: string;
  password: string;
  farmName: string;
  region: string;
  location: string;
  bio?: string;
  momoProvider: string;
  momoNumber: string;
  momoName: string;
  idDocument?: {
    uri: string;
    type: string;
    name: string;
  };
  farmPhotos?: {
    uri: string;
    type: string;
    name: string;
  }[];
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  phone: string;
  avatar: string | null;
  role: "BUYER" | "FARMER" | "RIDER";
  accountStatus: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  suspensionReason: string | null;
  suspendedAt: string | null;
  createdAt: string;
  updatedAt: string;
  buyerProfile?: any;
  farmerProfile?: any;
  riderProfile?: any;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthUser;
    token: string;
    verificationMessage?: string | null;
  };
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: { field: string; message: string }[];
}

export const registerBuyer = async (
  payload: RegisterBuyerPayload,
): Promise<AuthResponse["data"]> => {
  const formData = new FormData();
  formData.append("fullName", payload.fullName);
  formData.append("username", payload.username);
  formData.append("phone", payload.phone);
  formData.append("password", payload.password);

  if (payload.email) {
    formData.append("email", payload.email);
  }

  const response = await apiClient.post<AuthResponse>(
    "/auth/register/buyer",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data.data;
};

export const registerFarmer = async (
  payload: RegisterFarmerPayload,
): Promise<AuthResponse["data"]> => {
  const formData = new FormData();
  formData.append("fullName", payload.fullName);
  formData.append("username", payload.username);
  formData.append("phone", payload.phone);
  formData.append("password", payload.password);
  formData.append("farmName", payload.farmName);
  formData.append("region", payload.region);
  formData.append("location", payload.location);
  formData.append("momoProvider", payload.momoProvider);
  formData.append("momoNumber", payload.momoNumber);
  formData.append("momoName", payload.momoName);

  if (payload.email) {
    formData.append("email", payload.email);
  }

  if (payload.bio) {
    formData.append("bio", payload.bio);
  }

  if (payload.idDocument) {
    formData.append("idDocument", {
      uri: payload.idDocument.uri,
      type: payload.idDocument.type,
      name: payload.idDocument.name,
    } as any);
  }

  if (payload.farmPhotos && payload.farmPhotos.length > 0) {
    payload.farmPhotos.forEach((photo) => {
      formData.append("farmImages", {
        uri: photo.uri,
        type: photo.type,
        name: photo.name,
      } as any);
    });
  }

  const response = await apiClient.post<AuthResponse>(
    "/auth/register/farmer",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data.data;
};

export interface RegisterRiderParams {
  fullName: string;
  username: string;
  email?: string;
  phone: string;
  password: string;
  region: string;
  city: string;
  location: string;
  vehicleType: string;
  vehiclePlateNumber?: string;
  idType: string;
  idNumber: string;
  driversLicenseNo?: string;
  profileImage?: { uri: string; type: string; name: string };
  vehicleImage?: { uri: string; type: string; name: string };
  idDocument?: { uri: string; type: string; name: string };
  driversLicense?: { uri: string; type: string; name: string };
}

export interface RegisterRiderResponse {
  user: any;
  token: string;
  verificationMessage?: string;
}

export const registerRider = async (
  params: RegisterRiderParams,
): Promise<RegisterRiderResponse> => {
  const formData = new FormData();

  formData.append("fullName", params.fullName);
  formData.append("username", params.username);
  if (params.email) formData.append("email", params.email);
  formData.append("phone", params.phone);
  formData.append("password", params.password);
  formData.append("region", params.region);
  formData.append("city", params.city);
  formData.append("location", params.location);
  formData.append("vehicleType", params.vehicleType);
  if (params.vehiclePlateNumber) {
    formData.append("vehiclePlateNumber", params.vehiclePlateNumber);
  }
  formData.append("idType", params.idType);
  formData.append("idNumber", params.idNumber);
  if (params.driversLicenseNo) {
    formData.append("driversLicenseNo", params.driversLicenseNo);
  }

  if (params.profileImage) {
    formData.append("avatar", params.profileImage as any);
  }
  if (params.vehicleImage) {
    formData.append("vehicleImage", params.vehicleImage as any);
  }
  if (params.idDocument) {
    formData.append("idDocument", params.idDocument as any);
  }
  if (params.driversLicense) {
    formData.append("driversLicense", params.driversLicense as any);
  }

  const response = await apiClient.post("/auth/register/rider", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const loginUser = async (
  payload: LoginPayload,
): Promise<AuthResponse["data"]> => {
  const response = await apiClient.post<AuthResponse>("/auth/login", payload);
  return response.data.data;
};

export const getProfile = async (): Promise<AuthUser> => {
  const response = await apiClient.get<{
    success: boolean;
    data: AuthUser;
  }>("/auth/me");
  return response.data.data;
};

export { isAxiosError };

export const checkUsernameAvailable = async (
  username: string,
): Promise<boolean> => {
  const response = await apiClient.get<{
    success: boolean;
    data: { username: string; available: boolean };
    message: string;
  }>(`/auth/check-username/${username}`);

  return response.data.data.available;
};

export interface RiderProfileData {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  phone: string;
  avatar: string | null;
  role: string;
  accountStatus: string;
  suspensionReason: string | null;
  suspendedAt: string | null;
  createdAt: string;
  updatedAt: string;
  riderProfile: {
    id: string;
    region: string;
    city: string;
    location: string;
    vehicleType: string;
    vehiclePlateNumber: string | null;
    vehicleImage: string | null;
    idNumber: string;
    idDocument: string | null;
    driversLicenseNo: string | null;
    driversLicense: string | null;
    verificationStatus: "PENDING" | "VERIFIED" | "REJECTED" | "UNVERIFIED";
    rejectionReason: string | null;
    rejectedAt: string | null;
    availability: "ONLINE" | "OFFLINE" | "BUSY";
    isAvailable: boolean;
    rating: number;
    totalDeliveries: number;
    totalEarnings: number;
    _count: { deliveries: number };
  };
}

export const getRiderProfile = async (): Promise<RiderProfileData> => {
  const response = await apiClient.get("/rider/profile");
  return response.data.data;
};

export const toggleRiderAvailability = async (): Promise<{
  isAvailable: boolean;
  availability: string;
}> => {
  const response = await apiClient.patch("/rider/availability");
  return response.data.data;
};

export const getRiderVerificationStatus = async (): Promise<{
  verificationStatus: string;
  hasIdDocument: boolean;
  hasDriversLicense: boolean;
  message: string;
}> => {
  const response = await apiClient.get("/rider/verification-status");
  return response.data.data;
};
