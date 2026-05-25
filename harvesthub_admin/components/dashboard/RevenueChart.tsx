"use client";

import Card from "@/components/ui/Card";
import { RevenueChartData } from "@/lib/api/dashboard";

interface RevenueChartProps {
  data: RevenueChartData[];
}

export default function RevenueChart({ data }: RevenueChartProps) {
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <Card className="lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">
          Revenue Overview
        </h3>
      </div>
      <div className="flex items-end gap-2" style={{ height: 220 }}>
        {data.map((item, index) => (
          <div key={index} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs font-medium text-gray-700">
              GH₵
              {item.revenue >= 1000
                ? `${(item.revenue / 1000).toFixed(1)}k`
                : item.revenue.toFixed(0)}
            </span>
            <div
              className="w-full rounded-t-md bg-primary-500 transition-all hover:bg-primary-600"
              style={{
                height: `${Math.max((item.revenue / maxRevenue) * 180, 4)}px`,
              }}
            />
            <span className="text-xs text-gray-500">{item.month}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
