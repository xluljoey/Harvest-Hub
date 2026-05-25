"use client";

import Card from "@/components/ui/Card";
import { OrdersChartData } from "@/lib/api/dashboard";

interface OrdersChartProps {
  data: OrdersChartData[];
}

const STATUS_COLORS: Record<string, string> = {
  delivered: "bg-emerald-500",
  confirmed: "bg-blue-500",
  shipped: "bg-amber-500",
  pending: "bg-gray-400",
  cancelled: "bg-red-400",
};

export default function OrdersChart({ data }: OrdersChartProps) {
  const totals = data.map(
    (d) => d.pending + d.confirmed + d.shipped + d.delivered + d.cancelled,
  );
  const maxTotal = Math.max(...totals, 1);

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          Orders by Status
        </h3>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <div key={status} className="flex items-center gap-1.5">
            <div className={`h-2.5 w-2.5 rounded-full ${color}`} />
            <span className="text-xs capitalize text-gray-500">{status}</span>
          </div>
        ))}
      </div>

      <div className="flex items-end gap-3" style={{ height: 180 }}>
        {data.map((item, index) => {
          const total =
            item.pending +
            item.confirmed +
            item.shipped +
            item.delivered +
            item.cancelled;
          const heightPct = total > 0 ? (total / maxTotal) * 160 : 4;

          return (
            <div
              key={index}
              className="flex flex-1 flex-col items-center gap-1"
            >
              <span className="text-xs font-medium text-gray-600">{total}</span>
              <div
                className="flex w-full flex-col-reverse overflow-hidden rounded-t-md"
                style={{ height: `${heightPct}px` }}
              >
                {item.delivered > 0 && (
                  <div
                    className="bg-emerald-500"
                    style={{ flex: item.delivered }}
                  />
                )}
                {item.confirmed > 0 && (
                  <div
                    className="bg-blue-500"
                    style={{ flex: item.confirmed }}
                  />
                )}
                {item.shipped > 0 && (
                  <div
                    className="bg-amber-500"
                    style={{ flex: item.shipped }}
                  />
                )}
                {item.pending > 0 && (
                  <div className="bg-gray-400" style={{ flex: item.pending }} />
                )}
                {item.cancelled > 0 && (
                  <div
                    className="bg-red-400"
                    style={{ flex: item.cancelled }}
                  />
                )}
              </div>
              <span className="text-xs text-gray-500">{item.month}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
