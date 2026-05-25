import apiClient from "./clients";

export interface ApiNotification {
  id: string;
  userId: string;
  type: "ORDER" | "MESSAGE" | "PAYOUT" | "SYSTEM" | "VERIFICATION" | "PRODUCT";
  title: string;
  body: string;
  data: Record<string, any> | null;
  read: boolean;
  actionHref: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationsResponse {
  notifications: ApiNotification[];
  unreadCount: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const notificationsApi = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    type?: string;
    unreadOnly?: boolean;
  }): Promise<NotificationsResponse> => {
    const response = await apiClient.get("/notifications", { params });
    return response.data?.data ?? response.data;
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await apiClient.get("/notifications/unread-count");
    const data = response.data?.data ?? response.data;
    return data.unreadCount;
  },

  markAsRead: async (id: string): Promise<void> => {
    await apiClient.put(`/notifications/${id}/read`);
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.put("/notifications/read-all");
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/notifications/${id}`);
  },
};
