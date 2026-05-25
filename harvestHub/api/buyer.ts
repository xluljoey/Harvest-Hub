import { AuthUser } from "./auth";
import apiClient from "./clients";

export const getBuyerProfile = async (): Promise<AuthUser> => {
  const res = await apiClient.get<{ success: boolean; data: AuthUser }>(
    "/buyer/profile",
  );
  return res.data.data;
};

export type UpdateBuyerProfilePayload = {
  fullName: string;
  username: string;
  phone: string;
  email?: string;
  avatarUri?: string | null;
};

export const updateBuyerProfile = async (
  payload: UpdateBuyerProfilePayload,
): Promise<AuthUser> => {
  const form = new FormData();

  form.append("fullName", payload.fullName);
  form.append("username", payload.username);
  form.append("phone", payload.phone);
  form.append("email", payload.email ?? "");

  if (payload.avatarUri) {
    const uri = payload.avatarUri;
    const filename = uri.split("/").pop() || "avatar.jpg";
    const ext = filename.split(".").pop()?.toLowerCase();
    const type =
      ext === "png"
        ? "image/png"
        : ext === "webp"
          ? "image/webp"
          : "image/jpeg";

    form.append("avatar", {
      uri,
      name: filename,
      type,
    } as any);
  }

  const res = await apiClient.put<{ success: boolean; data: AuthUser }>(
    "/buyer/profile",
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );

  return res.data.data;
};

export type BuyerAddress = {
  id: string;
  label: string;
  fullAddress: string;
  region: string;
  city: string;
  phone: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};

export const getBuyerAddresses = async (): Promise<BuyerAddress[]> => {
  const res = await apiClient.get<{ success: boolean; data: BuyerAddress[] }>(
    "/buyer/addresses",
  );
  return res.data.data;
};