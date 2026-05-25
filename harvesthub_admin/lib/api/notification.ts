import apiClient from "./client";

export interface AdminNotification {
  id: string;
  type: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  actionHref?: string;
  createdAt: string;
}

export interface AdminNotificationsResponse {
  notifications: AdminNotification[];
  unreadCount: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UnreadCountResponse {
  total: number;
  pendingFarmers: number;
  pendingRiders: number;
  pendingProducts: number;
  pendingOrders: number;
}

export async function getAdminNotifications(params?: {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}): Promise<AdminNotificationsResponse> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.unreadOnly) searchParams.set("unreadOnly", "true");

  const query = searchParams.toString();
  const res = await apiClient.get<{
    success: boolean;
    data: AdminNotificationsResponse;
  }>(`/api/notification${query ? `?${query}` : ""}`);

  return res.data.data;
}

export async function getUnreadCount(): Promise<UnreadCountResponse> {
  const res = await apiClient.get<{
    success: boolean;
    data: UnreadCountResponse;
  }>("/api/notification/unread-count");

  return res.data.data;
}
