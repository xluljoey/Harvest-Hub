export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatar: string;
  role: "buyer" | "farmer" | "admin";
  status: "active" | "inactive" | "suspended";
  joinedDate: string;
  totalOrders: number;
  totalSpent: number;
}

export interface Farmer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatar: string;
  farmName: string;
  location: string;
  status: "active" | "pending" | "suspended" | "rejected";
  rating: number;
  totalProducts: number;
  totalSales: number;
  totalRevenue: number;
  joinedDate: string;
  verificationStatus: "verified" | "pending" | "unverified";
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  category: string;
  image: string;
  farmerId: string;
  farmerName: string;
  stock: number;
  status: "active" | "inactive" | "out_of_stock" | "pending_review";
  rating: number;
  totalSold: number;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerAvatar: string;
  farmerId: string;
  farmerName: string;
  items: OrderItem[];
  status: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
  total: number;
  paymentMethod: string;
  paymentStatus: "paid" | "pending" | "failed" | "refunded";
  deliveryAddress: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  price: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  description: string;
  productCount: number;
  status: "active" | "inactive";
}

export interface Transaction {
  id: string;
  orderId: string;
  type: "payment" | "refund" | "payout";
  amount: number;
  status: "completed" | "pending" | "failed";
  method: string;
  date: string;
  reference: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  productId: string;
  productName: string;
  farmerId: string;
  farmerName: string;
  rating: number;
  comment: string;
  status: "published" | "pending" | "flagged" | "removed";
  createdAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalFarmers: number;
  totalOrders: number;
  totalRevenue: number;
  activeProducts: number;
  pendingOrders: number;
  usersGrowth: number;
  farmersGrowth: number;
  ordersGrowth: number;
  revenueGrowth: number;
}

export interface Activity {
  id: string;
  type: "order" | "user" | "farmer" | "product" | "review";
  message: string;
  timestamp: string;
  avatar?: string;
}

export interface ChartData {
  name: string;
  value: number;
  previousValue?: number;
}

export type SortDirection = "asc" | "desc";

export interface TableColumn<T> {
  key: keyof T | string;
  label: string;
  sortable?: boolean;
  render?: (item: T) => React.ReactNode;
}
