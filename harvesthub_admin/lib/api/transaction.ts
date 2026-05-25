import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL;

function getAuthHeaders() {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("adminToken")
      : null;

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export interface TransactionsQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  type?: string;
  search?: string;
}

export interface FarmerPayment {
  id: string;
  farmerId: string;
  farmerName: string;
  farmName: string;
  amount: number;
  status: "UNPAID" | "PENDING" | "PAID" | "FAILED";
  reference: string;
  transactionId: string | null;
  momoProvider: string | null;
  momoNumber: string | null;
  paidAt: string | null;
}

export interface Farmer {
  id: string;
  name: string;
  avatar: string;
  farm: string;
  phone: string;
  location: string;
  momoProvider: string | null;
  momoNumber: string | null;
  momoName: string | null;
}

export interface TransactionBreakdown {
  subtotal: number;
  platformFee: number;
  momoProcessingFee: number;
  farmerPayout: number;
  riderPayout: number;
}

export interface TimelineStep {
  label: string;
  date: string;
  completed: boolean;
}

export interface Transaction {
  id: string;
  orderId: string;
  orderNumber: string;
  customer: {
    name: string;
    avatar: string;
    email: string;
    phone: string;
  };
  farmer: {
    name: string;
    avatar: string;
    farm: string;
    phone: string;
    location: string;
  };
  farmers: Farmer[];
  amount: number;
  fee: number;
  net: number;
  method: string;
  provider: string;
  accountNumber: string;
  status: string;
  type: string;
  reference: string;
  description: string;
  date: string;
  completedAt: string;
  items: {
    name: string;
    quantity: number;
    unit: string;
    price: number;
  }[];
  breakdown: TransactionBreakdown;
  farmerPayments: FarmerPayment[];
  timeline: TimelineStep[];
  failureReason?: string;
  refundReason?: string;
}

export interface VerificationResult {
  total: number;
  successful: number;
  failed: number;
  stillPending: number;
}

export interface SinglePaymentVerificationResult {
  id: string;
  orderId: string;
  farmerProfileId: string;
  amount: number;
  status: "UNPAID" | "PENDING" | "PAID" | "FAILED";
  transactionId: string | null;
  paidAt: string | null;
}

export async function fetchAdminTransactions(
  params: TransactionsQueryParams
) {
  const queryParams = new URLSearchParams();

  if (params.page) queryParams.set("page", params.page.toString());
  if (params.limit) queryParams.set("limit", params.limit.toString());
  if (params.status && params.status !== "all")
    queryParams.set("status", params.status);
  if (params.type) queryParams.set("type", params.type);
  if (params.search) queryParams.set("search", params.search);

  const response = await axios.get(
    `${API_BASE}/api/admin/transactions?${queryParams.toString()}`,
    { headers: getAuthHeaders() }
  );

  return response.data;
}

export async function fetchAdminTransactionById(transactionId: string) {
  const response = await axios.get(
    `${API_BASE}/api/admin/transactions/${transactionId}`,
    { headers: getAuthHeaders() }
  );

  return response.data;
}

export async function verifyAllPendingFarmerPayments() {
  const response = await axios.post(
    `${API_BASE}/api/admin/payments/verify-all`,
    {},
    { headers: getAuthHeaders() }
  );

  return response.data;
}

export async function verifySingleFarmerPayment(paymentId: string) {
  const response = await axios.post(
    `${API_BASE}/api/admin/payments/${paymentId}/verify`,
    {},
    { headers: getAuthHeaders() }
  );

  return response.data;
}

export async function fetchPendingFarmerPayments(params?: {
  page?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();

  if (params?.page) queryParams.set("page", params.page.toString());
  if (params?.limit) queryParams.set("limit", params.limit.toString());

  const response = await axios.get(
    `${API_BASE}/api/admin/payments/pending?${queryParams.toString()}`,
    { headers: getAuthHeaders() }
  );

  return response.data;
}