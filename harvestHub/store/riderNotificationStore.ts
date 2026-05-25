/* eslint-disable @typescript-eslint/no-unused-vars */

import { ApiNotification, notificationsApi } from "@/api/notifications";
import { create } from "zustand";

export type RiderNotificationType =
  | "order"
  | "delivery"
  | "rating"
  | "message"
  | "system"
  | "verification"
  | "reminder";

export interface RiderNotification {
  id: string;
  type: RiderNotificationType;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  actionHref: string | null;
  data: Record<string, any> | null;
}

interface RiderNotificationsState {
  notifications: RiderNotification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;

  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
}

function mapType(apiType: ApiNotification["type"]): RiderNotificationType {
  const map: Record<string, RiderNotificationType> = {
    ORDER: "order",
    DELIVERY: "delivery",

    RATING: "rating",
    MESSAGE: "message",

    SYSTEM: "system",
    VERIFICATION: "verification",
    REMINDER: "reminder",
  };
  return map[apiType] || "system";
}

function mapNotification(n: ApiNotification): RiderNotification {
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

export const useRiderNotificationsStore = create<RiderNotificationsState>(
  (set, get) => ({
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
        console.error("Fetch rider notifications error:", message);
        set({ error: message, isLoading: false });
      }
    },

    fetchUnreadCount: async () => {
      try {
        const result = await notificationsApi.getAll({ limit: 1 });
        set({ unreadCount: result.unreadCount });
      } catch (error) {}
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
          notifications: state.notifications.map((n) => ({
            ...n,
            read: true,
          })),
          unreadCount: 0,
        }));
      } catch (error: any) {
        if (error?.response?.status === 403) return;
        console.error("Mark all as read error:", error);
      }
    },

    remove: async (id: string) => {
      const prev = get().notifications;

      set((state) => {
        const filtered = state.notifications.filter((n) => n.id !== id);
        const unreadCount = filtered.filter((n) => !n.read).length;
        return { notifications: filtered, unreadCount };
      });

      try {
        await notificationsApi.delete(id);
      } catch (error: any) {
        if (error?.response?.status === 403) return;
        console.error("Delete notification error:", error);
        set({
          notifications: prev,
          unreadCount: prev.filter((n) => !n.read).length,
        });
      }
    },
  }),
);
