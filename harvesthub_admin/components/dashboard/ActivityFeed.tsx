"use client";

import Card from "@/components/ui/Card";
import { ActivityItem } from "@/lib/api/dashboard";
import {
  CheckCircleIcon,
  ShoppingBagIcon,
  TruckIcon,
  UserPlusIcon,
} from "@heroicons/react/24/outline";

interface ActivityFeedProps {
  activities: ActivityItem[];
}

const ICON_MAP: Record<string, React.ReactNode> = {
  "shopping-bag": <ShoppingBagIcon className="h-4 w-4" />,
  "user-plus": <UserPlusIcon className="h-4 w-4" />,
  truck: <TruckIcon className="h-4 w-4" />,
  "check-circle": <CheckCircleIcon className="h-4 w-4" />,
};

const TYPE_COLORS: Record<string, string> = {
  ORDER: "bg-blue-50 text-blue-600",
  USER: "bg-purple-50 text-purple-600",
  DELIVERY: "bg-emerald-50 text-emerald-600",
  PRODUCT: "bg-amber-50 text-amber-600",
};

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <Card padding="none">
      <div className="border-b border-gray-100 px-6 py-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
      </div>
      <div className="divide-y divide-gray-50">
        {activities.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-400">
            No recent activity
          </div>
        ) : (
          activities.map((activity) => (
            <div key={activity.id} className="flex gap-3 px-6 py-3">
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  TYPE_COLORS[activity.type] || "bg-gray-50 text-gray-500"
                }`}
              >
                {ICON_MAP[activity.icon || ""] || (
                  <ShoppingBagIcon className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900">
                  {activity.title}
                </p>
                <p className="mt-0.5 truncate text-xs text-gray-500">
                  {activity.description}
                </p>
              </div>
              <span className="shrink-0 text-xs text-gray-400">
                {timeAgo(activity.timestamp)}
              </span>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
