/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/ui/SearchBar";
import StatusBadge from "@/components/ui/StatusBadge";
import Tabs from "@/components/ui/Tabs";
import { ORDER_STATUSES } from "@/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  useOrders,
  Order,
  Farmer,
  FarmerTimeline,
  FarmerGroup,
  useOrder,
} from "@/hooks/useOrders";
import {
  BanknotesIcon,
  CheckCircleIcon,
  ClockIcon,
  CreditCardIcon,
  CubeIcon,
  EyeIcon,
  MapPinIcon,
  PhoneIcon,
  TruckIcon,
  UserIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  UsersIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowPathIcon,
  BuildingOfficeIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import Image from "next/image";
import { useState, useEffect } from "react";

const ITEMS_PER_PAGE = 10;
const SKELETON_ROWS = 5;

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
        <tr key={`skeleton-row-${i}`} className="animate-pulse">
          <td className="table-cell">
            <div className="h-4 w-28 rounded bg-gray-200" />
            <div className="mt-1 h-3 w-16 rounded bg-gray-100" />
          </td>
          <td className="table-cell">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-gray-200" />
              <div className="h-4 w-24 rounded bg-gray-200" />
            </div>
          </td>
          <td className="table-cell hidden md:table-cell">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gray-200" />
              <div>
                <div className="h-4 w-20 rounded bg-gray-200" />
                <div className="mt-1 h-3 w-24 rounded bg-gray-100" />
              </div>
            </div>
          </td>
          <td className="table-cell">
            <div className="h-4 w-16 rounded bg-gray-200" />
          </td>
          <td className="table-cell">
            <div className="h-6 w-20 rounded-full bg-gray-200" />
          </td>
          <td className="table-cell hidden sm:table-cell">
            <div className="h-6 w-16 rounded-full bg-gray-200" />
          </td>
          <td className="table-cell hidden lg:table-cell">
            <div className="h-4 w-24 rounded bg-gray-200" />
          </td>
          <td className="table-cell">
            <div className="h-8 w-8 rounded bg-gray-200" />
          </td>
        </tr>
      ))}
    </>
  );
}

function PaymentStatusIcon({ status }: { status: string }) {
  switch (status) {
    case "paid":
      return <CheckCircleIcon className="h-4 w-4 text-emerald-500" />;
    case "pending":
      return <ClockIcon className="h-4 w-4 text-amber-500" />;
    case "failed":
      return <XCircleIcon className="h-4 w-4 text-red-500" />;
    case "refunded":
      return <ArrowPathIcon className="h-4 w-4 text-blue-500" />;
    default:
      return <ClockIcon className="h-4 w-4 text-gray-400" />;
  }
}

function DeliveryStatusBadge({ status }: { status: string | null }) {
  if (!status) return null;

  const statusConfig: Record<
    string,
    { bg: string; text: string; label: string }
  > = {
    pending: { bg: "bg-gray-100", text: "text-gray-700", label: "Pending" },
    assigned: { bg: "bg-blue-100", text: "text-blue-700", label: "Assigned" },
    picked_up: {
      bg: "bg-purple-100",
      text: "text-purple-700",
      label: "Picked Up",
    },
    in_transit: {
      bg: "bg-indigo-100",
      text: "text-indigo-700",
      label: "In Transit",
    },
    delivered: {
      bg: "bg-emerald-100",
      text: "text-emerald-700",
      label: "Delivered",
    },
    cancelled: { bg: "bg-red-100", text: "text-red-700", label: "Cancelled" },
  };

  const config = statusConfig[status.toLowerCase()] || statusConfig.pending;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${config.bg} ${config.text}`}
    >
      {config.label}
    </span>
  );
}

function RiderTypeBadge({
  type,
  hasInternalRider,
  hasExternalRider,
}: {
  type: string | null | undefined;
  hasInternalRider?: boolean;
  hasExternalRider?: boolean;
}) {
  let isInternal = false;

  if (type) {
    const typeLC = type.toLowerCase();

    isInternal =
      typeLC === "internal" ||
      typeLC === "platform" ||
      typeLC === "in_app" ||
      typeLC === "inapp";
  } else if (hasInternalRider !== undefined || hasExternalRider !== undefined) {
    isInternal = !!hasInternalRider && !hasExternalRider;
  }

  if (!type && !hasInternalRider && !hasExternalRider) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
        isInternal
          ? "bg-green-100 text-green-700"
          : "bg-orange-100 text-orange-700"
      }`}
    >
      {isInternal ? (
        <UserCircleIcon className="h-3 w-3" />
      ) : (
        <BuildingOfficeIcon className="h-3 w-3" />
      )}
      {isInternal ? "In-App" : "External"}
    </span>
  );
}

function FarmerTimelineView({ timeline }: { timeline: FarmerTimeline }) {
  if (
    !timeline?.steps ||
    !Array.isArray(timeline.steps) ||
    timeline.steps.length === 0
  ) {
    return null;
  }

  return (
    <div className="mt-3 pl-4 border-l-2 border-gray-100">
      <div className="text-xs font-medium text-gray-500 mb-2">
        Timeline for {timeline.farmName || "Unknown Farm"}
      </div>
      <div className="space-y-2">
        {timeline.steps.map((step, idx) => (
          <div
            key={`${timeline.farmerId || "farmer"}-step-${idx}`}
            className="flex items-center gap-2"
          >
            <div
              className={`h-2 w-2 rounded-full ${
                step.done ? "bg-emerald-500" : "bg-gray-300"
              }`}
            />
            <span
              className={`text-xs ${
                step.done ? "text-gray-700" : "text-gray-400"
              }`}
            >
              {step.label}
            </span>
            {step.date && (
              <span className="text-xs text-gray-400">
                • {formatDate(step.date)}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SegmentRiderInfo({ group }: { group: FarmerGroup }) {
  const segment = group.segment;
  const delivery = group.delivery;
  const rider = group.rider;

  if (!segment) return null;

  const riderType = segment.riderType || delivery?.riderType || null;
  const isExternal = riderType?.toLowerCase() === "external";

  let riderInfo: {
    name: string;
    company?: string | null;
    phone: string | null;
    avatar: string | null;
    vehicle?: string | null;
    vehiclePlate?: string | null;
    isExternal: boolean;
  } | null = null;

  if (isExternal) {
    const hasExternalInfo =
      segment.externalRiderName || delivery?.externalRiderName;
    if (hasExternalInfo) {
      riderInfo = {
        name:
          segment.externalRiderName ||
          delivery?.externalRiderName ||
          "External Rider",
        company: segment.externalCompany || delivery?.externalCompany || null,
        phone: segment.externalPhone || delivery?.externalPhone || null,
        avatar: null,
        isExternal: true,
      };
    }
  } else {
    const internalRider = rider || delivery?.rider;
    if (internalRider) {
      riderInfo = {
        name: internalRider.name || "Unknown Rider",
        avatar: internalRider.avatar || null,
        phone: internalRider.phone || null,
        vehicle: delivery?.rider?.vehicle || null,
        vehiclePlate: delivery?.rider?.vehiclePlate || null,
        isExternal: false,
      };
    }
  }

  const hasDeliveryInfo =
    segment.assignedAt || segment.pickedUpAt || segment.deliveredAt;

  return (
    <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <TruckIcon className="h-4 w-4 text-gray-400" />
          <span className="text-sm font-medium text-gray-700">
            Delivery Status
          </span>
        </div>
        <div className="flex items-center gap-2">
          <DeliveryStatusBadge status={segment.deliveryStatus} />
          {riderType && <RiderTypeBadge type={riderType} />}
        </div>
      </div>

      {riderInfo ? (
        <div className="mt-2 p-2 bg-white rounded-lg border border-gray-100">
          <div className="flex items-center gap-3">
            {riderInfo.isExternal ? (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100">
                <BuildingOfficeIcon className="h-5 w-5 text-orange-600" />
              </div>
            ) : (
              <Avatar src={riderInfo.avatar} name={riderInfo.name} size="md" />
            )}
            <div className="flex-1">
              <p className="font-medium text-gray-900">{riderInfo.name}</p>
              {riderInfo.isExternal && riderInfo.company && (
                <p className="text-xs text-gray-500">{riderInfo.company}</p>
              )}
              {!riderInfo.isExternal && riderInfo.vehicle && (
                <p className="text-xs text-gray-500">
                  {riderInfo.vehicle}
                  {riderInfo.vehiclePlate && ` • ${riderInfo.vehiclePlate}`}
                </p>
              )}
            </div>
            {riderInfo.phone && (
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <PhoneIcon className="h-3.5 w-3.5" />
                <span>{riderInfo.phone}</span>
              </div>
            )}
          </div>
        </div>
      ) : !hasDeliveryInfo ? (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-amber-50 p-2 border border-amber-100">
          <ClockIcon className="h-4 w-4 text-amber-500" />
          <p className="text-sm text-amber-700">No rider assigned yet</p>
        </div>
      ) : null}

      {hasDeliveryInfo && (
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
          {segment.assignedAt && (
            <div className="rounded bg-blue-50 p-2">
              <p className="text-blue-600 font-medium">Assigned</p>
              <p className="text-blue-500">{formatDate(segment.assignedAt)}</p>
            </div>
          )}
          {segment.pickedUpAt && (
            <div className="rounded bg-purple-50 p-2">
              <p className="text-purple-600 font-medium">Picked Up</p>
              <p className="text-purple-500">
                {formatDate(segment.pickedUpAt)}
              </p>
            </div>
          )}
          {segment.deliveredAt && (
            <div className="rounded bg-emerald-50 p-2">
              <p className="text-emerald-600 font-medium">Delivered</p>
              <p className="text-emerald-500">
                {formatDate(segment.deliveredAt)}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getOrderKey(order: Order, index: number): string {
  if (order.orderNumber) return order.orderNumber;
  if (order.id && !order.id.includes("undefined")) return order.id;
  return `order-${order.id || "unknown"}-${order.buyer?.id || "no-buyer"}-${index}`;
}

export default function OrdersPage() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);

  const { orders, pagination, counts, loading, error, refetch } = useOrders({
    page: currentPage,
    limit: ITEMS_PER_PAGE,
    status: activeTab,
    search,
  });

  const tabs = ORDER_STATUSES.map((s) => ({
    key: s.value,
    label: s.label,
    count: counts[s.value] ?? 0,
  }));

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleView = (order: Order) => {
    setSelectedOrderId(order.id);
    setShowViewModal(true);
  };

  const handleCloseModal = () => {
    setShowViewModal(false);
    setSelectedOrderId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage and track all orders
            {pagination.total > 0 && (
              <span className="ml-1 font-medium">
                ({pagination.total} total)
              </span>
            )}
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={refetch}>
          <ArrowPathIcon className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="overflow-x-auto">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />
      </div>

      <Card padding="none">
        <div className="border-b border-gray-100 p-4">
          <SearchBar
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by order number, customer, farmer..."
            className="max-w-md"
          />
        </div>

        {error && (
          <div className="flex items-center gap-3 border-b border-red-100 bg-red-50 px-4 py-3">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
            <p className="text-sm text-red-700">{error}</p>
            <Button variant="ghost" size="sm" onClick={refetch}>
              Retry
            </Button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="table-header">Order</th>
                <th className="table-header">Customer</th>
                <th className="table-header hidden md:table-cell">Farmers</th>
                <th className="table-header">Amount</th>
                <th className="table-header">Status</th>
                <th className="table-header hidden sm:table-cell">Payment</th>
                <th className="table-header hidden lg:table-cell">Date</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <TableSkeleton />
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <CubeIcon className="mx-auto h-12 w-12 text-gray-300" />
                    <p className="mt-2 text-sm font-medium text-gray-500">
                      No orders found
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {search
                        ? "Try adjusting your search terms"
                        : "Orders will appear here once placed"}
                    </p>
                  </td>
                </tr>
              ) : (
                orders.map((order, orderIndex) => {
                  const farmers = order.farmers || [];
                  const orderKey = getOrderKey(order, orderIndex);

                  return (
                    <tr
                      key={orderKey}
                      className="transition-colors hover:bg-gray-50/50"
                    >
                      <td className="table-cell">
                        <div>
                          <p className="font-semibold text-primary-600">
                            {order.orderNumber}
                          </p>
                          <p className="text-xs text-gray-400">
                            {order.items?.length || 0} item
                            {(order.items?.length || 0) !== 1 ? "s" : ""}
                          </p>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={order.buyer?.avatar}
                            name={order.buyer?.name || "Unknown"}
                            size="sm"
                          />
                          <div>
                            <p className="font-medium text-gray-900">
                              {order.buyer?.name || "Unknown"}
                            </p>
                            <p className="text-xs text-gray-400 md:hidden">
                              {farmers.length} farmer
                              {farmers.length !== 1 ? "s" : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell hidden md:table-cell">
                        {farmers.length === 0 ? (
                          <p className="text-sm text-gray-400">No farmers</p>
                        ) : farmers.length === 1 ? (
                          <div className="flex items-center gap-2">
                            <Avatar
                              src={farmers[0].avatar}
                              name={farmers[0].name}
                              size="sm"
                            />
                            <div>
                              <p className="text-sm text-gray-600">
                                {farmers[0].name}
                              </p>
                              <p className="text-xs text-gray-400">
                                {farmers[0].farm}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <div className="flex -space-x-2">
                              {farmers
                                .slice(0, 3)
                                .map((farmer: Farmer, farmerIdx: number) => (
                                  <Avatar
                                    key={`${orderKey}-avatar-${farmer.id || farmerIdx}`}
                                    src={farmer.avatar}
                                    name={farmer.name}
                                    size="sm"
                                    className="ring-2 ring-white"
                                  />
                                ))}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-600">
                                {farmers.length} farmers
                              </p>
                              <p className="text-xs text-gray-400">
                                Multi-vendor order
                              </p>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="table-cell font-semibold">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="table-cell">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="table-cell hidden sm:table-cell">
                        <StatusBadge status={order.payment} />
                      </td>
                      <td className="table-cell text-gray-500 hidden lg:table-cell">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="table-cell">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleView(order)}
                          title="View order details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && pagination.totalPages > 1 && (
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </Card>

      <Modal
        isOpen={showViewModal}
        onClose={handleCloseModal}
        title="Order Details"
        size="xl"
      >
        {selectedOrderId && (
          <OrderDetailsModal
            orderId={selectedOrderId}
            onClose={handleCloseModal}
            onUpdate={refetch}
          />
        )}
      </Modal>
    </div>
  );
}

function OrderDetailsModal({
  orderId,
  onClose,
  onUpdate,
}: {
  orderId: string;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const { order, loading, error, refetch, updateOrder } = useOrder(orderId);

  const [expandedFarmers, setExpandedFarmers] = useState<Set<string>>(
    new Set(),
  );
  const [updating, setUpdating] = useState(false);

  const farmerGroups = order?.farmerGroups || [];
  const farmerPayments = order?.farmerPayments || [];
  const timeline = order?.timeline || [];

  useEffect(() => {
    if (order?.farmerGroups && order.farmerGroups.length > 0) {
      const farmerIds = order.farmerGroups.map((g) => g.farmer.id);
      setExpandedFarmers(new Set(farmerIds));
    }
  }, [order?.id]);

  const toggleFarmerExpanded = (farmerId: string) => {
    setExpandedFarmers((prev) => {
      const next = new Set(prev);
      if (next.has(farmerId)) {
        next.delete(farmerId);
      } else {
        next.add(farmerId);
      }
      return next;
    });
  };

  const handleStatusChange = async (newStatus: string) => {
    setUpdating(true);
    const result = await updateOrder({ status: newStatus });
    setUpdating(false);

    if (result.success) {
      await refetch();
      onUpdate();
    } else {
      console.error("Failed to update order:", result.error);
    }
  };

  const isMultiFarmer = farmerGroups.length > 1;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <ArrowPathIcon className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="py-12 text-center">
        <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-red-300" />
        <p className="mt-2 text-sm text-red-600">
          {error || "Failed to load order"}
        </p>
        <Button variant="primary" size="sm" onClick={refetch} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-h-[80vh] overflow-y-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sticky top-0 bg-white z-10 pb-4 border-b">
        <div>
          <h3 className="text-xl font-bold text-primary-600">
            {order.orderNumber}
          </h3>
          <p className="mt-0.5 text-sm text-gray-500">
            Placed on {formatDate(timeline[0]?.date || order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <StatusBadge status={order.payment} />
          {isMultiFarmer && (
            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
              {farmerGroups.length} Farmers
            </span>
          )}
        </div>
      </div>

      {timeline.length > 0 && (
        <div className="rounded-xl border border-gray-100 p-4">
          <h4 className="mb-4 font-semibold text-gray-900">Order Timeline</h4>
          <div className="relative">
            {timeline.map((step, idx) => (
              <div
                key={`timeline-${order.orderNumber}-${idx}`}
                className="flex gap-4 pb-6 last:pb-0"
              >
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      step.completed
                        ? order.status === "cancelled" &&
                          (step.label === "Cancelled" ||
                            step.label === "Refund Issued")
                          ? "bg-red-100"
                          : "bg-emerald-100"
                        : "bg-gray-100"
                    }`}
                  >
                    {step.completed ? (
                      order.status === "cancelled" &&
                      (step.label === "Cancelled" ||
                        step.label === "Refund Issued") ? (
                        <XCircleIcon className="h-4 w-4 text-red-600" />
                      ) : (
                        <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
                      )
                    ) : (
                      <ClockIcon className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                  {idx < timeline.length - 1 && (
                    <div
                      className={`mt-1 h-full w-0.5 ${
                        step.completed ? "bg-emerald-200" : "bg-gray-200"
                      }`}
                    />
                  )}
                </div>
                <div className="pt-1">
                  <p
                    className={`font-medium ${
                      step.completed ? "text-gray-900" : "text-gray-400"
                    }`}
                  >
                    {step.label}
                  </p>
                  {step.date && (
                    <p className="text-xs text-gray-500">
                      {formatDate(step.date)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {farmerGroups.length > 0 && (
        <div className="rounded-xl border border-gray-100 p-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UsersIcon className="h-5 w-5 text-gray-400" />
              <h4 className="font-semibold text-gray-900">
                Farmer Fulfillment ({farmerGroups.length})
              </h4>
            </div>
            {isMultiFarmer && (
              <p className="text-xs text-gray-500">
                Each farmer segment is tracked separately
              </p>
            )}
          </div>

          <div className="space-y-4">
            {farmerGroups.map((group, groupIdx) => {
              const isExpanded = expandedFarmers.has(group.farmer.id);
              const groupKey = `${order.orderNumber}-group-${group.farmer.id || groupIdx}`;
              const segmentStatus = group.segment?.status || "pending";

              return (
                <div
                  key={groupKey}
                  className="rounded-lg border border-gray-200 overflow-hidden"
                >
                  <div
                    className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100"
                    onClick={() => toggleFarmerExpanded(group.farmer.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={group.farmer.avatar}
                        name={group.farmer.name}
                        size="md"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-900">
                            {group.farmer.name}
                          </p>
                          <StatusBadge status={segmentStatus} />
                        </div>
                        <p className="text-xs text-gray-500">
                          {group.farmer.farm} • {group.items.length} item
                          {group.items.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          {formatCurrency(group.subtotal)}
                        </p>
                        {group.segment?.deliveryStatus && (
                          <DeliveryStatusBadge
                            status={group.segment.deliveryStatus}
                          />
                        )}
                      </div>
                      <button className="p-1 rounded hover:bg-white">
                        {isExpanded ? (
                          <ChevronUpIcon className="h-5 w-5 text-gray-400" />
                        ) : (
                          <ChevronDownIcon className="h-5 w-5 text-gray-400" />
                        )}
                      </button>
                    </div>
                  </div>
                  =
                  {isExpanded && (
                    <div className="p-4 border-t border-gray-100">
                      <div className="space-y-3 mb-4">
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                          Products
                        </p>
                        {group.items.map((item, itemIdx) => (
                          <div
                            key={item.id || `${groupKey}-item-${itemIdx}`}
                            className="flex items-center justify-between py-2"
                          >
                            <div className="flex items-center gap-3">
                              {item.image ? (
                                <Image
                                  width={40}
                                  height={40}
                                  src={item.image}
                                  alt={item.name}
                                  className="h-10 w-10 rounded-lg object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
                                  <CubeIcon className="h-5 w-5 text-gray-400" />
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-gray-900">
                                  {item.name}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {formatCurrency(item.priceAtPurchase)} ×{" "}
                                  {item.quantity} {item.unit}
                                </p>
                              </div>
                            </div>
                            <p className="font-semibold text-gray-900">
                              {formatCurrency(
                                item.priceAtPurchase * item.quantity,
                              )}
                            </p>
                          </div>
                        ))}
                      </div>

                      {order.fulfillmentType === "delivery" && (
                        <SegmentRiderInfo group={group} />
                      )}

                      {group.payment && (
                        <div className="mt-3 rounded-lg border border-gray-200 p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <BanknotesIcon className="h-4 w-4 text-gray-400" />
                              <span className="text-sm font-medium text-gray-700">
                                Farmer Disbursement
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-gray-900">
                                {formatCurrency(group.payment.amount)}
                              </span>
                              <div className="flex items-center gap-1">
                                <PaymentStatusIcon
                                  status={group.payment.paymentStatus}
                                />
                                <span
                                  className={`text-xs font-medium capitalize ${
                                    group.payment.paymentStatus === "paid"
                                      ? "text-emerald-700"
                                      : group.payment.paymentStatus === "failed"
                                        ? "text-red-700"
                                        : "text-amber-700"
                                  }`}
                                >
                                  {group.payment.paymentStatus}
                                </span>
                              </div>
                            </div>
                          </div>
                          {group.payment.paidAt && (
                            <p className="mt-1 text-xs text-gray-500">
                              Paid on {formatDate(group.payment.paidAt)}
                            </p>
                          )}
                        </div>
                      )}

                      {group.timeline && (
                        <div className="mt-3 pt-3 border-t border-dashed border-gray-200">
                          <FarmerTimelineView timeline={group.timeline} />
                        </div>
                      )}

                      <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <PhoneIcon className="h-3.5 w-3.5" />
                          <span>{group.farmer.phone || "No phone"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPinIcon className="h-3.5 w-3.5" />
                          <span>{group.farmer.location || "No location"}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {farmerPayments.length > 0 && (
        <div className="rounded-xl border border-gray-100 p-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BanknotesIcon className="h-5 w-5 text-gray-400" />
              <h4 className="font-semibold text-gray-900">
                Disbursement Summary
              </h4>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500">
                {
                  farmerPayments.filter((p) => p.paymentStatus === "paid")
                    .length
                }
                /{farmerPayments.length} paid
              </span>
              <span className="font-semibold text-gray-900">
                Total:{" "}
                {formatCurrency(
                  farmerPayments.reduce((sum, p) => sum + p.amount, 0),
                )}
              </span>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {farmerPayments.map((payment, paymentIdx) => (
              <div
                key={payment.id || `payment-${payment.farmerId}-${paymentIdx}`}
                className={`rounded-lg p-3 ${
                  payment.paymentStatus === "paid"
                    ? "bg-emerald-50 border border-emerald-100"
                    : payment.paymentStatus === "failed"
                      ? "bg-red-50 border border-red-100"
                      : "bg-amber-50 border border-amber-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium text-gray-900">
                    {payment.farmerName}
                  </p>
                  <div className="flex items-center gap-1">
                    <PaymentStatusIcon status={payment.paymentStatus} />
                    <span className="font-semibold">
                      {formatCurrency(payment.amount)}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-500">{payment.farmName}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-gray-100 p-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Subtotal</span>
            <span className="text-gray-900">
              {formatCurrency(order.subtotal)}
            </span>
          </div>
          
          <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-bold">
            <span className="text-gray-900">Total</span>
            <span className="text-primary-600">
              {formatCurrency(order.total)}
            </span>
          </div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-100 p-4">
          <div className="mb-3 flex items-center gap-2">
            <UserIcon className="h-4 w-4 text-gray-400" />
            <h4 className="text-sm font-semibold text-gray-700">Customer</h4>
          </div>
          <div className="flex items-center gap-3">
            <Avatar
              src={order.buyer?.avatar}
              name={order.buyer?.name || "Unknown"}
              size="md"
            />
            <div>
              <p className="font-medium text-gray-900">
                {order.buyer?.name || "Unknown"}
              </p>
              <p className="text-xs text-gray-500">
                {order.buyer?.email || ""}
              </p>
            </div>
          </div>
          {order.buyer?.phone && (
            <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
              <PhoneIcon className="h-3.5 w-3.5" />
              <span>{order.buyer.phone}</span>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-100 p-4">
          <div className="mb-3 flex items-center gap-2">
            <MapPinIcon className="h-4 w-4 text-gray-400" />
            <h4 className="text-sm font-semibold text-gray-700">
              {order.fulfillmentType === "delivery"
                ? "Delivery Address"
                : "Pickup Location"}
            </h4>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <div className="flex items-center gap-2">
              <p className="font-medium text-gray-900">
                {order.deliveryAddress?.label || "Address"}
              </p>
              <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700 capitalize">
                {order.fulfillmentType}
              </span>
            </div>
            {order.deliveryAddress?.address && (
              <p className="mt-1 text-sm text-gray-600">
                {order.deliveryAddress.address}
              </p>
            )}
            <p className="text-sm text-gray-500">
              {order.deliveryAddress?.city || ""},{" "}
              {order.deliveryAddress?.region || ""}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-100 p-4">
        <div className="mb-3 flex items-center gap-2">
          <CreditCardIcon className="h-4 w-4 text-gray-400" />
          <h4 className="text-sm font-semibold text-gray-700">
            Payment Information
          </h4>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs text-gray-500">Method</p>
            <p className="font-medium text-gray-900">
              {order.paymentMethod || "Mobile Money (MoMo)"}
            </p>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs text-gray-500">Reference</p>
            <p className="truncate font-mono text-sm font-medium text-gray-900">
              {order.paymentReference || order.id}
            </p>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs text-gray-500">Status</p>
            <div className="mt-1">
              <StatusBadge status={order.payment} />
            </div>
          </div>
        </div>
        {order.paidAt && (
          <p className="mt-3 text-xs text-gray-500">
            Paid on {formatDate(order.paidAt)}
          </p>
        )}
      </div>

      {order.note && (
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
          <h4 className="mb-1 text-sm font-semibold text-amber-800">
            Customer Note
          </h4>
          <p className="text-sm text-amber-700">{order.note}</p>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 sticky bottom-0 bg-white">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        {order.status === "pending" && (
          <Button
            variant="primary"
            onClick={() => handleStatusChange("confirmed")}
            disabled={updating}
          >
            {updating ? "Updating..." : "Confirm Order"}
          </Button>
        )}
        {order.status === "confirmed" && (
          <Button
            variant="primary"
            onClick={() => handleStatusChange("shipped")}
            disabled={updating}
          >
            {updating ? "Updating..." : "Mark as Shipped"}
          </Button>
        )}
        {order.status === "shipped" && (
          <Button
            variant="primary"
            onClick={() => handleStatusChange("delivered")}
            disabled={updating}
          >
            {updating ? "Updating..." : "Mark as Delivered"}
          </Button>
        )}
      </div>
    </div>
  );
}
