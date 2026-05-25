import { OrderItem } from "@/types";
import apiClient from "./clients";

export interface FarmerInfo {
  id: string;
  farmName: string;
  location: string;
  region: string;
  userId: string;
  user: {
    fullName: string;
    phone: string;
    avatar?: string;
  };
}

export interface SegmentInfo {
  id: string;
  status: string;
  deliveryStatus: string | null;
  totalAmount: number;
  riderType: string | null;
  externalRiderName: string | null;
  externalCompany: string | null;
  externalPhone: string | null;
  assignedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
}

export interface OrderItemWithFarmer {
  id: string;
  quantity: number;
  priceAtPurchase: number;
  product: {
    id: string;
    name: string;
    images: string[];
    unit: string;
    farmerProfileId: string;
    farmerProfile: FarmerInfo;
  };
}

export interface FarmerPaymentInfo {
  id: string;
  farmerId: string;
  farmerName: string;
  farmName: string;
  amount: number;
  paymentStatus: string;
  paidAt?: string;
}

export interface TimelineStep {
  label: string;
  done: boolean;
  date?: string;
}

export interface DeliveryInfo {
  id: string;
  status: string;
  riderType: "in_app" | "external";
  externalRiderName?: string;
  externalCompany?: string;
  externalPhone?: string;
  assignedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  rider?: {
    id: string;
    userId: string;
    name: string;
    avatar?: string;
    phone: string;
    vehicle?: string;
    vehiclePlate?: string;
  };
}

export interface RiderInfo {
  id: string;
  name: string;
  avatar?: string;
  phone: string;
}

export interface FarmerGroup {
  segment: SegmentInfo;
  farmer: {
    id: string;
    name: string;
    avatar: string;
    farm: string;
    phone: string;
    location: string;
  };
  items: {
    id: string;
    productId: string;
    name: string;
    image: string;
    quantity: number;
    unit: string;
    priceAtPurchase: number;
  }[];
  subtotal: number;
  rider: {
    id: string;
    name: string;
    avatar: string | null;
    phone: string;
  } | null;
  delivery: {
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
      userId: string;
      name: string;
      avatar: string | null;
      phone: string;
      vehicle?: string;
      vehiclePlate?: string;
    } | null;
  } | null;
  payment: {
    id: string;
    amount: number;
    paymentStatus: string;
    paidAt: string | null;
  } | null;
  timeline: TimelineStep[];
}

export interface CheckoutPayload {
  fulfillmentType: "DELIVERY" | "PICKUP";
  contactName: string;
  contactPhone: string;
  notes?: string;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryRegion?: string;
  deliveryPhone?: string;
  pickupNote?: string;
  momoProvider: "MTN" | "VODAFONE" | "AIRTELTIGO";
  momoNumber: string;
}

export interface OrderDetail {
  id: string;
  totalAmount: number;
  overallStatus: string;
  fulfillmentType: string;
  contactName: string;
  contactPhone: string;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryRegion?: string;
  deliveryPhone?: string;
  pickupNote?: string;
  paymentStatus: string;
  paymentReference?: string;
  notes?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;

  items?: OrderItem[];
  farmerGroups: FarmerGroup[];
  farmerPayments?: FarmerPaymentInfo[];
  delivery?: DeliveryInfo;
}

export interface FarmerSegmentStatus {
  segmentId: string;
  farmerId: string;
  farmerName: string;
  farmName: string;
  status: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
  deliveryStatus: string | null;
  totalAmount: number;
  items: {
    id: string;
    quantity: number;
    priceAtPurchase: number;
    product: {
      id: string;
      name: string;
      images: string[];
      unit: string;
    };
  }[];
  subtotal: number;
  delivery?: {
    id: string;
    status: string;
    riderType?: "in_app" | "external";
    externalRiderName?: string;
    externalPhone?: string;
    rider?: {
      id: string;
      name: string;
      phone: string;
    };
  };
}

export interface OrderListItem {
  id: string;
  totalAmount: number;
  overallStatus: string;
  fulfillmentType: string;
  paymentStatus: string;
  createdAt: string;
  updatedAt: string;
  farmerCount: number;
  itemCount: number;

  segments: {
    id: string;
    farmerProfileId: string;
    status: string;
    deliveryStatus: string | null;
    totalAmount: number;
    farmerProfile?: {
      id: string;
      farmName: string;
      location: string;
      user: {
        fullName: string;
      }
    }
  }[];
  

  items: {
    id: string;
    quantity: number;
    priceAtPurchase: number;
    product: {
      id: string;
      name: string;
      images: string[];
      unit: string;
      farmerProfileId: string;
    };
  }[];
}

export interface CheckoutResponse {
  order: {
    id: string;
    totalAmount: number;
    subtotal: number;
    deliveryFee: number;
    overallStatus: string;
    fulfillmentType: string;
  };
  payment: {
    reference: string;
    status: "PENDING" | "SUCCESS" | "FAILED";
    message: string;
  };
}

export interface PaymentVerificationResponse {
  success: boolean;
  order: {
    id: string;
    overallStatus: string | null;
    paymentStatus: string;
    totalAmount: number;
  };
  payment: {
    status: "PENDING" | "PAID" | "FAILED";
    reference: string;
  };
}

export const checkout = async (payload: CheckoutPayload) => {
  const response = await apiClient.post<{
    success: boolean;
    message: string;
    data: CheckoutResponse;
  }>("/orders/checkout", payload);
  return response.data;
};

export const verifyPayment = async (reference: string, orderId: string) => {
  const response = await apiClient.post<{
    success: boolean;
    message: string;
    data: PaymentVerificationResponse;
  }>("/orders/verify-payment", { reference, orderId });
  return response.data;
};

export const getOrders = async (params?: {
  status?: string;
  paymentStatus?: string;
  page?: number;
  limit?: number;
}) => {
  const response = await apiClient.get<{
    success: boolean;
    message: string;
     data: OrderListItem[];  
    pagination: {          
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  }>("/orders", { params });
  return response.data;
};

export const getOrder = async (orderId: string) => {
  const response = await apiClient.get<{
    success: boolean;
    message: string;
    data: OrderDetail;
  }>(`/orders/${orderId}`);
  return response.data;
};
