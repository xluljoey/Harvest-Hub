/* eslint-disable @typescript-eslint/no-unused-vars */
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

import { ApiProduct } from "@/lib/api/products";
import {
  ArrowPathIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ClockIcon,
  CubeIcon,
  EyeIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  NoSymbolIcon,
  PhotoIcon,
  ShoppingCartIcon,
  TagIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import Image from "next/image";
import { useState, useEffect, useCallback, useRef } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { useProducts } from "@/hooks/useProduct";

const APPROVAL_STATUSES = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

function getStatusForBadge(approvalStatus: string): string {
  switch (approvalStatus) {
    case "APPROVED":
      return "active";
    case "PENDING":
      return "draft";
    case "REJECTED":
      return "rejected";
    default:
      return "draft";
  }
}

function LoadingSkeleton() {
  return (
    <div className="divide-y divide-gray-50">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <div className="h-10 w-10 animate-pulse rounded-lg bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-48 animate-pulse rounded bg-gray-200" />
            <div className="h-3 w-32 animate-pulse rounded bg-gray-200" />
          </div>
          <div className="h-4 w-16 animate-pulse rounded bg-gray-200" />
          <div className="h-4 w-12 animate-pulse rounded bg-gray-200" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-gray-200" />
          <div className="flex gap-1">
            <div className="h-8 w-8 animate-pulse rounded bg-gray-200" />
            <div className="h-8 w-8 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<ApiProduct | null>(
    null,
  );
  const [showViewModal, setShowViewModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const debouncedSearch = useDebounce(search, 400);

  const {
    products,
    pagination,
    loading,
    actionLoading,
    fetchProducts,
    approveProduct,
    rejectProduct,
    deleteProduct,
  } = useProducts();

  const handleSearchChange = (value: string) => {
  setSearch(value);
  setCurrentPage(1);
};


 useEffect(() => {
  fetchProducts({
    page: currentPage,
    limit: 10,
    search: debouncedSearch || undefined,
    status: activeTab !== "all" ? activeTab : undefined,
  });
}, [currentPage, debouncedSearch, activeTab, fetchProducts]);
  const getStatusCount = useCallback(
    (status: string) => {
      if (status === "all") return pagination.totalCount;
      return products.filter((p) => p.approvalStatus === status).length;
    },
    [products, pagination.totalCount],
  );

  const tabs = [
    { key: "all", label: "All Products", count: pagination.totalCount },
    ...APPROVAL_STATUSES.map((s) => ({
      key: s.value,
      label: s.label,
    })),
  ];

  const handleView = (product: ApiProduct) => {
    setSelectedProduct(product);
    setSelectedImageIndex(0);
    setShowViewModal(true);
  };

  const handleRejectClick = (product: ApiProduct) => {
    setSelectedProduct(product);
    setRejectReason("");
    setShowRejectModal(true);
  };

  const handleApproveClick = (product: ApiProduct) => {
    setSelectedProduct(product);
    setShowApproveModal(true);
  };

  const handleDeleteClick = (product: ApiProduct) => {
    setSelectedProduct(product);
    setShowDeleteModal(true);
  };

  const handleReject = async () => {
    if (!selectedProduct || !rejectReason.trim()) return;
    const success = await rejectProduct(selectedProduct.id, rejectReason);
    if (success) {
      setShowRejectModal(false);
      setRejectReason("");
    }
  };

  const handleApprove = async () => {
    if (!selectedProduct) return;
    const success = await approveProduct(selectedProduct.id);
    if (success) {
      setShowApproveModal(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedProduct) return;
    const success = await deleteProduct(selectedProduct.id);
    if (success) {
      setShowDeleteModal(false);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage all products listed on the platform
          </p>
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
            placeholder="Search products by name, category, farmer..."
            className="max-w-md"
          />
        </div>

        {loading ? (
          <LoadingSkeleton />
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <CubeIcon className="h-12 w-12 text-gray-300" />
            <h3 className="mt-4 text-lg font-semibold text-gray-900">
              No products found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {search
                ? "Try adjusting your search or filters"
                : "No products have been listed yet"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="table-header">Product</th>
                  <th className="table-header hidden lg:table-cell">Farmer</th>
                  <th className="table-header">Price</th>
                  <th className="table-header hidden sm:table-cell">Stock</th>
                  <th className="table-header hidden lg:table-cell">Sold</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map((product) => (
                  <tr
                    key={product.id}
                    className="transition-colors hover:bg-gray-50/50"
                  >
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        {product.images.length > 0 ? (
                          <Image
                            width={40}
                            height={40}
                            src={product.images[0]}
                            alt={product.name}
                            className="h-10 w-10 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
                            <PhotoIcon className="h-5 w-5 text-gray-400" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-gray-900">
                            {product.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {product.unit}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell lg:table-cell">
                      <div className="flex items-center gap-2">
                        <Avatar
                          src={product.farmer?.avatar ?? undefined}
                          name={product.farmer?.name ?? "Unknown"}
                          size="sm"
                        />
                        <div>
                          <span className="text-sm text-gray-600">
                            {product.farmer.name}
                          </span>
                          {product.farmer.farmName && (
                            <p className="text-xs text-gray-400">
                              {product.farmer.farmName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell font-semibold">
                      {formatCurrency(product.price)}
                      <span className="text-xs font-normal text-gray-400">
                        /{product.unit}
                      </span>
                    </td>
                    <td className="table-cell sm:table-cell">
                      <span
                        className={`font-semibold ${
                          product.quantity === 0
                            ? "text-red-500"
                            : product.quantity < 20
                              ? "text-amber-500"
                              : "text-gray-900"
                        }`}
                      >
                        {product.quantity}
                      </span>
                    </td>
                    <td className="table-cell text-gray-500 lg:table-cell">
                      {product.sold.toLocaleString()}
                    </td>
                    <td className="table-cell">
                      <StatusBadge
                        status={getStatusForBadge(product.approvalStatus)}
                      />
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleView(product)}
                          title="View details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </Button>

                        {(product.approvalStatus === "PENDING" ||
                          product.approvalStatus === "REJECTED") && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleApproveClick(product)}
                            title="Approve product"
                            disabled={actionLoading === product.id}
                          >
                            <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                          </Button>
                        )}

                        {(product.approvalStatus === "PENDING" ||
                          product.approvalStatus === "APPROVED") && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRejectClick(product)}
                            title="Reject product"
                            disabled={actionLoading === product.id}
                          >
                            <NoSymbolIcon className="h-4 w-4 text-red-500" />
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteClick(product)}
                          title="Delete product"
                          disabled={actionLoading === product.id}
                        >
                          <TrashIcon className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && products.length > 0 && (
          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </Card>

      <Modal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        title="Product Details"
        size="xl"
      >
        {selectedProduct && (
          <div className="space-y-6">
            {selectedProduct.approvalStatus === "REJECTED" &&
              selectedProduct.rejectionReason && (
                <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
                  <ExclamationTriangleIcon className="h-5 w-5 shrink-0 text-red-500" />
                  <div>
                    <p className="font-semibold text-red-800">
                      Product Rejected
                    </p>
                    <p className="mt-1 text-sm text-red-600">
                      {selectedProduct.rejectionReason}
                    </p>
                    {selectedProduct.rejectedAt && (
                      <p className="mt-1 text-xs text-red-400">
                        Rejected on {formatDate(selectedProduct.rejectedAt)}
                      </p>
                    )}
                  </div>
                </div>
              )}

            {selectedProduct.approvalStatus === "PENDING" && (
              <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4">
                <ClockIcon className="h-5 w-5 shrink-0 text-amber-500" />
                <div>
                  <p className="font-semibold text-amber-800">Pending Review</p>
                  <p className="mt-0.5 text-sm text-amber-600">
                    This product is awaiting admin approval before it can be
                    listed on the marketplace.
                  </p>
                </div>
              </div>
            )}
            <div>
              {selectedProduct.images.length > 0 ? (
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-xl">
                    <Image
                      width={800}
                      height={400}
                      src={selectedProduct.images[selectedImageIndex]}
                      alt={selectedProduct.name}
                      className="h-64 w-full object-cover"
                    />
                  </div>
                  {selectedProduct.images.length > 1 && (
                    <div className="flex gap-2">
                      {selectedProduct.images.map((img, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedImageIndex(idx)}
                          className={`overflow-hidden rounded-lg border-2 transition-all ${
                            idx === selectedImageIndex
                              ? "border-primary-500"
                              : "border-transparent opacity-60 hover:opacity-100"
                          }`}
                        >
                          <Image
                            width={80}
                            height={80}
                            src={img}
                            alt={`${selectedProduct.name} ${idx + 1}`}
                            className="h-16 w-16 object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-xl bg-gray-100">
                  <div className="text-center">
                    <PhotoIcon className="mx-auto h-12 w-12 text-gray-300" />
                    <p className="mt-2 text-sm text-gray-400">
                      No images uploaded
                    </p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold text-gray-900">
                    {selectedProduct.name}
                  </h3>
                  <StatusBadge
                    status={getStatusForBadge(selectedProduct.approvalStatus)}
                  />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                  <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                    <TagIcon className="h-3 w-3" />
                    {selectedProduct.unit}
                  </span>
                  {selectedProduct.resubmittedAt && (
                    <span className="text-xs text-blue-500">
                      Resubmitted on {formatDate(selectedProduct.resubmittedAt)}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-primary-600">
                  {formatCurrency(selectedProduct.price)}
                </p>
                <p className="text-sm text-gray-500">
                  per {selectedProduct.unit}
                </p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 font-semibold text-gray-900">Description</h4>
              <p className="text-sm leading-relaxed text-gray-600">
                {selectedProduct.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <CubeIcon className="mx-auto h-5 w-5 text-blue-500" />
                <p
                  className={`mt-1 text-xl font-bold ${
                    selectedProduct.quantity === 0
                      ? "text-red-500"
                      : selectedProduct.quantity < 20
                        ? "text-amber-500"
                        : "text-gray-900"
                  }`}
                >
                  {selectedProduct.quantity}
                </p>
                <p className="text-xs text-gray-500">In Stock</p>
              </div>
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <ShoppingCartIcon className="mx-auto h-5 w-5 text-emerald-500" />
                <p className="mt-1 text-xl font-bold text-gray-900">
                  {selectedProduct.sold.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">Total Sold</p>
              </div>
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <ClockIcon className="mx-auto h-5 w-5 text-amber-500" />
                <p className="mt-1 text-xl font-bold text-gray-900">
                  {selectedProduct.reviewCount}
                </p>
                <p className="text-xs text-gray-500">Admin Reviews</p>
              </div>
              <div className="rounded-xl border border-gray-100 p-4 text-center">
                <CheckCircleIcon className="mx-auto h-5 w-5 text-primary-500" />
                <p className="mt-1 text-xl font-bold text-gray-900">
                  {selectedProduct.isAvailable ? "Yes" : "No"}
                </p>
                <p className="text-xs text-gray-500">Available</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-3">
                <CalendarDaysIcon className="h-4 w-4 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Listed On</p>
                  <p className="text-sm font-medium text-gray-900">
                    {formatDate(selectedProduct.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-3">
                <ClockIcon className="h-4 w-4 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Last Updated</p>
                  <p className="text-sm font-medium text-gray-900">
                    {formatDate(selectedProduct.updatedAt)}
                  </p>
                </div>
              </div>
              {selectedProduct.approvedAt && (
                <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3">
                  <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                  <div>
                    <p className="text-xs text-emerald-600">Approved On</p>
                    <p className="text-sm font-medium text-emerald-900">
                      {formatDate(selectedProduct.approvedAt)}
                    </p>
                  </div>
                </div>
              )}
              {selectedProduct.rejectedAt && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3">
                  <NoSymbolIcon className="h-4 w-4 text-red-500" />
                  <div>
                    <p className="text-xs text-red-600">Rejected On</p>
                    <p className="text-sm font-medium text-red-900">
                      {formatDate(selectedProduct.rejectedAt)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-gray-100 p-4">
              <h4 className="mb-3 font-semibold text-gray-900">
                Farmer Details
              </h4>
              <div className="flex items-start gap-4">
                <Avatar
                  src={selectedProduct.farmer.avatar || undefined}
                  name={selectedProduct.farmer.name}
                  size="lg"
                />
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">
                    {selectedProduct.farmer.name}
                  </p>
                  {selectedProduct.farmer.farmName && (
                    <p className="text-sm text-gray-500">
                      {selectedProduct.farmer.farmName}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                    {selectedProduct.farmer.farmLocation && (
                      <span className="flex items-center gap-1">
                        <MapPinIcon className="h-3.5 w-3.5" />
                        {selectedProduct.farmer.farmLocation}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {selectedProduct.farmer.totalProducts !== undefined && (
                      <div className="rounded-lg bg-gray-50 p-2 text-center">
                        <p className="text-lg font-bold text-gray-900">
                          {selectedProduct.farmer.totalProducts}
                        </p>
                        <p className="text-xs text-gray-500">Products</p>
                      </div>
                    )}
                    <div className="rounded-lg bg-gray-50 p-2 text-center">
                      <p className="text-xs text-gray-500">Email</p>
                      <p className="truncate text-xs font-medium text-gray-900">
                        {selectedProduct.farmer.email}
                      </p>
                    </div>
                    {selectedProduct.farmer.phone && (
                      <div className="rounded-lg bg-gray-50 p-2 text-center">
                        <p className="text-xs text-gray-500">Phone</p>
                        <p className="text-xs font-medium text-gray-900">
                          {selectedProduct.farmer.phone}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-4">
              {(selectedProduct.approvalStatus === "PENDING" ||
                selectedProduct.approvalStatus === "REJECTED") && (
                <Button
                  onClick={() => {
                    setShowViewModal(false);
                    handleApproveClick(selectedProduct);
                  }}
                  icon={<CheckCircleIcon className="h-4 w-4" />}
                  disabled={actionLoading === selectedProduct.id}
                >
                  Approve Product
                </Button>
              )}
              {(selectedProduct.approvalStatus === "PENDING" ||
                selectedProduct.approvalStatus === "APPROVED") && (
                <Button
                  variant="secondary"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => {
                    setShowViewModal(false);
                    handleRejectClick(selectedProduct);
                  }}
                  icon={<NoSymbolIcon className="h-4 w-4" />}
                  disabled={actionLoading === selectedProduct.id}
                >
                  Reject Product
                </Button>
              )}
              <Button
                variant="secondary"
                className="text-red-600 hover:bg-red-50"
                onClick={() => {
                  setShowViewModal(false);
                  handleDeleteClick(selectedProduct);
                }}
                icon={<TrashIcon className="h-4 w-4" />}
                disabled={actionLoading === selectedProduct.id}
              >
                Delete Product
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Product"
        size="md"
      >
        {selectedProduct && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
              <NoSymbolIcon className="h-6 w-6 shrink-0 text-red-500" />
              <div>
                <p className="font-semibold text-red-800">
                  Reject &quot;{selectedProduct.name}&quot;?
                </p>
                <p className="mt-0.5 text-sm text-red-600">
                  This product will be removed from the marketplace. The farmer
                  will be notified with the reason provided.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
              {selectedProduct.images.length > 0 ? (
                <Image
                  width={48}
                  height={48}
                  src={selectedProduct.images[0]}
                  alt={selectedProduct.name}
                  className="h-12 w-12 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-200">
                  <PhotoIcon className="h-6 w-6 text-gray-400" />
                </div>
              )}
              <div>
                <p className="font-medium text-gray-900">
                  {selectedProduct.name}
                </p>
                <p className="text-sm text-gray-500">
                  by {selectedProduct.farmer.name} •{" "}
                  {formatCurrency(selectedProduct.price)}/{selectedProduct.unit}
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
                placeholder="Explain why this product is being rejected. This will be sent to the farmer."
                rows={5}
                className="input-field w-full resize-none"
              />
              <p className="mt-1.5 text-xs text-gray-400">
                Be specific so the farmer can resolve the issue and relist the
                product.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowRejectModal(false)}
                disabled={!!actionLoading}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700"
                onClick={handleReject}
                disabled={!rejectReason.trim() || !!actionLoading}
                loading={actionLoading === selectedProduct.id}
              >
                Reject Product
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        title="Approve Product"
        size="sm"
      >
        {selectedProduct && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4">
              <CheckCircleIcon className="h-6 w-6 shrink-0 text-emerald-500" />
              <div>
                <p className="font-semibold text-emerald-800">
                  Approve &quot;{selectedProduct.name}&quot;?
                </p>
                <p className="mt-0.5 text-sm text-emerald-600">
                  This product will be made visible on the marketplace and
                  available for customers to purchase.
                </p>
              </div>
            </div>

            {selectedProduct.rejectionReason && (
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs font-medium text-amber-700">
                  Previous Rejection Reason:
                </p>
                <p className="mt-1 text-sm text-amber-600">
                  {selectedProduct.rejectionReason}
                </p>
              </div>
            )}

            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
              {selectedProduct.images.length > 0 ? (
                <Image
                  width={48}
                  height={48}
                  src={selectedProduct.images[0]}
                  alt={selectedProduct.name}
                  className="h-12 w-12 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-200">
                  <PhotoIcon className="h-6 w-6 text-gray-400" />
                </div>
              )}
              <div>
                <p className="font-medium text-gray-900">
                  {selectedProduct.name}
                </p>
                <p className="text-sm text-gray-500">
                  by {selectedProduct.farmer.name} •{" "}
                  {formatCurrency(selectedProduct.price)}/{selectedProduct.unit}
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowApproveModal(false)}
                disabled={!!actionLoading}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleApprove}
                disabled={!!actionLoading}
                loading={actionLoading === selectedProduct.id}
              >
                Approve Product
              </Button>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Product"
        size="sm"
      >
        {selectedProduct && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
              <ExclamationTriangleIcon className="h-6 w-6 shrink-0 text-red-500" />
              <div>
                <p className="font-semibold text-red-800">
                  Delete &quot;{selectedProduct.name}&quot;?
                </p>
                <p className="mt-0.5 text-sm text-red-600">
                  This action cannot be undone. The product will be permanently
                  removed from the platform along with all associated data.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
              {selectedProduct.images.length > 0 ? (
                <Image
                  width={48}
                  height={48}
                  src={selectedProduct.images[0]}
                  alt={selectedProduct.name}
                  className="h-12 w-12 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-200">
                  <PhotoIcon className="h-6 w-6 text-gray-400" />
                </div>
              )}
              <div>
                <p className="font-medium text-gray-900">
                  {selectedProduct.name}
                </p>
                <p className="text-sm text-gray-500">
                  {selectedProduct.sold.toLocaleString()} sold
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowDeleteModal(false)}
                disabled={!!actionLoading}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700"
                onClick={handleDelete}
                disabled={!!actionLoading}
                loading={actionLoading === selectedProduct.id}
              >
                Delete Permanently
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
