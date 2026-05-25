"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import {
  fetchAdminOrderById,
  fetchAdminOrders,
  OrdersQueryParams,
  updateOrderStatus,
} from "@/lib/api/order";
import { AxiosError } from "axios";

interface Farmer {
  id: string;
  name: string;
  avatar: string | null;
  farm: string;
  phone: string;
  location: string;
  region: string;
}

interface FarmerPayment {
  id: string;
  farmerId: string;
  farmerName: string;
  farmName: string;
  farmerAvatar: string | null;
  farmerPhone: string;
  farmerLocation: string;
  amount: number;
  paymentStatus: string;
  paymentReference: string;
  transactionId: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface OrderItem {
  id: string;
  productId: string;
  name: string;
  image: string;
  quantity: number;
  unit: string;
  priceAtPurchase: number;
  farmerId: string;
  farmerName: string;
  farmName: string;
}

interface FarmerTimeline {
  farmerId: string;
  farmerName: string;
  farmName: string;
  steps: {
    label: string;
    done: boolean;
    date?: string;
  }[];
}

interface SegmentRider {
  id: string;
  name: string;
  avatar: string | null;
  phone: string;
  vehicle?: string;
  vehiclePlate?: string;
}

interface FarmerSegment {
  id: string;
  status: string;
  deliveryStatus: string | null;
  riderType: string | null;
  externalRiderName: string | null;
  externalCompany: string | null;
  externalPhone: string | null;
  assignedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
}

interface FarmerDelivery {
  id: string;
  status: string;
  riderType: string;
  externalRiderName: string | null;
  externalCompany: string | null;
  externalPhone: string | null;
  assignedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  rider: {
    id: string;
    name: string;
    avatar: string | null;
    phone: string;
    vehicle: string;
    vehiclePlate: string;
  } | null;
}

interface FarmerGroup {
  farmer: Farmer;
  items: OrderItem[];
  subtotal: number;
  payment: FarmerPayment | null;
  timeline: FarmerTimeline | null;
  segment: FarmerSegment | null;
  delivery: FarmerDelivery | null;
  rider: SegmentRider | null;
}

interface Order {
  id: string;
  orderNumber: string;
  buyer: {
    id: string;
    name: string;
    avatar: string | null;
    email: string;
    phone: string;
  };
  farmer?: Farmer;
  farmers?: Farmer[];
  farmerGroups?: FarmerGroup[];
  farmerPayments?: FarmerPayment[];
  rider?: {
    id: string;
    name: string;
    avatar: string | null;
    phone: string;
    vehicle: string;
    vehiclePlate: string;
  } | null;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: string;
  payment: string;
  paymentMethod: string;
  paymentReference: string;
  paidAt: string | null;
  fulfillmentType: string;
  deliveryAddress: {
    label: string;
    address: string;
    region: string;
    city: string;
  };
  timeline?: {
    label: string;
    date: string;
    completed: boolean;
  }[];
  note: string;
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ApiErrorResponse {
  message?: string;
}

interface UseOrdersReturn {
  orders: Order[];
  pagination: Pagination;
  counts: Record<string, number>;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useOrders(params: OrdersQueryParams): UseOrdersReturn {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(params.search || "", 400);

  const paramsRef = useRef(params);
  paramsRef.current = params;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const currentParams = paramsRef.current;
      const response = await fetchAdminOrders({
        page: currentParams.page,
        limit: currentParams.limit,
        status: currentParams.status,
        payment: currentParams.payment,
        search: debouncedSearch,
      });

      if (response.success) {
        setOrders(response.data.orders);
        setPagination(response.data.pagination);
        setCounts(response.data.counts);
      } else {
        setError("Failed to fetch orders");
      }
    } catch (err: unknown) {
      console.error("Error fetching orders:", err);

      if (err instanceof AxiosError) {
        const serverMessage = (err.response?.data as ApiErrorResponse)?.message;
        setError(serverMessage || err.message || "Failed to fetch orders");
      } else if (err instanceof Error) {
        setError(err.message || "Failed to fetch orders");
      } else {
        setError("Failed to fetch orders");
      }
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchData();
  }, [
    params.page,
    params.limit,
    params.status,
    params.payment,
    debouncedSearch,
    fetchData,
  ]);

  return {
    orders,
    pagination,
    counts,
    loading,
    error,
    refetch: fetchData,
  };
}

export function useOrder(orderId: string | null) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = useCallback(async () => {
    if (!orderId) {
      setOrder(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetchAdminOrderById(orderId);

      if (response.success) {
        setOrder(response.data || null);
      } else {
        throw new Error(response.message || "Failed to fetch order");
      }
    } catch (err: unknown) {
      console.error("Error fetching order:", err);

      if (err instanceof AxiosError) {
        const serverMessage = err.response?.data?.message;
        setError(serverMessage || err.message || "Failed to fetch order");
      } else if (err instanceof Error) {
        setError(err.message || "Failed to fetch order");
      } else {
        setError("Failed to fetch order");
      }
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const updateOrder = async (updates: {
    status?: string;
    paymentStatus?: string;
    note?: string;
  }) => {
    if (!orderId) return { success: false, error: "No order ID" };

    try {
      if (updates.status) {
        const response = await updateOrderStatus(orderId, updates.status);

        if (response.success) {
          await fetchOrder();
          return { success: true };
        } else {
          throw new Error(response.message || "Failed to update order");
        }
      }

      return { success: true };
    } catch (err) {
      const message =
        err instanceof AxiosError
          ? err.response?.data?.message || err.message
          : err instanceof Error
            ? err.message
            : "Failed to update order";
      return { success: false, error: message };
    }
  };

  return {
    order,
    loading,
    error,
    refetch: fetchOrder,
    updateOrder,
  };
}

export type {
  Order,
  Farmer,
  FarmerPayment,
  FarmerGroup,
  FarmerTimeline,
  FarmerSegment,
  FarmerDelivery,
  SegmentRider,
  OrderItem,
  Pagination,
};
