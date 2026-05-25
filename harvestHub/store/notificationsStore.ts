import { ApiNotification, notificationsApi } from "@/api/notifications";
import { create } from "zustand";

export type NotificationType =
  | "order"
  | "message"
  | "payout"
  | "system"
  | "product"
  | "verification"
  | "delivery"
  | "rating"
  | "reminder";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, any> | null;
  read: boolean;
  actionHref: string | null;
  createdAt: string;
}

interface NotificationsState {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;

  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  refresh: () => Promise<void>;
  getUnreadCount: () => number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearError: () => void;
}

function mapType(apiType: string): NotificationType {
  const map: Record<string, NotificationType> = {
    ORDER: "order",
    MESSAGE: "message",
    PAYOUT: "payout",
    SYSTEM: "system",
    PRODUCT: "product",
    VERIFICATION: "verification",
    DELIVERY: "delivery",
    RATING: "rating",
    REMINDER: "reminder",
  };
  return map[apiType] || "system";
}

function mapNotification(n: ApiNotification): AppNotification {
  return {
    id: n.id,
    type: mapType(n.type),
    title: n.title,
    body: n.body,
    data: n.data,
    read: n.read,
    actionHref: n.actionHref,
    createdAt: n.createdAt,
  };
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,

  fetchNotifications: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await notificationsApi.getAll({ limit: 100 });
      const mapped = result.notifications.map(mapNotification);

      set({
        notifications: mapped,
        unreadCount: result.unreadCount,
        isLoading: false,
      });
    } catch (error: any) {
      const status = error?.response?.status;

      if (status === 403) {
        set({
          notifications: [],
          unreadCount: 0,
          isLoading: false,
          error: null,
        });
        return;
      }

      const message =
        error.response?.data?.message || "Failed to fetch notifications";
      console.error("Fetch notifications error:", message);
      set({ error: message, isLoading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const result = await notificationsApi.getAll({ limit: 1 });
      set({ unreadCount: result.unreadCount });
    } catch (error: any) {
      if (error?.response?.status === 403) {
        set({ unreadCount: 0 });
        return;
      }
      console.error("Fetch unread count error:", error);
    }
  },

  refresh: async () => {
    await get().fetchNotifications();
  },

  getUnreadCount: () => {
    return get().unreadCount;
  },

  markAsRead: async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);

      set((state) => {
        const updated = state.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n,
        );
        const unreadCount = updated.filter((n) => !n.read).length;
        return { notifications: updated, unreadCount };
      });
    } catch (error: any) {
      if (error?.response?.status === 403) return;
      console.error("Mark as read error:", error);
    }
  },

  markAllAsRead: async () => {
    try {
      await notificationsApi.markAllAsRead();

      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      }));
    } catch (error: any) {
      if (error?.response?.status === 403) return;
      console.error("Mark all as read error:", error);
    }
  },

  remove: async (id: string) => {
    try {
      await notificationsApi.delete(id);

      set((state) => {
        const filtered = state.notifications.filter((n) => n.id !== id);
        const unreadCount = filtered.filter((n) => !n.read).length;
        return { notifications: filtered, unreadCount };
      });
    } catch (error: any) {
      if (error?.response?.status === 403) return;
      console.error("Delete notification error:", error);
    }
  },

  clearError: () => set({ error: null }),
}));
