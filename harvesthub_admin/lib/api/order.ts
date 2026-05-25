import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL;

function getAuthHeaders() {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("adminToken") : null;

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export interface OrdersQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  payment?: string;
  search?: string;
}

export async function fetchAdminOrders(params: OrdersQueryParams) {
  const queryParams = new URLSearchParams();

  if (params.page) queryParams.set("page", params.page.toString());
  if (params.limit) queryParams.set("limit", params.limit.toString());
  if (params.status && params.status !== "all")
    queryParams.set("status", params.status);
  if (params.payment) queryParams.set("payment", params.payment);
  if (params.search) queryParams.set("search", params.search);

  const response = await axios.get(
    `${API_BASE}/api/admins/orders?${queryParams.toString()}`,
    { headers: getAuthHeaders() },
  );

  return response.data;
}

export async function fetchAdminOrderById(orderId: string) {
  const response = await axios.get(`${API_BASE}/api/admins/orders/${orderId}`, {
    headers: getAuthHeaders(),
  });

  return response.data;
}

export async function updateOrderStatus(orderId: string, status: string) {
  const response = await axios.patch(
    `${API_BASE}/api/admins/orders/${orderId}/status`,
    { status: status.toUpperCase() },
    { headers: getAuthHeaders() },
  );

  return response.data;
}
