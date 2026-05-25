"use client";

import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/ui/SearchBar";
import StatusBadge from "@/components/ui/StatusBadge";
import Tabs from "@/components/ui/Tabs";
import { formatCurrency, formatDate } from "@/lib/utils";
import { formatRegion } from "@/lib/formatRegion";
import {
  AdminFarmer,
  FarmersCounts,
  FarmersPagination,
  getAdminFarmers,
  approveFarmer,
  rejectFarmer,
  suspendFarmer,
  reactivateFarmer,
} from "@/lib/api/farmers";
import {
  ArrowPathIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  MapPinIcon,
  NoSymbolIcon,
  PhoneIcon,
  ShoppingBagIcon,
  StarIcon,
  UserGroupIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { StarIcon as StarSolidIcon } from "@heroicons/react/24/solid";
import axios from "axios";
import Image from "next/image";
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

export default function FarmersPage() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [farmers, setFarmers] = useState<AdminFarmer[]>([]);
  const [pagination, setPagination] = useState<FarmersPagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [counts, setCounts] = useState<FarmersCounts>({
    all: 0,
    active: 0,
    suspended: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState<AdminFarmer | null>(
    null,
  );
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
  ): { status?: string; verification?: string } => {
    switch (tab) {
      case "active":
        return { status: "active" };
      case "suspended":
        return { status: "suspended" };
      case "pending":
        return { verification: "pending" };
      case "verified":
        return { verification: "verified" };
      case "rejected":
        return { verification: "rejected" };
      default:
        return {};
    }
  };

  const fetchFarmers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminFarmers({
        page: currentPage,
        limit: 20,
        search: debouncedSearch || undefined,
        ...getFilterParams(activeTab),
      });

      setFarmers(data.farmers);
      setPagination(data.pagination);
      setCounts(data.counts);
    } catch (error) {
      console.error("Failed to fetch farmers:", error);
      if (axios.isAxiosError(error) && error.response?.status !== 401) {
        toast.error("Failed to load farmers");
      }
    } finally {
      setLoading(false);
    }
  }, [currentPage, activeTab, debouncedSearch]);

  useEffect(() => {
    fetchFarmers();
  }, [fetchFarmers]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const tabs = [
    { key: "all", label: "All", count: counts.all },
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "active", label: "Active", count: counts.active },
    { key: "verified", label: "Verified", count: counts.verified },
    { key: "suspended", label: "Suspended", count: counts.suspended },
    { key: "rejected", label: "Rejected", count: counts.rejected },
  ];

  const getDisplayStatus = (farmer: AdminFarmer): string => {
    if (farmer.verification === "pending") return "pending";
    if (farmer.accountStatus === "suspended") return "suspended";
    if (farmer.verification === "rejected") return "rejected";
    return farmer.accountStatus;
  };

  const handleView = (farmer: AdminFarmer) => {
    setSelectedFarmer(farmer);
    setShowViewModal(true);
  };

  const handleApproveClick = (farmer: AdminFarmer) => {
    setSelectedFarmer(farmer);
    setShowApproveModal(true);
  };

  const handleRejectClick = (farmer: AdminFarmer) => {
    setSelectedFarmer(farmer);
    setRejectReason("");
    setShowRejectModal(true);
  };

  const handleSuspendClick = (farmer: AdminFarmer) => {
    setSelectedFarmer(farmer);
    setSuspendReason("");
    setShowSuspendModal(true);
  };

  const handleReactivateClick = (farmer: AdminFarmer) => {
    setSelectedFarmer(farmer);
    setShowReactivateModal(true);
  };

  const handleApprove = async () => {
    if (!selectedFarmer) return;
    setActionLoading(true);
    try {
      const result = await approveFarmer(selectedFarmer.id);
      toast.success(result.message);
      setShowApproveModal(false);
      setShowViewModal(false);
      fetchFarmers();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to approve farmer"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedFarmer || !rejectReason.trim()) return;
    setActionLoading(true);
    try {
      const result = await rejectFarmer(selectedFarmer.id, rejectReason.trim());
      toast.success(result.message);
      setShowRejectModal(false);
      setShowViewModal(false);
      setRejectReason("");
      fetchFarmers();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to reject farmer"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspend = async () => {
    if (!selectedFarmer || !suspendReason.trim()) return;
    setActionLoading(true);
    try {
      const result = await suspendFarmer(
        selectedFarmer.id,
        suspendReason.trim(),
      );
      toast.success(result.message);
      setShowSuspendModal(false);
      setShowViewModal(false);
      setSuspendReason("");
      fetchFarmers();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to suspend farmer"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async () => {
    if (!selectedFarmer) return;
    setActionLoading(true);
    try {
      const result = await reactivateFarmer(selectedFarmer.id);
      toast.success(result.message);
      setShowReactivateModal(false);
      setShowViewModal(false);
      fetchFarmers();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to reactivate farmer"));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Farmers</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage farmer accounts and applications
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {counts.pending > 0 && (
            <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
              <ExclamationTriangleIcon className="h-4 w-4" />
              <span className="font-medium">
                {counts.pending} pending review
              </span>
            </div>
          )}
          {farmers.some(
            (f) => f.resubmittedAt && f.verification === "pending",
          ) && (
            <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700">
              <ArrowPathIcon className="h-4 w-4" />
              <span className="font-medium">
                {
                  farmers.filter(
                    (f) => f.resubmittedAt && f.verification === "pending",
                  ).length
                }{" "}
                resubmitted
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
            placeholder="Search farmers by name, farm, location, phone..."
            className="max-w-md"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
              <p className="text-sm text-gray-500">Loading farmers...</p>
            </div>
          </div>
        ) : farmers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="rounded-full bg-gray-100 p-4">
              <UserGroupIcon className="h-8 w-8 text-gray-400" />
            </div>
            <p className="mt-4 text-lg font-medium text-gray-900">
              No farmers found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {search
                ? "Try adjusting your search terms"
                : "No farmers match this filter"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="table-header">Farmer</th>
                  <th className="table-header hidden md:table-cell">
                    Location
                  </th>
                  <th className="table-header">Status</th>
                  <th className="table-header hidden sm:table-cell">
                    Products
                  </th>
                  <th className="table-header hidden lg:table-cell">Rating</th>
                  <th className="table-header hidden lg:table-cell">Sales</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {farmers.map((farmer) => {
                  const displayStatus = getDisplayStatus(farmer);

                  return (
                    <tr
                      key={farmer.id}
                      className="transition-colors hover:bg-gray-50/50"
                    >
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={farmer.avatar || ""}
                            name={farmer.name}
                            size="md"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-gray-900">
                                {farmer.name}
                              </p>
                              {farmer.verification === "verified" && (
                                <CheckCircleIcon className="h-4 w-4 text-primary-500" />
                              )}
                            </div>
                            <p className="text-xs text-gray-500">
                              {farmer.farm}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell md:table-cell">
                        <div className="flex items-center gap-1.5 text-gray-500">
                          <MapPinIcon className="h-4 w-4 shrink-0" />
                          <div>
                            <span className="block text-sm">
                              {farmer.location}
                            </span>
                            <span className="block text-xs text-gray-400">
                              {formatRegion(farmer.region)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={displayStatus} />
                          {farmer.verification !== "verified" &&
                            displayStatus !== farmer.verification && (
                              <StatusBadge status={farmer.verification} />
                            )}

                          {farmer.resubmittedAt &&
                            farmer.verification === "pending" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                                <ArrowPathIcon className="h-3 w-3" />
                                Resubmitted
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="table-cell  sm:table-cell">
                        {farmer.products}
                      </td>
                      <td className="table-cell  lg:table-cell">
                        {farmer.rating > 0 ? (
                          <div className="flex items-center gap-1">
                            <StarIcon className="h-4 w-4 text-amber-400" />
                            <span className="font-semibold">
                              {farmer.rating.toFixed(1)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">N/A</span>
                        )}
                      </td>
                      <td className="table-cell  font-semibold lg:table-cell">
                        {farmer.totalSales}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleView(farmer)}
                            title="View details"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Button>
                          {farmer.verification === "pending" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleApproveClick(farmer)}
                                title="Approve"
                              >
                                <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRejectClick(farmer)}
                                title="Reject"
                              >
                                <XCircleIcon className="h-4 w-4 text-red-500" />
                              </Button>
                            </>
                          )}
                          {farmer.accountStatus === "active" &&
                            farmer.verification !== "pending" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSuspendClick(farmer)}
                                title="Suspend"
                              >
                                <NoSymbolIcon className="h-4 w-4 text-red-500" />
                              </Button>
                            )}
                          {farmer.accountStatus === "suspended" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReactivateClick(farmer)}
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
        onClose={() => setShowViewModal(false)}
        title="Farmer Details"
        size="xl"
      >
        {selectedFarmer && (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <Avatar
                src={selectedFarmer.avatar || ""}
                name={selectedFarmer.name}
                size="lg"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-gray-900">
                    {selectedFarmer.name}
                  </h3>
                  {selectedFarmer.verification === "verified" && (
                    <CheckCircleIcon className="h-5 w-5 text-primary-500" />
                  )}
                </div>
                <p className="text-gray-500">{selectedFarmer.farm}</p>
                <p className="text-sm text-gray-400">
                  @{selectedFarmer.username}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <StatusBadge status={selectedFarmer.accountStatus} />
                  <StatusBadge status={selectedFarmer.verification} />
                </div>
              </div>
            </div>

            {selectedFarmer.bio && (
              <div className="rounded-xl bg-gray-50 p-4">
                <h4 className="mb-1 text-xs font-semibold uppercase text-gray-400">
                  About
                </h4>
                <p className="text-sm text-gray-600">{selectedFarmer.bio}</p>
              </div>
            )}

            {selectedFarmer.verification === "rejected" &&
              selectedFarmer.rejectionReason && (
                <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
                  <XCircleIcon className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-800">
                      Application Rejected
                    </p>
                    <p className="mt-0.5 text-sm text-red-600">
                      {selectedFarmer.rejectionReason}
                    </p>
                    {selectedFarmer.rejectedAt && (
                      <p className="mt-1 text-xs text-red-400">
                        Rejected on {formatDate(selectedFarmer.rejectedAt)}
                      </p>
                    )}
                  </div>
                </div>
              )}

            {selectedFarmer.accountStatus === "suspended" &&
              selectedFarmer.suspensionReason && (
                <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4">
                  <ExclamationTriangleIcon className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-800">
                      Account Suspended
                    </p>
                    <p className="mt-0.5 text-sm text-amber-600">
                      {selectedFarmer.suspensionReason}
                    </p>
                    {selectedFarmer.suspendedAt && (
                      <p className="mt-1 text-xs text-amber-400">
                        Suspended on {formatDate(selectedFarmer.suspendedAt)}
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
                  <p className="font-medium text-gray-900 truncate">
                    {selectedFarmer.email || "Not provided"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <PhoneIcon className="h-5 w-5 shrink-0 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900">
                    {selectedFarmer.phone}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <MapPinIcon className="h-5 w-5 shrink-0 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Location</p>
                  <p className="font-medium text-gray-900">
                    {selectedFarmer.location}
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatRegion(selectedFarmer.region)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <CalendarDaysIcon className="h-5 w-5 shrink-0 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Joined</p>
                  <p className="font-medium text-gray-900">
                    {formatDate(selectedFarmer.joined)}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <ShoppingBagIcon className="mx-auto h-6 w-6 text-primary-500" />
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {selectedFarmer.products}
                </p>
                <p className="text-xs text-gray-500">Products</p>
              </div>
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <StarSolidIcon className="mx-auto h-6 w-6 text-amber-400" />
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {selectedFarmer.rating > 0
                    ? selectedFarmer.rating.toFixed(1)
                    : "N/A"}
                </p>
                <p className="text-xs text-gray-500">Rating</p>
              </div>
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <p className="text-2xl font-bold text-gray-900">
                  {selectedFarmer.totalSales}
                </p>
                <p className="text-xs text-gray-500">Total Sales</p>
              </div>
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <p className="text-2xl font-bold text-emerald-600">
                  {formatCurrency(selectedFarmer.totalSales * 50)}
                </p>
                <p className="text-xs text-gray-500">Revenue (est.)</p>
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Verification Details
              </h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">Status</span>
                  <StatusBadge status={selectedFarmer.verification} />
                </div>

                {selectedFarmer.reviewCount > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-600">
                      Times Reviewed
                    </span>
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
                      {selectedFarmer.reviewCount}
                    </span>
                  </div>
                )}
                {selectedFarmer.resubmittedAt && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-600">
                      Last Resubmitted
                    </span>
                    <span className="text-gray-500">
                      {formatDate(selectedFarmer.resubmittedAt)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">ID Document</span>
                  {selectedFarmer.idDocument ? (
                    <a
                      href={selectedFarmer.idDocument}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary-600 hover:underline"
                    >
                      <EyeIcon className="h-4 w-4" />
                      View Document
                    </a>
                  ) : (
                    <span className="text-gray-400">Not uploaded</span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">Farm Photos</span>
                  <span className="text-gray-500">
                    {selectedFarmer.farmPhotos.length} uploaded
                  </span>
                </div>
              </div>
            </div>
            {selectedFarmer.farmPhotos.length > 0 && (
              <div>
                <h4 className="mb-3 font-semibold text-gray-900">
                  Farm Photos
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {selectedFarmer.farmPhotos.map((photo, idx) => (
                    <a
                      key={idx}
                      href={photo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative overflow-hidden rounded-xl"
                    >
                      <Image
                        width={300}
                        height={200}
                        src={photo}
                        alt={`Farm photo ${idx + 1}`}
                        className="h-32 w-full rounded-xl object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
                        <EyeIcon className="h-6 w-6 text-white opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Account Information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">User ID</span>
                  <code className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                    {selectedFarmer.id}
                  </code>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">Username</span>
                  <span className="text-gray-900">
                    @{selectedFarmer.username}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">
                    Account Status
                  </span>
                  <StatusBadge status={selectedFarmer.accountStatus} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-600">
                    Member Since
                  </span>
                  <span className="text-gray-900">
                    {formatDate(selectedFarmer.joined)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-4">
              {selectedFarmer.verification === "pending" && (
                <>
                  <Button
                    onClick={() => {
                      setShowViewModal(false);
                      handleApproveClick(selectedFarmer);
                    }}
                    icon={<CheckCircleIcon className="h-4 w-4" />}
                  >
                    Approve Farmer
                  </Button>
                  <Button
                    variant="secondary"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => {
                      setShowViewModal(false);
                      handleRejectClick(selectedFarmer);
                    }}
                    icon={<XCircleIcon className="h-4 w-4" />}
                  >
                    Reject Application
                  </Button>
                </>
              )}
              {selectedFarmer.accountStatus === "active" &&
                selectedFarmer.verification !== "pending" && (
                  <Button
                    variant="secondary"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => {
                      setShowViewModal(false);
                      handleSuspendClick(selectedFarmer);
                    }}
                    icon={<NoSymbolIcon className="h-4 w-4" />}
                  >
                    Suspend Account
                  </Button>
                )}
              {selectedFarmer.accountStatus === "suspended" && (
                <Button
                  variant="secondary"
                  className="text-emerald-600 hover:bg-emerald-50"
                  onClick={() => {
                    setShowViewModal(false);
                    handleReactivateClick(selectedFarmer);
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
        title="Approve Farmer"
        size="sm"
      >
        {selectedFarmer && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
              <CheckCircleIcon className="h-6 w-6 shrink-0 text-emerald-500" />
              <div>
                <p className="font-semibold text-emerald-800">
                  Approve {selectedFarmer.name}?
                </p>
                <p className="mt-0.5 text-sm text-emerald-600">
                  This will verify the farmer&apos;s account and allow them to
                  list products on the platform.
                </p>
              </div>
            </div>

            <div className="space-y-1 rounded-xl bg-gray-50 p-3">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Farm:</span> {selectedFarmer.farm}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">Location:</span>{" "}
                {selectedFarmer.location}, {formatRegion(selectedFarmer.region)}
              </p>
              {selectedFarmer.idDocument && (
                <p className="text-sm text-gray-600">
                  <span className="font-medium">ID Document:</span>{" "}
                  <a
                    href={selectedFarmer.idDocument}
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
                {actionLoading ? "Approving..." : "Approve Farmer"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Farmer Application"
        size="sm"
      >
        {selectedFarmer && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4">
              <XCircleIcon className="h-6 w-6 shrink-0 text-red-500" />
              <div>
                <p className="font-semibold text-red-800">
                  Reject {selectedFarmer.name}&apos;s application?
                </p>
                <p className="mt-0.5 text-sm text-red-600">
                  The farmer will be notified of the rejection with the reason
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
                placeholder="e.g., Incomplete documentation, invalid ID, farm photos not provided..."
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
        title="Suspend Farmer Account"
        size="sm"
      >
        {selectedFarmer && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4">
              <ExclamationTriangleIcon className="h-6 w-6 shrink-0 text-red-500" />
              <div>
                <p className="font-semibold text-red-800">
                  Suspend {selectedFarmer.name}?
                </p>
                <p className="mt-0.5 text-sm text-red-600">
                  This will remove all their products from the marketplace and
                  prevent new listings.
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
                placeholder="e.g., Policy violation, quality complaints, fraudulent activity..."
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
        title="Reactivate Farmer Account"
        size="sm"
      >
        {selectedFarmer && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
              <ArrowPathIcon className="h-6 w-6 shrink-0 text-emerald-500" />
              <div>
                <p className="font-semibold text-emerald-800">
                  Reactivate {selectedFarmer.name}?
                </p>
                <p className="mt-0.5 text-sm text-emerald-600">
                  This will restore the farmer&apos;s ability to list products
                  and receive orders.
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
