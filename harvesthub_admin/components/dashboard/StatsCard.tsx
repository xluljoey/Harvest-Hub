import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import { ArrowDownIcon, ArrowUpIcon } from "@heroicons/react/24/solid";

interface StatsCardProps {
  title: string;
  value: number;
  growth: number;
  icon: React.ReactNode;
  isCurrency?: boolean;
  color: "green" | "blue" | "orange" | "purple" | "red";
}

const colorStyles = {
  green: {
    bg: "bg-emerald-50",
    icon: "bg-emerald-100 text-emerald-600",
    border: "border-emerald-100",
  },
  blue: {
    bg: "bg-blue-50",
    icon: "bg-blue-100 text-blue-600",
    border: "border-blue-100",
  },
  orange: {
    bg: "bg-orange-50",
    icon: "bg-orange-100 text-orange-600",
    border: "border-orange-100",
  },
  purple: {
    bg: "bg-purple-50",
    icon: "bg-purple-100 text-purple-600",
    border: "border-purple-100",
  },
  red: {
    bg: "bg-red-50",
    icon: "bg-red-100 text-red-600",
    border: "border-red-100",
  },
};

export default function StatsCard({
  title,
  value,
  growth,
  icon,
  isCurrency = false,
  color,
}: StatsCardProps) {
  const isPositive = growth >= 0;
  const colors = colorStyles[color];

  return (
    <div className={cn("card group cursor-default border", colors.border)}>
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-3xl font-bold text-gray-900">
            {isCurrency ? formatCurrency(value) : formatNumber(value)}
          </p>
          <div className="flex items-center gap-1.5">
            <div
              className={cn(
                "flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold",
                isPositive
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-red-100 text-red-700"
              )}
            >
              {isPositive ? (
                <ArrowUpIcon className="h-3 w-3" />
              ) : (
                <ArrowDownIcon className="h-3 w-3" />
              )}
              {Math.abs(growth)}%
            </div>
            <span className="text-xs text-gray-400">vs last month</span>
          </div>
        </div>
        <div
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-2xl transition-transform group-hover:scale-110",
            colors.icon
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}