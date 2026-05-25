"use client";

import Avatar from "@/components/ui/Avatar";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/ui/StatusBadge";
import { RecentOrder } from "@/lib/api/dashboard";
import { formatDate } from "@/lib/utils";

interface RecentOrdersProps {
  orders: RecentOrder[];
}

export default function RecentOrders({ orders }: RecentOrdersProps) {
  return (
    <Card className="lg:col-span-2" padding="none">
      <div className="border-b border-gray-100 px-6 py-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Orders</h3>
      </div>
      <div className="divide-y divide-gray-50">
        {orders.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-400">
            No recent orders
          </div>
        ) : (
          orders.map((order) => (
            <div
              key={order.id}
              className="flex items-center gap-3 px-6 py-3 transition-colors hover:bg-gray-50/50"
            >
              <Avatar
                src={order.customerAvatar || ""}
                name={order.customerName}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-900">
                  {order.customerName}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {order.itemSummary || `${order.itemCount} items`}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">
                  GH₵ {order.totalAmount.toFixed(2)}
                </p>
                <p className="text-xs text-gray-400">
                  {formatDate(order.createdAt)}
                </p>
              </div>
              <StatusBadge status={order.status.toLowerCase()} />
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
