import { create } from "zustand";

import apiClient from "@/api/clients";
import { DeliveryStatus, PendingAssignment, RiderOrder } from "@/types";

interface RiderDeliveryState {
  pendingAssignments: PendingAssignment[];
  pendingLoading: boolean;

  orders: RiderOrder[];
  ordersLoading: boolean;
  ordersTotal: number;
  ordersPage: number;

  currentOrder: RiderOrder | null;
  currentOrderLoading: boolean;

  respondingToAssignment: string | null;
  updatingDeliveryStatus: boolean;

  fetchPendingAssignments: () => Promise<void>;
  fetchOrders: (params?: {
    status?: string;
    page?: number;
    limit?: number;
  }) => Promise<void>;

  fetchOrder: (orderId: string) => Promise<void>;
  acceptAssignment: (assignmentId: string) => Promise<boolean>;
  rejectAssignment: (assignmentId: string, reason?: string) => Promise<boolean>;
  acceptOrderAssignment: (orderId: string) => Promise<boolean>;
  rejectOrderAssignment: (orderId: string, reason?: string) => Promise<boolean>;
  updateDeliveryStatus: (
    deliveryId: string,
    orderId: string,
    status: DeliveryStatus,
    note?: string,
  ) => Promise<boolean>;
  reset: () => void;
}

export const useRiderDeliveryStore = create<RiderDeliveryState>((set, get) => ({
  pendingAssignments: [],
  pendingLoading: false,
  orders: [],
  ordersLoading: false,
  ordersTotal: 0,
  ordersPage: 1,
  currentOrder: null,
  currentOrderLoading: false,
  respondingToAssignment: null,
  updatingDeliveryStatus: false,

  fetchPendingAssignments: async () => {
    try {
      set({ pendingLoading: true });

      const response = await apiClient.get(
        "/riders/deliveries/assignments/pending",
      );

      if (response.data?.success) {
        set({
          pendingAssignments: response.data.data || [],
        });
      }
    } catch (error) {
      console.error("Failed to fetch pending assignments:", error);
    } finally {
      set({ pendingLoading: false });
    }
  },

  fetchOrders: async (params) => {
    try {
      set({ ordersLoading: true });

      const queryParams = new URLSearchParams();
      if (params?.status) queryParams.append("status", params.status);
      if (params?.page) queryParams.append("page", String(params.page));
      if (params?.limit) queryParams.append("limit", String(params.limit));

      const url = `/riders/orders${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
      const response = await apiClient.get(url);

      if (response.data?.success) {
        const rawData = response.data.data || [];
        const pagination = response.data.pagination;

        if (rawData.length > 0) {
        }

        const validOrders = rawData.filter((order: any) => {
          const isValid =
            order && order.id && order.items && Array.isArray(order.items);

          if (!isValid) {
            console.warn("❌ Invalid order:", {
              id: order?.id,
              hasItems: !!order?.items,
              keys: order ? Object.keys(order) : [],
            });
          }
          return isValid;
        });

        if (params?.page && params.page > 1) {
          set((state) => ({
            orders: [...state.orders, ...validOrders],
            ordersTotal: pagination?.total || 0,
            ordersPage: params.page!,
          }));
        } else {
          set({
            orders: validOrders,
            ordersTotal: pagination?.total || 0,
            ordersPage: 1,
          });
        }
      }
    } catch (error) {
      console.error("Failed to fetch rider orders:", error);
    } finally {
      set({ ordersLoading: false });
    }
  },

  fetchOrder: async (orderId: string) => {
    try {
      set({ currentOrderLoading: true });

      const response = await apiClient.get(`/riders/orders/${orderId}`);

      if (response.data?.success) {
        set({ currentOrder: response.data.data });
      }
    } catch (error) {
      console.error("Failed to fetch rider order:", error);
    } finally {
      set({ currentOrderLoading: false });
    }
  },

  acceptAssignment: async (assignmentId: string) => {
    try {
      set({ respondingToAssignment: assignmentId });

      const response = await apiClient.post(
        `/riders/deliveries/assignments/${assignmentId}/respond`,
        { accept: true },
      );

      if (response.data?.success) {
        set((state) => ({
          pendingAssignments: state.pendingAssignments.filter(
            (a) => a.id !== assignmentId,
          ),
        }));

        get().fetchOrders();

        return true;
      }

      return false;
    } catch (error) {
      console.error("Failed to accept assignment:", error);
      return false;
    } finally {
      set({ respondingToAssignment: null });
    }
  },

  rejectAssignment: async (assignmentId: string, reason?: string) => {
    try {
      set({ respondingToAssignment: assignmentId });

      const response = await apiClient.post(
        `/riders/deliveries/assignments/${assignmentId}/respond`,
        {
          accept: false,
          rejectionReason: reason,
        },
      );

      if (response.data?.success) {
        set((state) => ({
          pendingAssignments: state.pendingAssignments.filter(
            (a) => a.id !== assignmentId,
          ),
        }));
        return true;
      }

      return false;
    } catch (error) {
      console.error("Failed to reject assignment:", error);
      return false;
    } finally {
      set({ respondingToAssignment: null });
    }
  },

  acceptOrderAssignment: async (orderId: string) => {
    try {
      set({ respondingToAssignment: orderId });

      const response = await apiClient.post(`/riders/orders/${orderId}/accept`);

      if (response.data?.success) {
        get().fetchOrder(orderId);
        get().fetchPendingAssignments();
        get().fetchOrders();
        return true;
      }

      return false;
    } catch (error) {
      console.error("Failed to accept order assignment:", error);
      return false;
    } finally {
      set({ respondingToAssignment: null });
    }
  },

  rejectOrderAssignment: async (orderId: string, reason?: string) => {
    try {
      set({ respondingToAssignment: orderId });

      const response = await apiClient.post(
        `/riders/orders/${orderId}/reject`,
        { reason },
      );

      if (response.data?.success) {
        get().fetchPendingAssignments();
        get().fetchOrders();
        return true;
      }

      return false;
    } catch (error) {
      console.error("Failed to reject order assignment:", error);
      return false;
    } finally {
      set({ respondingToAssignment: null });
    }
  },

  updateDeliveryStatus: async (
    deliveryId: string,
    orderId: string,
    status: DeliveryStatus,
    note?: string,
  ) => {
    try {
      set({ updatingDeliveryStatus: true });

      const response = await apiClient.patch(
        `/riders/orders/${orderId}/delivery-status`,
        { status },
      );

      if (response.data?.success) {
        get().fetchOrder(orderId);

        get().fetchOrders();
        return true;
      }

      return false;
    } catch (error) {
      console.error("Failed to update delivery status:", error);
      return false;
    } finally {
      set({ updatingDeliveryStatus: false });
    }
  },

  reset: () => {
    set({
      pendingAssignments: [],
      pendingLoading: false,
      orders: [],
      ordersLoading: false,
      ordersTotal: 0,
      ordersPage: 1,
      currentOrder: null,
      currentOrderLoading: false,
      respondingToAssignment: null,
      updatingDeliveryStatus: false,
    });
  },
}));
