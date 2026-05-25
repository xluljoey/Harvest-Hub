"use client";

import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/ui/SearchBar";
import StatusBadge from "@/components/ui/StatusBadge";
import Tabs from "@/components/ui/Tabs";
import { formatCurrency } from "@/lib/utils";
import { useTransactions } from "@/hooks/useTransactions";

import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  BanknotesIcon,
  BuildingLibraryIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ClockIcon,
  CreditCardIcon,
  DevicePhoneMobileIcon,
  DocumentDuplicateIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  FunnelIcon,
  HashtagIcon,
  MapPinIcon,
  PhoneIcon,
  ReceiptPercentIcon,
  ShoppingCartIcon,
  UserIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { FarmerPayment, Transaction } from "@/lib/api/transaction";

const TRANSACTION_STATUSES = [
  { value: "completed", label: "Completed" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

const ITEMS_PER_PAGE = 10;

function getMethodIcon(method: string, size = "h-4 w-4") {
  switch (method) {
    case "mobile_money":
      return <DevicePhoneMobileIcon className={size} />;
    case "card":
      return <CreditCardIcon className={size} />;
    case "bank_transfer":
      return <BuildingLibraryIcon className={size} />;
    default:
      return <CreditCardIcon className={size} />;
  }
}

function getTypeConfig(type: string) {
  switch (type) {
    case "payment":
      return {
        label: "Payment",
        className: "bg-blue-50 text-blue-700",
        icon: <ShoppingCartIcon className="h-4 w-4" />,
      };
    case "refund":
      return {
        label: "Refund",
        className: "bg-purple-50 text-purple-700",
        icon: <ArrowPathIcon className="h-4 w-4" />,
      };
    case "payout":
      return {
        label: "Payout",
        className: "bg-emerald-50 text-emerald-700",
        icon: <BanknotesIcon className="h-4 w-4" />,
      };
    default:
      return {
        label: type,
        className: "bg-gray-50 text-gray-700",
        icon: <CreditCardIcon className="h-4 w-4" />,
      };
  }
}

function getFarmerPaymentStatusConfig(status: string) {
  switch (status) {
    case "PAID":
      return {
        label: "Paid",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: <CheckCircleIcon className="h-4 w-4 text-emerald-500" />,
      };
    case "PENDING":
      return {
        label: "Processing",
        className: "bg-yellow-50 text-yellow-700 border-yellow-200",
        icon: <ClockIcon className="h-4 w-4 text-yellow-500" />,
      };
    case "FAILED":
      return {
        label: "Failed",
        className: "bg-red-50 text-red-700 border-red-200",
        icon: <XCircleIcon className="h-4 w-4 text-red-500" />,
      };
    case "UNPAID":
    default:
      return {
        label: "Unpaid",
        className: "bg-gray-50 text-gray-700 border-gray-200",
        icon: <ExclamationCircleIcon className="h-4 w-4 text-gray-500" />,
      };
  }
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
}

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="animate-pulse">
          <td className="table-cell">
            <div className="h-4 w-20 rounded bg-gray-200" />
            <div className="mt-1 h-3 w-28 rounded bg-gray-100" />
          </td>
          <td className="table-cell md:table-cell">
            <div className="h-6 w-16 rounded-full bg-gray-200" />
          </td>
          <td className="table-cell lg:table-cell">
            <div className="h-4 w-24 rounded bg-gray-200" />
          </td>
          <td className="table-cell">
            <div className="h-4 w-16 rounded bg-gray-200" />
          </td>
          <td className="table-cell sm:table-cell">
            <div className="h-4 w-12 rounded bg-gray-200" />
          </td>
          <td className="table-cell lg:table-cell">
            <div className="h-4 w-16 rounded bg-gray-200" />
          </td>
          <td className="table-cell">
            <div className="h-6 w-20 rounded-full bg-gray-200" />
          </td>
          <td className="table-cell md:table-cell">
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

function FarmerPaymentStatusBadge({ payment }: { payment: FarmerPayment }) {
  const config = getFarmerPaymentStatusConfig(payment.status);

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${config.className}`}
    >
      {config.icon}
      {config.label}
    </span>
  );
}

function FarmerPaymentsSummary({ payments }: { payments: FarmerPayment[] }) {
  const paid = payments.filter((p) => p.status === "PAID").length;
  const pending = payments.filter((p) => p.status === "PENDING").length;
  const failed = payments.filter((p) => p.status === "FAILED").length;
  const unpaid = payments.filter((p) => p.status === "UNPAID").length;

  if (payments.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      {paid > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
          <CheckCircleIcon className="h-3 w-3" />
          {paid} paid
        </span>
      )}
      {pending > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full bg-yellow-50 px-2 py-0.5 text-xs font-medium text-yellow-700">
          <ClockIcon className="h-3 w-3" />
          {pending} pending
        </span>
      )}
      {failed > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
          <XCircleIcon className="h-3 w-3" />
          {failed} failed
        </span>
      )}
      {unpaid > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
          {unpaid} unpaid
        </span>
      )}
    </div>
  );
}

export default function TransactionsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [verifyingAll, setVerifyingAll] = useState(false);
  const [verifyingPaymentId, setVerifyingPaymentId] = useState<string | null>(
    null,
  );

  const {
    transactions,
    pagination,
    counts,
    summary,
    loading,
    error,
    refetch,
    verifyAllPendingPayments,
    verifySinglePayment,
  } = useTransactions({
    page: currentPage,
    limit: ITEMS_PER_PAGE,
    status: activeTab,
    search,
  });

  const tabs = [
    { key: "all", label: "All", count: counts.all ?? 0 },
    ...TRANSACTION_STATUSES.map((s) => ({
      key: s.value,
      label: s.label,
      count: counts[s.value] ?? 0,
    })),
  ];

  const pendingFarmerPayments = transactions.reduce((total, txn) => {
    return (
      total +
      (txn.farmerPayments?.filter((p) => p.status === "PENDING").length || 0)
    );
  }, 0);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleView = (txn: Transaction) => {
    setSelectedTransaction(txn);
    setCopiedRef(false);
    setShowViewModal(true);
  };

  const handleCopyRef = (ref: string) => {
    copyToClipboard(ref);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleViewOrder = (orderId: string) => {
    setShowViewModal(false);
    router.push(`/dashboard/orders?viewOrder=${orderId}`);
  };

  const handleVerifyAllPayments = async () => {
    setVerifyingAll(true);
    try {
      const result = await verifyAllPendingPayments();
      toast.success(
        `Verified: ${result.successful} successful, ${result.failed} failed, ${result.stillPending} pending`,
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to verify payments";
      toast.error(message);
    } finally {
      setVerifyingAll(false);
    }
  };

  const handleVerifySinglePayment = async (paymentId: string) => {
    setVerifyingPaymentId(paymentId);
    try {
      const result = await verifySinglePayment(paymentId);
      toast.success(`Payment status: ${result.status}`);

      if (selectedTransaction) {
        const updatedPayments = selectedTransaction.farmerPayments.map((p) =>
          p.id === paymentId ? { ...p, status: result.status } : p,
        );
        setSelectedTransaction({
          ...selectedTransaction,
          farmerPayments: updatedPayments,
        });
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to verify payment";
      toast.error(message);
    } finally {
      setVerifyingPaymentId(null);
    }
  };

  const summaryStats = summary
    ? [
        {
          label: "Total Revenue",
          value: formatCurrency(summary.totalRevenue.value),
          change: summary.totalRevenue.change,
          trend: summary.totalRevenue.trend,
          icon: BanknotesIcon,
        },
        {
          label: "Successful",
          value: summary.successful.value.toLocaleString(),
          change: summary.successful.change,
          trend: summary.successful.trend,
          icon: ArrowTrendingUpIcon,
        },
        {
          label: "Failed",
          value: summary.failed.value.toLocaleString(),
          change: summary.failed.change,
          trend: summary.failed.trend,
          icon: ArrowTrendingDownIcon,
        },
        {
          label: "Total Fees",
          value: formatCurrency(summary.totalFees.value),
          change: summary.totalFees.change,
          trend: summary.totalFees.trend,
          icon: CreditCardIcon,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track all payments and farmer disbursements
            {pagination.total > 0 && (
              <span className="ml-1 font-medium">
                ({pagination.total} total)
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pendingFarmerPayments > 0 && (
            <Button
              variant="primary"
              icon={
                verifyingAll ? (
                  <ArrowPathIcon className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowPathIcon className="h-4 w-4" />
                )
              }
              onClick={handleVerifyAllPayments}
              disabled={verifyingAll}
            >
              {verifyingAll
                ? "Verifying..."
                : `Verify Payments (${pendingFarmerPayments})`}
            </Button>
          )}
          <Button
            variant="secondary"
            icon={<ArrowDownTrayIcon className="h-4 w-4" />}
          >
            Export
          </Button>
        </div>
      </div>

      {pendingFarmerPayments > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
          <ClockIcon className="h-5 w-5 text-yellow-500" />
          <div className="flex-1">
            <p className="text-sm font-medium text-yellow-800">
              {pendingFarmerPayments} farmer payment
              {pendingFarmerPayments > 1 ? "s" : ""} pending verification
            </p>
            <p className="text-xs text-yellow-600">
              Click &quot;Verify Payments&quot; to check the status of pending
              MoMo disbursements
            </p>
          </div>
        </div>
      )}

      {summaryStats.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryStats.map((stat) => (
            <Card key={stat.label}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">
                    {stat.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50">
                  <stat.icon className="h-5 w-5 text-primary-600" />
                </div>
              </div>
              <div className="mt-2">
                <span
                  className={`text-xs font-semibold ${
                    stat.trend === "up" ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {stat.change}
                </span>
                <span className="text-xs text-gray-500"> vs last month</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {loading && summaryStats.length === 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <div className="animate-pulse">
                <div className="h-4 w-20 rounded bg-gray-200" />
                <div className="mt-2 h-8 w-28 rounded bg-gray-200" />
                <div className="mt-2 h-3 w-24 rounded bg-gray-100" />
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="overflow-x-auto">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />
      </div>

      <Card padding="none">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by transaction ID, order, customer..."
            className="max-w-md"
          />
          <Button
            variant="secondary"
            size="sm"
            icon={<FunnelIcon className="h-4 w-4" />}
          >
            Filters
          </Button>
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
                <th className="table-header">Transaction</th>
                <th className="table-header hidden md:table-cell">Type</th>
                <th className="table-header hidden lg:table-cell">
                  Payment Method
                </th>
                <th className="table-header">Amount</th>
                <th className="table-header hidden sm:table-cell">
                  Farmer Payouts
                </th>
                <th className="table-header">Status</th>
                <th className="table-header hidden md:table-cell">Date</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <TableSkeleton />
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <CreditCardIcon className="mx-auto h-12 w-12 text-gray-300" />
                    <p className="mt-2 text-sm font-medium text-gray-500">
                      No transactions found
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {search
                        ? "Try adjusting your search terms"
                        : "Transactions will appear here once payments are made"}
                    </p>
                  </td>
                </tr>
              ) : (
                transactions.map((txn) => (
                  <tr
                    key={txn.id}
                    className="transition-colors hover:bg-gray-50/50"
                  >
                    <td className="table-cell">
                      <div>
                        <p className="font-semibold text-gray-900">{txn.id}</p>
                        <p className="text-xs text-gray-500">
                          {txn.orderNumber || txn.farmer.name}
                        </p>
                      </div>
                    </td>
                    <td className="table-cell hidden md:table-cell">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${getTypeConfig(txn.type).className}`}
                      >
                        {getTypeConfig(txn.type).icon}
                        {txn.type}
                      </span>
                    </td>
                    <td className="table-cell hidden lg:table-cell">
                      <div className="flex items-center gap-2 text-gray-500">
                        {getMethodIcon(txn.method)}
                        <span className="text-sm">{txn.provider}</span>
                      </div>
                    </td>
                    <td className="table-cell font-semibold">
                      <span
                        className={
                          txn.type === "refund"
                            ? "text-purple-600"
                            : txn.type === "payout"
                              ? "text-emerald-600"
                              : "text-gray-900"
                        }
                      >
                        {txn.type === "refund" ? "-" : ""}
                        {formatCurrency(txn.amount)}
                      </span>
                    </td>
                    <td className="table-cell hidden sm:table-cell">
                      <FarmerPaymentsSummary
                        payments={txn.farmerPayments || []}
                      />
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={txn.status} />
                    </td>
                    <td className="table-cell hidden text-sm text-gray-500 md:table-cell">
                      {new Date(txn.date).toLocaleDateString()}
                    </td>
                    <td className="table-cell">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleView(txn)}
                        title="View details"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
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
        onClose={() => setShowViewModal(false)}
        title="Transaction Details"
        size="xl"
      >
        {selectedTransaction && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${getTypeConfig(selectedTransaction.type).className}`}
                  >
                    {getTypeConfig(selectedTransaction.type).icon}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      {selectedTransaction.id}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {selectedTransaction.description}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${getTypeConfig(selectedTransaction.type).className}`}
                >
                  {selectedTransaction.type}
                </span>
                <StatusBadge status={selectedTransaction.status} />
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 p-6 text-center">
              <p className="text-sm text-gray-500">
                {selectedTransaction.type === "refund"
                  ? "Refund Amount"
                  : "Transaction Amount"}
              </p>
              <p
                className={`mt-1 text-4xl font-bold ${
                  selectedTransaction.type === "refund"
                    ? "text-purple-600"
                    : "text-gray-900"
                }`}
              >
                {selectedTransaction.type === "refund" ? "-" : ""}
                {formatCurrency(selectedTransaction.amount)}
              </p>
              <div className="mt-2 flex items-center justify-center gap-4 text-sm text-gray-500">
                {selectedTransaction.fee > 0 && (
                  <span>Fee: {formatCurrency(selectedTransaction.fee)}</span>
                )}
                <span>Net: {formatCurrency(selectedTransaction.net)}</span>
              </div>
            </div>

            {selectedTransaction.failureReason && (
              <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
                <ArrowTrendingDownIcon className="h-5 w-5 shrink-0 text-red-500" />
                <div>
                  <p className="font-semibold text-red-800">Payment Failed</p>
                  <p className="mt-1 text-sm text-red-600">
                    {selectedTransaction.failureReason}
                  </p>
                </div>
              </div>
            )}

            {selectedTransaction.refundReason && (
              <div className="flex items-start gap-3 rounded-xl bg-purple-50 p-4">
                <ArrowPathIcon className="h-5 w-5 shrink-0 text-purple-500" />
                <div>
                  <p className="font-semibold text-purple-800">Refund Reason</p>
                  <p className="mt-1 text-sm text-purple-600">
                    {selectedTransaction.refundReason}
                  </p>
                </div>
              </div>
            )}

            {selectedTransaction.farmerPayments &&
              selectedTransaction.farmerPayments.length > 0 && (
                <div className="rounded-xl border border-gray-100 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="font-semibold text-gray-900">
                      Farmer Disbursements
                    </h4>
                    <FarmerPaymentsSummary
                      payments={selectedTransaction.farmerPayments}
                    />
                  </div>

                  <div className="space-y-3">
                    {selectedTransaction.farmerPayments.map((payment) => (
                      <div
                        key={payment.id}
                        className="rounded-lg border border-gray-100 bg-gray-50 p-4"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100">
                              <BanknotesIcon className="h-5 w-5 text-emerald-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {payment.farmerName}
                              </p>
                              <p className="text-xs text-gray-500">
                                {payment.farmName}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-emerald-600">
                              {formatCurrency(payment.amount)}
                            </p>
                            <FarmerPaymentStatusBadge payment={payment} />
                          </div>
                        </div>

                        <div className="mt-3 grid gap-2 border-t border-gray-200 pt-3 sm:grid-cols-2">
                          <div className="text-xs">
                            <span className="text-gray-500">Reference: </span>
                            <span className="font-mono text-gray-700">
                              {payment.reference?.slice(0, 20)}...
                            </span>
                          </div>
                          {payment.transactionId && (
                            <div className="text-xs">
                              <span className="text-gray-500">
                                MoMo TxnID:{" "}
                              </span>
                              <span className="font-mono text-gray-700">
                                {payment.transactionId.slice(0, 15)}...
                              </span>
                            </div>
                          )}
                          {payment.momoProvider && (
                            <div className="text-xs">
                              <span className="text-gray-500">Provider: </span>
                              <span className="text-gray-700">
                                {payment.momoProvider}
                              </span>
                            </div>
                          )}
                          {payment.momoNumber && (
                            <div className="text-xs">
                              <span className="text-gray-500">Number: </span>
                              <span className="text-gray-700">
                                {payment.momoNumber}
                              </span>
                            </div>
                          )}
                          {payment.paidAt && (
                            <div className="text-xs sm:col-span-2">
                              <span className="text-gray-500">Paid at: </span>
                              <span className="text-gray-700">
                                {new Date(payment.paidAt).toLocaleString()}
                              </span>
                            </div>
                          )}
                        </div>

                        {payment.status === "PENDING" && (
                          <div className="mt-3 border-t border-gray-200 pt-3">
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={
                                verifyingPaymentId === payment.id ? (
                                  <ArrowPathIcon className="h-4 w-4 animate-spin" />
                                ) : (
                                  <ArrowPathIcon className="h-4 w-4" />
                                )
                              }
                              onClick={() =>
                                handleVerifySinglePayment(payment.id)
                              }
                              disabled={verifyingPaymentId === payment.id}
                            >
                              {verifyingPaymentId === payment.id
                                ? "Checking..."
                                : "Check Status"}
                            </Button>
                          </div>
                        )}

                        {payment.status === "FAILED" && (
                          <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 p-2 text-xs text-red-600">
                            <ExclamationTriangleIcon className="h-4 w-4" />
                            <span>
                              Disbursement failed. Manual retry may be required.
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-4 font-semibold text-gray-900">
                Transaction Timeline
              </h4>
              <div className="relative">
                {selectedTransaction.timeline.map((step, idx) => (
                  <div key={idx} className="flex gap-4 pb-5 last:pb-0">
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                          step.completed
                            ? step.label.includes("Failed")
                              ? "bg-red-100"
                              : "bg-emerald-100"
                            : "bg-gray-100"
                        }`}
                      >
                        {step.completed ? (
                          step.label.includes("Failed") ? (
                            <ArrowTrendingDownIcon className="h-3.5 w-3.5 text-red-600" />
                          ) : (
                            <ReceiptPercentIcon className="h-3.5 w-3.5 text-emerald-600" />
                          )
                        ) : (
                          <ClockIcon className="h-3.5 w-3.5 text-gray-400" />
                        )}
                      </div>
                      {idx < selectedTransaction.timeline.length - 1 && (
                        <div
                          className={`mt-1 h-full w-0.5 ${
                            step.completed ? "bg-emerald-200" : "bg-gray-200"
                          }`}
                        />
                      )}
                    </div>
                    <div className="pt-0.5">
                      <p
                        className={`text-sm font-medium ${
                          step.completed ? "text-gray-900" : "text-gray-400"
                        }`}
                      >
                        {step.label}
                      </p>
                      {step.date && (
                        <p className="text-xs text-gray-500">
                          {new Date(step.date).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Payment Details
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
                  {getMethodIcon(selectedTransaction.method, "h-5 w-5")}
                  <div>
                    <p className="text-xs text-gray-500">Payment Method</p>
                    <p className="font-medium text-gray-900">
                      {selectedTransaction.provider}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
                  <HashtagIcon className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">Account</p>
                    <p className="font-medium text-gray-900">
                      {selectedTransaction.accountNumber}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 sm:col-span-2">
                  <DocumentDuplicateIcon className="h-5 w-5 text-gray-400" />
                  <div className="flex-1">
                    <p className="text-xs text-gray-500">Reference</p>
                    <p className="font-mono text-sm font-medium text-gray-900">
                      {selectedTransaction.reference}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopyRef(selectedTransaction.reference)}
                    className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-600"
                    title="Copy reference"
                  >
                    {copiedRef ? (
                      <span className="text-xs font-medium text-emerald-600">
                        Copied!
                      </span>
                    ) : (
                      <DocumentDuplicateIcon className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
                  <CalendarDaysIcon className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">Initiated</p>
                    <p className="font-medium text-gray-900">
                      {new Date(selectedTransaction.date).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-gray-50 p-3">
                  <ClockIcon className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">Completed</p>
                    <p className="font-medium text-gray-900">
                      {selectedTransaction.completedAt
                        ? new Date(
                            selectedTransaction.completedAt,
                          ).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {selectedTransaction.items.length > 0 && (
              <div className="rounded-xl border border-gray-100 p-4">
                <h4 className="mb-3 font-semibold text-gray-900">
                  Order Items
                </h4>
                <div className="divide-y divide-gray-50">
                  {selectedTransaction.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{item.name}</p>
                        <p className="text-xs text-gray-500">
                          {formatCurrency(item.price)} × {item.quantity}{" "}
                          {item.unit}
                          {item.quantity > 1 ? "s" : ""}
                        </p>
                      </div>
                      <p className="font-semibold text-gray-900">
                        {formatCurrency(item.price * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Fee Breakdown
              </h4>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="text-gray-900">
                    {formatCurrency(selectedTransaction.breakdown.subtotal)}
                  </span>
                </div>
              

                <div className="border-t border-gray-100 pt-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-700">
                      Total Farmer Payout
                    </span>
                    <span className="font-semibold text-emerald-600">
                      {formatCurrency(
                        selectedTransaction.breakdown.farmerPayout,
                      )}
                    </span>
                  </div>
                  {selectedTransaction.breakdown.riderPayout > 0 && (
                    <div className="mt-1 flex justify-between text-sm">
                      <span className="font-medium text-gray-700">
                        Rider Payout
                      </span>
                      <span className="font-semibold text-blue-600">
                        {formatCurrency(
                          selectedTransaction.breakdown.riderPayout,
                        )}
                      </span>
                    </div>
                  )}
                </div>
                <div className="border-t border-gray-100 pt-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-gray-900">
                      Total Amount
                    </span>
                    <span className="font-bold text-gray-900">
                      {formatCurrency(selectedTransaction.amount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {selectedTransaction.customer.name && (
                <div className="rounded-xl border border-gray-100 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <UserIcon className="h-4 w-4 text-gray-400" />
                    <h4 className="text-sm font-semibold text-gray-700">
                      Customer
                    </h4>
                  </div>
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={selectedTransaction.customer.avatar}
                      name={selectedTransaction.customer.name}
                      size="md"
                    />
                    <div>
                      <p className="font-medium text-gray-900">
                        {selectedTransaction.customer.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {selectedTransaction.customer.email}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
                    <PhoneIcon className="h-3.5 w-3.5" />
                    <span>{selectedTransaction.customer.phone}</span>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-gray-100 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <BanknotesIcon className="h-4 w-4 text-gray-400" />
                  <h4 className="text-sm font-semibold text-gray-700">
                    Primary Farmer
                  </h4>
                </div>
                <div className="flex items-center gap-3">
                  <Avatar
                    src={selectedTransaction.farmer.avatar}
                    name={selectedTransaction.farmer.name}
                    size="md"
                  />
                  <div>
                    <p className="font-medium text-gray-900">
                      {selectedTransaction.farmer.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {selectedTransaction.farmer.farm}
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <PhoneIcon className="h-3.5 w-3.5" />
                    <span>{selectedTransaction.farmer.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <MapPinIcon className="h-3.5 w-3.5" />
                    <span>{selectedTransaction.farmer.location}</span>
                  </div>
                </div>
              </div>
            </div>

            {selectedTransaction.orderId && (
              <div className="flex items-center justify-between rounded-xl border border-gray-100 p-4">
                <div className="flex items-center gap-3">
                  <ShoppingCartIcon className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">Linked Order</p>
                    <p className="font-semibold text-primary-600">
                      {selectedTransaction.orderNumber}
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleViewOrder(selectedTransaction.orderId)}
                >
                  View Order
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
