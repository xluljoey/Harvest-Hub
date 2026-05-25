import apiClient from "@/api/clients";
import { create } from "zustand";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type DeliveryStatus =
  | "PENDING"
  | "ACCEPTED"
  | "PICKING_UP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "REFUNDED";

export type RiderType = "IN_APP" | "EXTERNAL";
export type RiderAssignmentStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  priceAtPurchase: number;
  product: {
    id: string;
    name: string;
    images: string[];
    unit: string;
    price: number;
  };
}

export interface DeliveryInfo {
  id: string;
  status: DeliveryStatus;
  riderId?: string;
  riderType: RiderType;
  externalRiderName?: string;
  externalCompany?: string;
  externalPhone?: string;
  assignedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  rider?: {
    id: string;
    userId: string;
    user: {
      fullName: string;
      phone: string;
      avatar?: string;
    };
    vehicleType: string;
    vehiclePlateNumber?: string;
    rating: number;
    totalDeliveries: number;
  };
}

export interface RiderAssignment {
  id: string;
  status: RiderAssignmentStatus;
  rejectionReason?: string;
  createdAt: string;
  rider: {
    id: string;
    userId: string;
    user: {
      fullName: string;
      phone: string;
    };
  };
}

export interface AvailableRider {
  id: string;
  userId: string;
  region: string;
  vehicleType: string;
  vehiclePlateNumber: string | null;
  rating: number;
  totalDeliveries: number;
  user: {
    fullName: string;
    phone: string;
    avatar: string | null;
  };
}

export interface Order {
  segmentId: string;
  orderId: string;
  status: OrderStatus;
  deliveryStatus?: DeliveryStatus;
  totalAmount: number;
  riderType?: RiderType;
  externalRiderName?: string;
  externalCompany?: string;
  externalPhone?: string;
  assignedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  createdAt: string;
  order: {
    id: string;
    fulfillmentType: "DELIVERY" | "PICKUP";
    paymentStatus: PaymentStatus;
    contactName: string;
    contactPhone: string;
    deliveryAddress?: string;
    deliveryCity?: string;
    deliveryRegion?: string;
    deliveryPhone?: string;
    pickupNote?: string;
    notes?: string;
    paidAt?: string;
    createdAt: string;
    updatedAt: string;
    buyer: {
      id: string;
      user: {
        id: string;
        fullName: string;
        phone: string;
        avatar?: string;
      };
    };
  };

  items: OrderItem[];

  delivery?: DeliveryInfo;
  rider?: {
    id: string;
    userId: string;
    user: {
      fullName: string;
      phone: string;
      avatar?: string;
    };
  };
  riderAssignments: RiderAssignment[];

  farmerTotal: number;
  farmerItemCount: number;
  farmerUnitCount: number;
}

export interface OrderStats {
  total: number;
  pending: number;
  confirmed: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  active: number;
}

interface OrdersStore {
  orders: Order[];
  currentOrder: Order | null;
  stats: OrderStats | null;
  availableRiders: AvailableRider[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;

  fetchOrders: (status?: OrderStatus) => Promise<void>;
  fetchOrder: (orderId: string) => Promise<void>;
  fetchStats: () => Promise<void>;
  updateStatus: (orderId: string, status: OrderStatus) => Promise<boolean>;
  fetchAvailableRiders: (orderId: string) => Promise<void>;
  assignInAppRider: (
    orderId: string,
    riderId: string,
    deliveryFee: number,
  ) => Promise<boolean>;
  assignExternalRider: (
    orderId: string,
    data: {
      externalRiderName: string;
      externalCompany?: string;
      externalPhone: string;
      deliveryFee: number;
    },
  ) => Promise<boolean>;
  refresh: () => Promise<void>;
  getOrderById: (id: string) => Order | undefined;

  silentFetchOrders: () => Promise<void>;
  silentFetchOrder: (orderId: string) => Promise<void>;
  silentFetchStats: () => Promise<void>;
  silentRefreshAll: () => Promise<void>;
}

export const useOrdersStore = create<OrdersStore>((set, get) => ({
  orders: [],
  currentOrder: null,
  stats: null,
  availableRiders: [],
  loading: false,
  refreshing: false,
  error: null,

  fetchOrders: async (status?: OrderStatus) => {
    try {
      set({ loading: true, error: null });
      const params: any = { page: 1, limit: 50 };
      if (status) params.status = status;

      const response = await apiClient.get("/farmers/orders", { params });
      const orders = response.data?.data || [];
      set({ orders, loading: false });
    } catch (err: any) {
      console.error("Fetch orders error:", err);
      set({
        error: err.response?.data?.message || "Failed to fetch orders",
        loading: false,
      });
    }
  },

  fetchOrder: async (orderId: string) => {
    try {
      set({ loading: true, error: null });
      const response = await apiClient.get(`/farmers/orders/${orderId}`);
      const order = response.data?.data;
      set({ currentOrder: order, loading: false });
    } catch (err: any) {
      console.error("Fetch order error:", err);
      set({
        error: err.response?.data?.message || "Failed to fetch order",
        loading: false,
      });
    }
  },

  fetchStats: async () => {
    try {
      const response = await apiClient.get("/farmers/orders/stats");
      set({ stats: response.data?.data });
    } catch (err: any) {
      console.error("Fetch stats error:", err);
    }
  },
  silentFetchOrders: async () => {
    try {
      const params: any = { page: 1, limit: 50 };
      const response = await apiClient.get("/farmers/orders", { params });
      const orders = response.data?.data || [];
      set({ orders });
    } catch (err: any) {
      console.debug("Silent fetch orders failed:", err?.message);
    }
  },

  silentFetchOrder: async (orderId: string) => {
    try {
      const response = await apiClient.get(`/farmers/orders/${orderId}`);
      const order = response.data?.data;
      if (order) {
        set({ currentOrder: order });
      }
    } catch (err: any) {
      console.debug("Silent fetch order failed:", err?.message);
    }
  },

  silentFetchStats: async () => {
    try {
      const response = await apiClient.get("/farmers/orders/stats");
      set({ stats: response.data?.data });
    } catch (err: any) {
      console.debug("Silent fetch stats failed:", err?.message);
    }
  },

  silentRefreshAll: async () => {
    try {
      const [ordersRes, statsRes] = await Promise.allSettled([
        apiClient.get("/farmers/orders", { params: { page: 1, limit: 50 } }),
        apiClient.get("/farmers/orders/stats"),
      ]);

      const updates: Partial<OrdersStore> = {};

      if (ordersRes.status === "fulfilled") {
        updates.orders = ordersRes.value.data?.data || [];
      }
      if (statsRes.status === "fulfilled") {
        updates.stats = statsRes.value.data?.data;
      }

      if (Object.keys(updates).length > 0) {
        set(updates as any);
      }
    } catch (err: any) {
      console.debug("Silent refresh all failed:", err?.message);
    }
  },

  updateStatus: async (orderId: string, status: OrderStatus) => {
    try {
      set({ loading: true, error: null });
      await apiClient.patch(`/farmers/orders/${orderId}/status`, { status });

      const { silentFetchOrder, silentFetchOrders, silentFetchStats } = get();
      await Promise.all([
        silentFetchOrder(orderId),
        silentFetchOrders(),
        silentFetchStats(),
      ]);

      set({ loading: false });
      return true;
    } catch (err: any) {
      console.error("Update status error:", err);
      set({
        error: err.response?.data?.message || "Failed to update status",
        loading: false,
      });
      return false;
    }
  },

  fetchAvailableRiders: async (orderId: string) => {
    try {
      set({ loading: true });
      const response = await apiClient.get(
        `/farmers/orders/${orderId}/available-riders`,
      );
      set({
        availableRiders: response.data?.data || [],
        loading: false,
      });
    } catch (err: any) {
      console.error("Fetch riders error:", err);
      set({ availableRiders: [], loading: false });
    }
  },

  assignInAppRider: async (
    orderId: string,
    riderId: string,
    deliveryFee: number,
  ) => {
    try {
      set({ loading: true, error: null });
      await apiClient.post(`/farmers/orders/${orderId}/assign-rider`, {
        riderId,
        deliveryFee,
      });

      await get().silentFetchOrder(orderId);
      set({ loading: false });
      return true;
    } catch (err: any) {
      console.error("Assign rider error:", err);
      set({
        error: err.response?.data?.message || "Failed to assign rider",
        loading: false,
      });
      return false;
    }
  },

  assignExternalRider: async (orderId, data) => {
    try {
      set({ loading: true, error: null });
      await apiClient.post(
        `/farmers/orders/${orderId}/assign-external-rider`,
        data,
      );

      await get().silentFetchOrder(orderId);
      set({ loading: false });
      return true;
    } catch (err: any) {
      console.error("Assign external rider error:", err);
      set({
        error: err.response?.data?.message || "Failed to assign rider",
        loading: false,
      });
      return false;
    }
  },

  refresh: async () => {
    set({ refreshing: true });
    await Promise.all([get().fetchOrders(), get().fetchStats()]);
    set({ refreshing: false });
  },

  getOrderById: (id: string) => {
    return get().orders.find((o) => o.orderId === id);
  },
}));
