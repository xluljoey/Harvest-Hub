"use client";

import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/ui/SearchBar";
import StatusBadge from "@/components/ui/StatusBadge";
import Tabs from "@/components/ui/Tabs";
import { formatDate } from "@/lib/utils";
import { formatRegion } from "@/lib/formatRegion";
import {
  AdminRider,
  RidersCounts,
  RidersPagination,
  getAdminRiders,
  approveRider,
  rejectRider,
  suspendRider,
  reactivateRider,
} from "@/lib/api/riders";
import {
  ArrowPathIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  IdentificationIcon,
  MapPinIcon,
  NoSymbolIcon,
  PhoneIcon,
  StarIcon,
  TruckIcon,
  UserGroupIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { StarIcon as StarSolidIcon } from "@heroicons/react/24/solid";
import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
function normalizeVerification(status: string): string {
  return (status || "pending").toLowerCase();
}

function normalizeAccountStatus(status: string): string {
  return (status || "active").toLowerCase();
}

function normalizeAvailability(availability: string): string {
  return (availability || "offline").toLowerCase();
}

function normalizeVehicleType(type: string): string {
  return (type || "").toLowerCase();
}

function AvailabilityBadge({ availability }: { availability: string }) {
  const normalized = normalizeAvailability(availability);
  const config: Record<
    string,
    { label: string; className: string; dot: string }
  > = {
    online: {
      label: "Online",
      className: "bg-emerald-50 text-emerald-700",
      dot: "bg-emerald-500",
    },
    offline: {
      label: "Offline",
      className: "bg-gray-100 text-gray-600",
      dot: "bg-gray-400",
    },
    busy: {
      label: "Busy",
      className: "bg-amber-50 text-amber-700",
      dot: "bg-amber-500",
    },
  };

  const { label, className, dot } = config[normalized] || config.offline;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}
    >
      <span className={`h-1.5 w-1.5 animate-pulse rounded-full ${dot}`} />
      {label}
    </span>
  );
}

function ResubmissionBadge({ rider }: { rider: AdminRider }) {
  if (!rider.resubmittedAt || rider.verificationStatus !== "PENDING")
    return null;

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
      <ArrowPathIcon className="h-3 w-3" />
      Resubmitted
      {rider.reviewCount > 1 && ` (#${rider.reviewCount})`}
    </span>
  );
}

function VehicleTypeBadge({ type }: { type: string }) {
  const config: Record<string, { label: string; className: string }> = {
    bicycle: { label: "Bicycle", className: "bg-blue-50 text-blue-700" },
    motorcycle: {
      label: "Motorcycle",
      className: "bg-purple-50 text-purple-700",
    },
    car: { label: "Car", className: "bg-indigo-50 text-indigo-700" },
    van: { label: "Van", className: "bg-teal-50 text-teal-700" },
  };

  const normalized = normalizeVehicleType(type);
  const { label, className } = config[normalized] || {
    label: type || "Unknown",
    className: "bg-gray-50 text-gray-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}
    >
      {label}
    </span>
  );
}

const DEFAULT_COUNTS: RidersCounts = {
  all: 0,
  active: 0,
  suspended: 0,
  pending: 0,
  verified: 0,
  rejected: 0,
  resubmitted: 0,
};

const DEFAULT_PAGINATION: RidersPagination = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
};

export default function RidersPage() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [riders, setRiders] = useState<AdminRider[]>([]);
  const [pagination, setPagination] =
    useState<RidersPagination>(DEFAULT_PAGINATION);
  const [counts, setCounts] = useState<RidersCounts>(DEFAULT_COUNTS);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedRider, setSelectedRider] = useState<AdminRider | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showReactivateModal, setShowReactivateModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [suspendReason, setSuspendReason] = useState("");

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(value);
      setCurrentPage(1);
    }, 400);
  };

  const getFilterParams = (
    tab: string,
  ): {
    status?: string;
    verificationStatus?: string;
    resubmitted?: boolean;
  } => {
    switch (tab) {
      case "active":
        return { status: "ACTIVE" };
      case "suspended":
        return { status: "SUSPENDED" };
      case "pending":
        return { verificationStatus: "PENDING" };
      case "verified":
        return { verificationStatus: "VERIFIED" };
      case "rejected":
        return { verificationStatus: "REJECTED" };
      case "resubmitted":
        return { resubmitted: true };
      default:
        return {};
    }
  };

  const fetchRiders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminRiders({
        page: currentPage,
        limit: 20,
        search: debouncedSearch || undefined,
        ...getFilterParams(activeTab),
      });

      setRiders(Array.isArray(data.riders) ? data.riders : []);

      setPagination(data.pagination || DEFAULT_PAGINATION);
      setCounts(data.counts || DEFAULT_COUNTS);
    } catch (error) {
      console.error("Failed to fetch riders:", error);

      if (axios.isAxiosError(error)) {
        console.error("Response data:", error.response?.data);
        console.error("Response status:", error.response?.status);
      }

      if (axios.isAxiosError(error) && error.response?.status !== 401) {
        toast.error("Failed to load riders");
      }
    } finally {
      setLoading(false);
    }
  }, [currentPage, activeTab, debouncedSearch]);

  useEffect(() => {
    fetchRiders();
  }, [fetchRiders]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const tabs = [
    { key: "all", label: "All", count: counts?.all ?? 0 },
    { key: "pending", label: "Pending", count: counts?.pending ?? 0 },
    {
      key: "resubmitted",
      label: "Resub.mitted",
      count: counts?.resubmitted ?? 0,
    },
    { key: "active", label: "Active", count: counts?.active ?? 0 },
    { key: "verified", label: "Verified", count: counts?.verified ?? 0 },
    { key: "suspended", label: "Suspended", count: counts?.suspended ?? 0 },
    { key: "rejected", label: "Rejected", count: counts?.rejected ?? 0 },
  ];

  const getDisplayStatus = (rider: AdminRider): string => {
    if (!rider) return "unknown";
    const verification = normalizeVerification(rider.verificationStatus);
    const account = normalizeAccountStatus(rider.accountStatus);
    if (verification === "pending") return "pending";
    if (account === "suspended") return "suspended";
    if (verification === "rejected") return "rejected";
    return account;
  };

  const isPending = (rider: AdminRider): boolean =>
    normalizeVerification(rider.verificationStatus) === "pending";

  const isVerified = (rider: AdminRider): boolean =>
    normalizeVerification(rider.verificationStatus) === "verified";

  const isRejected = (rider: AdminRider): boolean =>
    normalizeVerification(rider.verificationStatus) === "rejected";

  const isActive = (rider: AdminRider): boolean =>
    normalizeAccountStatus(rider.accountStatus) === "active";

  const isSuspended = (rider: AdminRider): boolean =>
    normalizeAccountStatus(rider.accountStatus) === "suspended";

  const handleView = (rider: AdminRider) => {
    setSelectedRider(rider);
    setShowViewModal(true);
  };

  const handleApproveClick = (rider: AdminRider) => {
    setSelectedRider(rider);
    setShowApproveModal(true);
  };

  const handleRejectClick = (rider: AdminRider) => {
    setSelectedRider(rider);
    setRejectReason("");
    setShowRejectModal(true);
  };

  const handleSuspendClick = (rider: AdminRider) => {
    setSelectedRider(rider);
    setSuspendReason("");
    setShowSuspendModal(true);
  };

  const handleReactivateClick = (rider: AdminRider) => {
    setSelectedRider(rider);
    setShowReactivateModal(true);
  };

  const handleApprove = async () => {
    if (!selectedRider) return;
    setActionLoading(true);
    try {
      const result = await approveRider(selectedRider.id);
      toast.success(result.message || "Rider approved successfully");
      setShowApproveModal(false);
      setShowViewModal(false);
      fetchRiders();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to approve rider"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRider || !rejectReason.trim()) return;
    setActionLoading(true);
    try {
      const result = await rejectRider(selectedRider.id, rejectReason.trim());
      toast.success(result.message || "Rider rejected successfully");
      setShowRejectModal(false);
      setShowViewModal(false);
      setRejectReason("");
      fetchRiders();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to reject rider"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspend = async () => {
    if (!selectedRider || !suspendReason.trim()) return;
    setActionLoading(true);
    try {
      const result = await suspendRider(selectedRider.id, suspendReason.trim());
      toast.success(result.message || "Rider suspended successfully");
      setShowSuspendModal(false);
      setShowViewModal(false);
      setSuspendReason("");
      fetchRiders();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to suspend rider"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async () => {
    if (!selectedRider) return;
    setActionLoading(true);
    try {
      const result = await reactivateRider(selectedRider.id);
      toast.success(result.message || "Rider reactivated successfully");
      setShowReactivateModal(false);
      setShowViewModal(false);
      fetchRiders();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to reactivate rider"));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Riders</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage rider accounts and applications
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {(counts?.resubmitted ?? 0) > 0 && (
            <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700">
              <ArrowPathIcon className="h-4 w-4" />
              <span className="font-medium">
                {counts.resubmitted} resubmission
                {counts.resubmitted !== 1 ? "s" : ""} to review
              </span>
            </div>
          )}
          {(counts?.pending ?? 0) > 0 && (
            <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
              <ExclamationTriangleIcon className="h-4 w-4" />
              <span className="font-medium">
                {counts.pending} pending review
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />
      </div>

      <Card padding="none">
        <div className="border-b border-gray-100 p-4">
          <SearchBar
            value={search}
            onChange={handleSearchChange}
            placeholder="Search riders by name, vehicle, location, phone..."
            className="max-w-md"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
              <p className="text-sm text-gray-500">Loading riders...</p>
            </div>
          </div>
        ) : riders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="rounded-full bg-gray-100 p-4">
              <UserGroupIcon className="h-8 w-8 text-gray-400" />
            </div>
            <p className="mt-4 text-lg font-medium text-gray-900">
              No riders found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {search
                ? "Try adjusting your search terms"
                : "No riders match this filter"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="table-header">Rider</th>
                  <th className="table-header hidden md:table-cell">
                    Location
                  </th>
                  <th className="table-header">Status</th>
                  <th className="table-header hidden sm:table-cell">
                    Deliveries
                  </th>
                  <th className="table-header hidden lg:table-cell">Rating</th>

                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {riders.map((rider) => {
                  const displayStatus = getDisplayStatus(rider);
                  const verification = normalizeVerification(
                    rider.verificationStatus,
                  );

                  return (
                    <tr
                      key={rider.id}
                      className="transition-colors hover:bg-gray-50/50"
                    >
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={rider.avatar || ""}
                            name={rider.name}
                            size="md"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-gray-900">
                                {rider.name}
                              </p>
                              {isVerified(rider) && (
                                <CheckCircleIcon className="h-4 w-4 text-primary-500" />
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <VehicleTypeBadge type={rider.vehicleType} />
                              {rider.vehiclePlateNumber && (
                                <span>{rider.vehiclePlateNumber}</span>
                              )}
                            </div>
                            <ResubmissionBadge rider={rider} />
                          </div>
                        </div>
                      </td>
                      <td className="table-cell  md:table-cell">
                        <div className="flex items-center gap-1.5 text-gray-500">
                          <MapPinIcon className="h-4 w-4 shrink-0" />
                          <div>
                            <span className="block text-sm">
                              {rider.city || "N/A"}
                            </span>
                            <span className="block text-xs text-gray-400">
                              {rider.region
                                ? formatRegion(rider.region)
                                : "N/A"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={displayStatus} />
                          {verification !== "verified" &&
                            displayStatus !== verification && (
                              <StatusBadge status={verification} />
                            )}
                          <ResubmissionBadge rider={rider} />
                        </div>
                      </td>
                      <td className="table-cell sm:table-cell">
                        {rider.totalDeliveries ?? 0}
                      </td>
                      <td className="table-cell lg:table-cell">
                        {(rider.rating ?? 0) > 0 ? (
                          <div className="flex items-center gap-1">
                            <StarIcon className="h-4 w-4 text-amber-400" />
                            <span className="font-semibold">
                              {rider.rating.toFixed(1)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">N/A</span>
                        )}
                      </td>

                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleView(rider)}
                            title="View details"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Button>
                          {isPending(rider) && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleApproveClick(rider)}
                                title="Approve"
                              >
                                <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRejectClick(rider)}
                                title="Reject"
                              >
                                <XCircleIcon className="h-4 w-4 text-red-500" />
                              </Button>
                            </>
                          )}
                          {isActive(rider) && !isPending(rider) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSuspendClick(rider)}
                              title="Suspend"
                            >
                              <NoSymbolIcon className="h-4 w-4 text-red-500" />
                            </Button>
                          )}
                          {isSuspended(rider) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReactivateClick(rider)}
                              title="Reactivate"
                            >
                              <ArrowPathIcon className="h-4 w-4 text-emerald-500" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && (pagination?.totalPages ?? 1) > 1 && (
          <Pagination
            currentPage={pagination?.page ?? 1}
            totalPages={pagination?.totalPages ?? 1}
            onPageChange={setCurrentPage}
          />
        )}
      </Card>

      <Modal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        title="Rider Details"
        size="xl"
      >
        {selectedRider && (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <Avatar
                src={selectedRider.avatar || ""}
                name={selectedRider.name}
                size="lg"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-gray-900">
                    {selectedRider.name}
                  </h3>
                  {isVerified(selectedRider) && (
                    <CheckCircleIcon className="h-5 w-5 text-primary-500" />
                  )}
                </div>
                <p className="text-sm text-gray-400">
                  @{selectedRider.username}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <StatusBadge
                    status={normalizeAccountStatus(selectedRider.accountStatus)}
                  />
                  <StatusBadge
                    status={normalizeVerification(
                      selectedRider.verificationStatus,
                    )}
                  />
                  {selectedRider.availability && (
                    <AvailabilityBadge
                      availability={selectedRider.availability}
                    />
                  )}
                  <VehicleTypeBadge type={selectedRider.vehicleType} />
                </div>
              </div>
            </div>

            {isRejected(selectedRider) && selectedRider.rejectionReason && (
              <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
                <XCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                <div>
                  <p className="text-sm font-semibold text-red-800">
                    Application Rejected
                  </p>
                  <p className="mt-0.5 text-sm text-red-600">
                    {selectedRider.rejectionReason}
                  </p>
                  {selectedRider.rejectedAt && (
                    <p className="mt-1 text-xs text-red-400">
                      Rejected on {formatDate(selectedRider.rejectedAt)}
                    </p>
                  )}
                </div>
              </div>
            )}

            {isPending(selectedRider) && selectedRider.resubmittedAt && (
              <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-4">
                <ArrowPathIcon className="mt-0.5 h-5 w-5 shrink-0 text-blue-500" />
                <div>
                  <p className="text-sm font-semibold text-blue-800">
                    Resubmitted Application (Review #
                    {selectedRider.reviewCount || 1})
                  </p>
                  <p className="mt-0.5 text-sm text-blue-600">
                    This rider previously had their application rejected and has
                    resubmitted updated documents for review.
                  </p>
                  <p className="mt-1 text-xs text-blue-400">
                    Resubmitted on {formatDate(selectedRider.resubmittedAt)}
                  </p>
                </div>
              </div>
            )}
            {isSuspended(selectedRider) && selectedRider.suspensionReason && (
              <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4">
                <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    Account Suspended
                  </p>
                  <p className="mt-0.5 text-sm text-amber-600">
                    {selectedRider.suspensionReason}
                  </p>
                  {selectedRider.suspendedAt && (
                    <p className="mt-1 text-xs text-amber-400">
                      Suspended on {formatDate(selectedRider.suspendedAt)}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <EnvelopeIcon className="h-5 w-5 shrink-0 text-gray-400" />
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="truncate font-medium text-gray-900">
                    {selectedRider.email || "Not provided"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <PhoneIcon className="h-5 w-5 shrink-0 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900">
                    {selectedRider.phone}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <MapPinIcon className="h-5 w-5 shrink-0 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Location</p>
                  <p className="font-medium text-gray-900">
                    {selectedRider.city || "N/A"}
                    {selectedRider.region &&
                      `, ${formatRegion(selectedRider.region)}`}
                  </p>
                  {selectedRider.location && (
                    <p className="text-xs text-gray-400">
                      {selectedRider.location}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <CalendarDaysIcon className="h-5 w-5 shrink-0 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Joined</p>
                  <p className="font-medium text-gray-900">
                    {selectedRider.joined
                      ? formatDate(selectedRider.joined)
                      : "N/A"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Vehicle Information
              </h4>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Vehicle Type</p>
                  <div className="mt-1">
                    <VehicleTypeBadge type={selectedRider.vehicleType} />
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Plate Number</p>
                  <p className="mt-1 font-medium text-gray-900">
                    {selectedRider.vehiclePlateNumber || "N/A"}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Vehicle Image</p>
                  {selectedRider.vehicleImage ? (
                    <a
                      href={selectedRider.vehicleImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-sm text-primary-600 hover:underline"
                    >
                      <EyeIcon className="h-4 w-4" />
                      View Image
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-gray-400">Not uploaded</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Identification & License
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-lg bg-gray-50 p-3">
                  <IdentificationIcon className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">ID Number</p>
                    <p className="font-medium text-gray-900">
                      {selectedRider.idNumber || "N/A"}
                    </p>
                    {selectedRider.idDocument && (
                      <a
                        href={selectedRider.idDocument}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-primary-600 hover:underline"
                      >
                        <EyeIcon className="h-3 w-3" />
                        View Document
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-lg bg-gray-50 p-3">
                  <IdentificationIcon className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">
                      Driver&apos;s License
                    </p>
                    <p className="font-medium text-gray-900">
                      {selectedRider.driversLicenseNo || "N/A"}
                    </p>
                    {selectedRider.driversLicense && (
                      <a
                        href={selectedRider.driversLicense}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-primary-600 hover:underline"
                      >
                        <EyeIcon className="h-3 w-3" />
                        View License
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="mb-3 font-semibold text-gray-900">
                Performance Metrics
              </h4>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-100 p-4 text-center">
                  <TruckIcon className="mx-auto h-6 w-6 text-primary-500" />
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {selectedRider.totalDeliveries ?? 0}
                  </p>
                  <p className="text-xs text-gray-500">Deliveries</p>
                </div>
                <div className="rounded-xl border border-gray-100 p-4 text-center">
                  <StarSolidIcon className="mx-auto h-6 w-6 text-amber-400" />
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {(selectedRider.rating ?? 0) > 0
                      ? selectedRider.rating.toFixed(1)
                      : "N/A"}
                  </p>
                  <p className="text-xs text-gray-500">Rating</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Verification Details
              </h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">Status</span>
                  <StatusBadge
                    status={normalizeVerification(
                      selectedRider.verificationStatus,
                    )}
                  />
                </div>
                {selectedRider.reviewCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-600">
                      Review Count
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      #{selectedRider.reviewCount}
                    </span>
                  </div>
                )}
                {selectedRider.resubmittedAt && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-600">
                      Last Resubmitted
                    </span>
                    <span className="text-gray-900">
                      {formatDate(selectedRider.resubmittedAt)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">Available</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      selectedRider.isAvailable
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {selectedRider.isAvailable ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Account Information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">User ID</span>
                  <code className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                    {selectedRider.id}
                  </code>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">Username</span>
                  <span className="text-gray-900">
                    @{selectedRider.username}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">
                    Account Status
                  </span>
                  <StatusBadge
                    status={normalizeAccountStatus(selectedRider.accountStatus)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">
                    Member Since
                  </span>
                  <span className="text-gray-900">
                    {selectedRider.joined
                      ? formatDate(selectedRider.joined)
                      : "N/A"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-4">
              {isPending(selectedRider) && (
                <>
                  <Button
                    onClick={() => {
                      setShowViewModal(false);
                      handleApproveClick(selectedRider);
                    }}
                    icon={<CheckCircleIcon className="h-4 w-4" />}
                  >
                    Approve Rider
                  </Button>
                  <Button
                    variant="secondary"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => {
                      setShowViewModal(false);
                      handleRejectClick(selectedRider);
                    }}
                    icon={<XCircleIcon className="h-4 w-4" />}
                  >
                    Reject Application
                  </Button>
                </>
              )}
              {isActive(selectedRider) && !isPending(selectedRider) && (
                <Button
                  variant="secondary"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => {
                    setShowViewModal(false);
                    handleSuspendClick(selectedRider);
                  }}
                  icon={<NoSymbolIcon className="h-4 w-4" />}
                >
                  Suspend Account
                </Button>
              )}
              {isSuspended(selectedRider) && (
                <Button
                  variant="secondary"
                  className="text-emerald-600 hover:bg-emerald-50"
                  onClick={() => {
                    setShowViewModal(false);
                    handleReactivateClick(selectedRider);
                  }}
                  icon={<ArrowPathIcon className="h-4 w-4" />}
                >
                  Reactivate Account
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        title="Approve Rider"
        size="sm"
      >
        {selectedRider && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
              <CheckCircleIcon className="h-6 w-6 shrink-0 text-emerald-500" />
              <div>
                <p className="font-semibold text-emerald-800">
                  Approve {selectedRider.name}?
                </p>
                <p className="mt-0.5 text-sm text-emerald-600">
                  This will verify the rider&apos;s account and allow them to
                  accept delivery requests.
                </p>
              </div>
            </div>

            <div className="space-y-1 rounded-xl bg-gray-50 p-3">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Vehicle:</span>{" "}
                {selectedRider.vehicleType || "N/A"}
                {selectedRider.vehiclePlateNumber &&
                  ` (${selectedRider.vehiclePlateNumber})`}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">ID:</span>{" "}
                {selectedRider.idNumber || "N/A"}
              </p>
              {selectedRider.driversLicenseNo && (
                <p className="text-sm text-gray-600">
                  <span className="font-medium">License:</span>{" "}
                  {selectedRider.driversLicenseNo}
                </p>
              )}
              <p className="text-sm text-gray-600">
                <span className="font-medium">Location:</span>{" "}
                {selectedRider.city || "N/A"}
                {selectedRider.region &&
                  `, ${formatRegion(selectedRider.region)}`}
              </p>
              {selectedRider.idDocument && (
                <p className="text-sm text-gray-600">
                  <span className="font-medium">ID Document:</span>{" "}
                  <a
                    href={selectedRider.idDocument}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:underline"
                  >
                    View
                  </a>
                </p>
              )}
              {selectedRider.driversLicense && (
                <p className="text-sm text-gray-600">
                  <span className="font-medium">License Doc:</span>{" "}
                  <a
                    href={selectedRider.driversLicense}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:underline"
                  >
                    View
                  </a>
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowApproveModal(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleApprove}
                disabled={actionLoading}
              >
                {actionLoading ? "Approving..." : "Approve Rider"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Rider Application"
        size="sm"
      >
        {selectedRider && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4">
              <XCircleIcon className="h-6 w-6 shrink-0 text-red-500" />
              <div>
                <p className="font-semibold text-red-800">
                  Reject {selectedRider.name}&apos;s application?
                </p>
                <p className="mt-0.5 text-sm text-red-600">
                  The rider will be notified of the rejection with the reason
                  provided.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Reason for rejection <span className="text-red-500">*</span>
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g., Invalid driver's license, vehicle does not meet requirements, incomplete documents..."
                rows={4}
                className="input-field w-full resize-none"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowRejectModal(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700"
                onClick={handleReject}
                disabled={!rejectReason.trim() || actionLoading}
              >
                {actionLoading ? "Rejecting..." : "Reject Application"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showSuspendModal}
        onClose={() => setShowSuspendModal(false)}
        title="Suspend Rider Account"
        size="sm"
      >
        {selectedRider && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4">
              <ExclamationTriangleIcon className="h-6 w-6 shrink-0 text-red-500" />
              <div>
                <p className="font-semibold text-red-800">
                  Suspend {selectedRider.name}?
                </p>
                <p className="mt-0.5 text-sm text-red-600">
                  This will prevent the rider from accepting any delivery
                  requests and set them offline.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Reason for suspension <span className="text-red-500">*</span>
              </label>
              <textarea
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="e.g., Multiple delivery complaints, policy violation, reckless driving reports..."
                rows={3}
                className="input-field w-full resize-none"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowSuspendModal(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700"
                onClick={handleSuspend}
                disabled={!suspendReason.trim() || actionLoading}
              >
                {actionLoading ? "Suspending..." : "Suspend Account"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showReactivateModal}
        onClose={() => setShowReactivateModal(false)}
        title="Reactivate Rider Account"
        size="sm"
      >
        {selectedRider && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
              <ArrowPathIcon className="h-6 w-6 shrink-0 text-emerald-500" />
              <div>
                <p className="font-semibold text-emerald-800">
                  Reactivate {selectedRider.name}?
                </p>
                <p className="mt-0.5 text-sm text-emerald-600">
                  This will restore the rider&apos;s ability to accept
                  deliveries on the platform.
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowReactivateModal(false)}
                disabled={actionLoading}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleReactivate}
                disabled={actionLoading}
              >
                {actionLoading ? "Reactivating..." : "Reactivate Account"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
