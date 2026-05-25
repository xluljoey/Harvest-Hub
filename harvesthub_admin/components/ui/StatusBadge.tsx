import { cn, getStatusColor } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const POSITIVE_STATUSES = [
  "active",
  "delivered",
  "paid",
  "verified",
  "published",
  "completed",
];

const WARNING_STATUSES = [
  "pending",
  "pending_review",
  "flagged",
  "draft",
  "offline",
];

const NEGATIVE_STATUSES = [
  "cancelled",
  "failed",
  "suspended",
  "rejected",
  "removed",
  "out_of_stock",
];

const INFO_STATUSES = ["shipped", "confirmed", "refunded", "archived"];

function getDotColor(status: string) {
  if (POSITIVE_STATUSES.includes(status)) return "bg-emerald-500";
  if (WARNING_STATUSES.includes(status)) return "bg-amber-500";
  if (NEGATIVE_STATUSES.includes(status)) return "bg-red-500";
  if (INFO_STATUSES.includes(status)) return "bg-blue-500";
  return "bg-gray-500";
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const displayStatus = status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        getStatusColor(status),
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", getDotColor(status))} />
      {displayStatus}
    </span>
  );
}
