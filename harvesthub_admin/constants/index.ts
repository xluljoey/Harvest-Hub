import {
  ClipboardDocumentListIcon,
  CreditCardIcon,
  HomeIcon,
  ShoppingBagIcon,
  StarIcon,
  TruckIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";

export const SIDEBAR_LINKS = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: HomeIcon,
  },

  {
    label: "Buyers",
    href: "/dashboard/users",
    icon: UserGroupIcon,
   
  },
  {
    label: "Farmers",
    href: "/dashboard/farmers",
    icon: TruckIcon,
  },
  {
    label: "Riders",
    href: "/dashboard/riders",
    icon: TruckIcon,
  },
  {
    label: "Products",
    href: "/dashboard/products",
    icon: ShoppingBagIcon,
  },
  {
    label: "Orders",
    href: "/dashboard/orders",
    icon: ClipboardDocumentListIcon,
    
  },

  {
    label: "Transactions",
    href: "/dashboard/transactions",
    icon: CreditCardIcon,
  },
  {
    label: "Reviews",
    href: "/dashboard/reviews",
    icon: StarIcon,
  },
];

export const ORDER_STATUSES = [
  { value: "all", label: "All Orders", color: "gray" },
  { value: "pending", label: "Pending", color: "yellow" },
  { value: "confirmed", label: "Confirmed", color: "blue" },
  { value: "shipped", label: "Shipped", color: "indigo" },
  { value: "delivered", label: "Delivered", color: "green" },
  { value: "cancelled", label: "Cancelled", color: "red" },
] as const;

export const PAYMENT_STATUSES = [
  { value: "paid", label: "Paid", color: "green" },
  { value: "pending", label: "Pending", color: "yellow" },
  { value: "failed", label: "Failed", color: "red" },
  { value: "refunded", label: "Refunded", color: "purple" },
] as const;

export const USER_STATUSES = [
  { value: "active", label: "Active", color: "green" },
  { value: "inactive", label: "Inactive", color: "gray" },
  { value: "suspended", label: "Suspended", color: "red" },
] as const;

export const FARMER_STATUSES = [
  { value: "active", label: "Active", color: "green" },
  { value: "pending", label: "Pending Review", color: "yellow" },
  { value: "suspended", label: "Suspended", color: "red" },
  { value: "rejected", label: "Rejected", color: "gray" },
] as const;

export const RIDER_STATUSES = [
  { value: "active", label: "Active", color: "green" },
  { value: "pending", label: "Pending Approval", color: "yellow" },
  { value: "suspended", label: "Suspended", color: "red" },
  { value: "offline", label: "Offline", color: "gray" },
] as const;

export const MOCK_REVENUE_DATA = [
  { name: "Jan", value: 4200, previousValue: 3800 },
  { name: "Feb", value: 5100, previousValue: 4200 },
  { name: "Mar", value: 4800, previousValue: 4500 },
  { name: "Apr", value: 6200, previousValue: 5100 },
  { name: "May", value: 7500, previousValue: 5800 },
  { name: "Jun", value: 8100, previousValue: 6200 },
  { name: "Jul", value: 7800, previousValue: 7000 },
  { name: "Aug", value: 9200, previousValue: 7500 },
  { name: "Sep", value: 8600, previousValue: 7800 },
  { name: "Oct", value: 10200, previousValue: 8200 },
  { name: "Nov", value: 11500, previousValue: 9000 },
  { name: "Dec", value: 12800, previousValue: 10200 },
];

export const MOCK_ORDERS_CHART_DATA = [
  { name: "Mon", value: 45 },
  { name: "Tue", value: 62 },
  { name: "Wed", value: 55 },
  { name: "Thu", value: 78 },
  { name: "Fri", value: 90 },
  { name: "Sat", value: 120 },
  { name: "Sun", value: 85 },
];

export const MOCK_CATEGORY_DATA = [
  { name: "Vegetables", value: 35 },
  { name: "Fruits", value: 25 },
  { name: "Grains", value: 20 },
  { name: "Tubers", value: 12 },
  { name: "Others", value: 8 },
];
