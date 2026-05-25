"use client";

import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/ui/SearchBar";
import StatusBadge from "@/components/ui/StatusBadge";
import Tabs from "@/components/ui/Tabs";
import { AdminBuyer, BuyersCounts, BuyersPagination, getAdminBuyers, reactivateBuyer, suspendBuyer } from "@/lib/api/buyer";

import { formatCurrency, formatDate } from "@/lib/utils";

import {
  ArrowPathIcon,
  CalendarDaysIcon,
  CurrencyDollarIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  NoSymbolIcon,
  PhoneIcon,
  ShoppingCartIcon,
  UserGroupIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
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

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [buyers, setBuyers] = useState<AdminBuyer[]>([]);
  const [pagination, setPagination] = useState<BuyersPagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [counts, setCounts] = useState<BuyersCounts>({
    all: 0,
    active: 0,
    suspended: 0,
    inactive: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedBuyer, setSelectedBuyer] = useState<AdminBuyer | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showReactivateModal, setShowReactivateModal] = useState(false);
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

  const getStatusParam = (tab: string): string | undefined => {
    switch (tab) {
      case "active":
        return "active";
      case "suspended":
        return "suspended";
      case "inactive":
        return "inactive";
      default:
        return undefined;
    }
  };

  const fetchBuyers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminBuyers({
        page: currentPage,
        limit: 20,
        search: debouncedSearch || undefined,
        status: getStatusParam(activeTab),
      });
      setBuyers(data.buyers);
      setPagination(data.pagination);
      setCounts(data.counts);
    } catch (error) {
      console.error("Failed to fetch buyers:", error);
      toast.error("Failed to load buyers");
    } finally {
      setLoading(false);
    }
  }, [currentPage, activeTab, debouncedSearch]);

  useEffect(() => {
    fetchBuyers();
  }, [fetchBuyers]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const tabs = [
    { key: "all", label: "All", count: counts.all },
    { key: "active", label: "Active", count: counts.active },
    { key: "suspended", label: "Suspended", count: counts.suspended },
    { key: "inactive", label: "Inactive", count: counts.inactive },
  ];

  const handleView = (buyer: AdminBuyer) => {
    setSelectedBuyer(buyer);
    setShowViewModal(true);
  };

  const handleSuspendClick = (buyer: AdminBuyer) => {
    setSelectedBuyer(buyer);
    setSuspendReason("");
    setShowSuspendModal(true);
  };

  const handleReactivateClick = (buyer: AdminBuyer) => {
    setSelectedBuyer(buyer);
    setShowReactivateModal(true);
  };

  const handleSuspend = async () => {
    if (!selectedBuyer || !suspendReason.trim()) return;
    setActionLoading(true);
    try {
      const result = await suspendBuyer(selectedBuyer.id, suspendReason.trim());
      toast.success(result.message);
      setShowSuspendModal(false);
      setShowViewModal(false);
      setSuspendReason("");
      fetchBuyers();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to suspend buyer"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async () => {
    if (!selectedBuyer) return;
    setActionLoading(true);
    try {
      const result = await reactivateBuyer(selectedBuyer.id);
      toast.success(result.message);
      setShowReactivateModal(false);
      setShowViewModal(false);
      fetchBuyers();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to reactivate buyer"));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage buyers and customers
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-gray-500">Total Users</p>
          <p className="mt-1 text-2xl font-bold text-primary-600">
            {counts.all}
          </p>
          <p className="mt-1 text-xs text-gray-400">All registered buyers</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Active Users</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {counts.active}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {counts.all > 0
              ? `${Math.round((counts.active / counts.all) * 100)}% of total`
              : "0% of total"}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-gray-500">Suspended</p>
          <p className="mt-1 text-2xl font-bold text-red-600">
            {counts.suspended}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {counts.all > 0
              ? `${((counts.suspended / counts.all) * 100).toFixed(1)}% of total`
              : "0% of total"}
          </p>
        </Card>
      </div>

      <div className="overflow-x-auto">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />
      </div>

      <Card padding="none">
        <div className="border-b border-gray-100 p-4">
          <SearchBar
            value={search}
            onChange={handleSearchChange}
            placeholder="Search users by name, email, phone..."
            className="max-w-md"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
              <p className="text-sm text-gray-500">Loading users...</p>
            </div>
          </div>
        ) : buyers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="rounded-full bg-gray-100 p-4">
              <UserGroupIcon className="h-8 w-8 text-gray-400" />
            </div>
            <p className="mt-4 text-lg font-medium text-gray-900">
              No users found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              {search
                ? "Try adjusting your search terms"
                : "No users match this filter"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="table-header">User</th>
                  <th className="table-header hidden md:table-cell">Phone</th>
                  <th className="table-header">Status</th>
                  <th className="table-header hidden sm:table-cell">Orders</th>
                  <th className="table-header hidden lg:table-cell">
                    Total Spent
                  </th>
                  <th className="table-header hidden lg:table-cell">Joined</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {buyers.map((buyer) => (
                  <tr
                    key={buyer.id}
                    className="transition-colors hover:bg-gray-50/50"
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={buyer.avatar}
                          name={buyer.name}
                          size="md"
                        />
                        <div>
                          <p className="font-semibold text-gray-900">
                            {buyer.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {buyer.email || `@${buyer.username}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell md:table-cell">{buyer.phone}</td>
                    <td className="table-cell">
                      <StatusBadge status={buyer.accountStatus} />
                    </td>
                    <td className="table-cell sm:table-cell">{buyer.orders}</td>
                    <td className="table-cell font-semibold lg:table-cell">
                      {formatCurrency(buyer.totalSpent)}
                    </td>
                    <td className="table-cell text-gray-500 lg:table-cell">
                      {formatDate(buyer.joined)}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleView(buyer)}
                          title="View details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Button>
                        {buyer.accountStatus === "active" ||
                        buyer.accountStatus === "inactive" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSuspendClick(buyer)}
                            title="Suspend user"
                          >
                            <NoSymbolIcon className="h-4 w-4 text-red-500" />
                          </Button>
                        ) : buyer.accountStatus === "suspended" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleReactivateClick(buyer)}
                            title="Reactivate user"
                          >
                            <ArrowPathIcon className="h-4 w-4 text-emerald-500" />
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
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
        title="User Details"
        size="lg"
      >
        {selectedBuyer && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar
                src={selectedBuyer.avatar}
                name={selectedBuyer.name}
                size="lg"
              />
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  {selectedBuyer.name}
                </h3>
                <p className="text-sm text-gray-400">
                  @{selectedBuyer.username}
                </p>
                <StatusBadge
                  status={selectedBuyer.accountStatus}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <EnvelopeIcon className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="font-medium text-gray-900">
                    {selectedBuyer.email || "Not provided"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <PhoneIcon className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900">
                    {selectedBuyer.phone}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <CalendarDaysIcon className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Joined</p>
                  <p className="font-medium text-gray-900">
                    {formatDate(selectedBuyer.joined)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <UserIcon className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Last Updated</p>
                  <p className="font-medium text-gray-900">
                    {formatDate(selectedBuyer.updatedAt)}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <ShoppingCartIcon className="mx-auto h-6 w-6 text-primary-500" />
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {selectedBuyer.orders}
                </p>
                <p className="text-xs text-gray-500">Total Orders</p>
              </div>
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <CurrencyDollarIcon className="mx-auto h-6 w-6 text-emerald-500" />
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {formatCurrency(selectedBuyer.totalSpent)}
                </p>
                <p className="text-xs text-gray-500">Total Spent</p>
              </div>
            </div>

            {selectedBuyer.addresses.length > 0 && (
              <div>
                <h4 className="mb-3 font-semibold text-gray-900">
                  Delivery Addresses
                </h4>
                <div className="space-y-2">
                  {selectedBuyer.addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="flex items-center justify-between rounded-xl border border-gray-100 p-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-900">
                            {addr.label}
                          </p>
                          {addr.isDefault && (
                            <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm text-gray-500">
                          {addr.address}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 border-t border-gray-100 pt-4">
              {selectedBuyer.accountStatus !== "suspended" ? (
                <Button
                  variant="secondary"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => {
                    setShowViewModal(false);
                    handleSuspendClick(selectedBuyer);
                  }}
                  icon={<NoSymbolIcon className="h-4 w-4" />}
                >
                  Suspend Account
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  className="text-emerald-600 hover:bg-emerald-50"
                  onClick={() => {
                    setShowViewModal(false);
                    handleReactivateClick(selectedBuyer);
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
        isOpen={showSuspendModal}
        onClose={() => setShowSuspendModal(false)}
        title="Suspend User Account"
        size="sm"
      >
        {selectedBuyer && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4">
              <ExclamationTriangleIcon className="h-6 w-6 shrink-0 text-red-500" />
              <div>
                <p className="font-semibold text-red-800">
                  Suspend {selectedBuyer.name}?
                </p>
                <p className="mt-0.5 text-sm text-red-600">
                  This user will be unable to place orders or access their
                  account.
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
                placeholder="Provide a reason for suspending this account..."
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
        title="Reactivate User Account"
        size="sm"
      >
        {selectedBuyer && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
              <ArrowPathIcon className="h-6 w-6 shrink-0 text-emerald-500" />
              <div>
                <p className="font-semibold text-emerald-800">
                  Reactivate {selectedBuyer.name}?
                </p>
                <p className="mt-0.5 text-sm text-emerald-600">
                  This will restore full access to the user&apos;s account.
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
