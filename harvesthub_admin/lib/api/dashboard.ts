import apiClient from "./client";

export interface DashboardStats {
  totalRevenue: number;
  revenueGrowth: number;
  totalOrders: number;
  orderGrowth: number;
  totalUsers: number;
  userGrowth: number;
  activeFarmers: number;
  farmerGrowth: number;
  totalRiders: number;
  totalProducts: number;
  pendingProducts: number;
  pendingOrders: number;
  activeDeliveries: number;
}

export interface RevenueChartData {
  month: string;
  revenue: number;
  orders: number;
}

export interface OrdersChartData {
  month: string;
  pending: number;
  confirmed: number;
  shipped: number;
  delivered: number;
  cancelled: number;
}

export interface RecentOrder {
  id: string;
  customerName: string;
  customerAvatar: string | null;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  fulfillmentType: string;
  itemCount: number;
  itemSummary: string;
  createdAt: string;
}

export interface TopProduct {
  productId: string;
  name: string;
  image: string | null;
  category: string | null;
  price: number;
  unit: string;
  farmName: string;
  averageRating: number;
  totalReviews: number;
  totalQuantitySold: number;
  totalOrders: number;
}

export interface ActivityItem {
  id: string;
  type: string;
  title: string;
  description: string;
  timestamp: string;
  icon?: string;
}

export interface DashboardData {
  stats: DashboardStats;
  revenueChart: RevenueChartData[];
  ordersChart: OrdersChartData[];
  recentOrders: RecentOrder[];
  topProducts: TopProduct[];
  activityFeed: ActivityItem[];
}

export async function getDashboard(): Promise<DashboardData> {
  const res = await apiClient.get<{ success: boolean; data: DashboardData }>(
    "/api/dashboard",
  );
  return res.data.data;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const res = await apiClient.get<{ success: boolean; data: DashboardStats }>(
    "/api/dashboard/stats",
  );
  return res.data.data;
}

export async function getRevenueChart(
  period?: string,
): Promise<RevenueChartData[]> {
  const params = period ? { period } : {};
  const res = await apiClient.get<{
    success: boolean;
    data: RevenueChartData[];
  }>("/api/dashboard/revenue-chart", { params });
  return res.data.data;
}

export async function getOrdersChart(): Promise<OrdersChartData[]> {
  const res = await apiClient.get<{
    success: boolean;
    data: OrdersChartData[];
  }>("/api/dashboard/orders-chart");
  return res.data.data;
}

export async function getRecentOrders(limit?: number): Promise<RecentOrder[]> {
  const params = limit ? { limit } : {};
  const res = await apiClient.get<{ success: boolean; data: RecentOrder[] }>(
    "/api/dashboard/recent-orders",
    { params },
  );
  return res.data.data;
}

export async function getTopProducts(limit?: number): Promise<TopProduct[]> {
  const params = limit ? { limit } : {};
  const res = await apiClient.get<{ success: boolean; data: TopProduct[] }>(
    "/api/dashboard/top-products",
    { params },
  );
  return res.data.data;
}

export async function getActivityFeed(limit?: number): Promise<ActivityItem[]> {
  const params = limit ? { limit } : {};
  const res = await apiClient.get<{ success: boolean; data: ActivityItem[] }>(
    "/api/dashboard/activity-feed",
    { params },
  );
  return res.data.data;
}
