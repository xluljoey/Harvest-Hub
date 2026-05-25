import { GhanaRegion } from "@/types";
import apiClient from "./clients";

export type AddressDTO = {
  id: string;
  label: string;
  fullAddress: string;
  region: GhanaRegion;
  city: string;
  phone?: string | null;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateAddressPayload = {
  label: string;
  fullAddress: string;
  city: string;
  region: GhanaRegion;
  phone?: string;
  isDefault?: boolean;
};

export const getAddresses = async (): Promise<AddressDTO[]> => {
  const res = await apiClient.get<{ success: boolean; data: AddressDTO[] }>(
    "/buyer/addresses",
  );
  return res.data.data;
};

export const addAddress = async (
  payload: CreateAddressPayload,
): Promise<AddressDTO> => {
  const res = await apiClient.post<{ success: boolean; data: AddressDTO }>(
    "/buyer/addresses",
    payload,
  );
  return res.data.data;
};

export const updateAddress = async (
  id: string,
  payload: Partial<CreateAddressPayload>,
): Promise<AddressDTO> => {
  const res = await apiClient.put<{ success: boolean; data: AddressDTO }>(
    `/buyer/addresses/${id}`,
    payload,
  );
  return res.data.data;
};

export const deleteAddress = async (id: string): Promise<void> => {
  await apiClient.delete(`/buyer/addresses/${id}`);
};

export const setDefaultAddress = async (id: string): Promise<AddressDTO[]> => {
  const res = await apiClient.patch<{ success: boolean; data: AddressDTO[] }>(
    `/buyer/addresses/${id}/default`,
  );
  return res.data.data;
};
