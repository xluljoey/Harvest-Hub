"use client";

import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import SearchBar from "@/components/ui/SearchBar";
import Tabs from "@/components/ui/Tabs";
import { formatDate } from "@/lib/utils";
import {
  AdminProductReview,
  AdminRiderReview,
  deleteProductReview,
  deleteRiderReview,
  getAdminProductReviews,
  getAdminRiderReviews,
  ReviewStats,
} from "@/lib/api/reviews";
import {
  CalendarDaysIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  ShoppingBagIcon,
  TrashIcon,
  UserIcon,
  TruckIcon,
} from "@heroicons/react/24/outline";
import { StarIcon as StarSolidIcon } from "@heroicons/react/24/solid";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

function RatingStars({
  rating,
  size = "sm",
}: {
  rating: number;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <StarSolidIcon
          key={star}
          className={`${sizeClasses[size]} ${
            star <= rating ? "text-amber-400" : "text-gray-200"
          }`}
        />
      ))}
    </div>
  );
}

function getRatingLabel(rating: number) {
  if (rating >= 5) return { label: "Excellent", color: "text-emerald-600" };
  if (rating >= 4) return { label: "Good", color: "text-emerald-500" };
  if (rating >= 3) return { label: "Average", color: "text-amber-500" };
  if (rating >= 2) return { label: "Poor", color: "text-orange-500" };
  return { label: "Terrible", color: "text-red-500" };
}

function RatingDistributionCard({ stats }: { stats: ReviewStats }) {
  return (
    <>
      <Card className="sm:col-span-2 lg:col-span-1">
        <div className="flex flex-col items-center text-center">
          <p className="text-5xl font-bold text-gray-900">
            {stats.averageRating}
          </p>
          <RatingStars rating={Math.round(stats.averageRating)} size="md" />
          <p className="mt-1 text-sm text-gray-500">
            Based on {stats.totalReviews.toLocaleString()} reviews
          </p>
        </div>
      </Card>
      <Card className="sm:col-span-2">
        <h3 className="mb-3 text-sm font-semibold text-gray-700">
          Rating Distribution
        </h3>
        <div className="space-y-2">
          {stats.distribution.map((item) => (
            <div key={item.stars} className="flex items-center gap-3">
              <div className="flex w-12 items-center gap-1">
                <span className="text-sm font-medium text-gray-700">
                  {item.stars}
                </span>
                <StarSolidIcon className="h-3.5 w-3.5 text-amber-400" />
              </div>
              <div className="flex-1">
                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
              <span className="w-12 text-right text-sm text-gray-500">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

export default function ReviewsPage() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("products");
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [productReviews, setProductReviews] = useState<AdminProductReview[]>(
    [],
  );
  const [productStats, setProductStats] = useState<ReviewStats>({
    averageRating: 0,
    totalReviews: 0,
    distribution: [],
  });
  const [productPagination, setProductPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [riderReviews, setRiderReviews] = useState<AdminRiderReview[]>([]);
  const [riderStats, setRiderStats] = useState<ReviewStats>({
    averageRating: 0,
    totalReviews: 0,
    distribution: [],
  });
  const [riderPagination, setRiderPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [selectedProductReview, setSelectedProductReview] =
    useState<AdminProductReview | null>(null);
  const [selectedRiderReview, setSelectedRiderReview] =
    useState<AdminRiderReview | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchProductReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getAdminProductReviews({
        page: currentPage,
        limit: 10,
        search: search || undefined,
        rating: ratingFilter || undefined,
      });
      setProductReviews(data.reviews);
      setProductStats(data.stats);
      setProductPagination(data.pagination);
    } catch (error) {
      console.error("Failed to fetch product reviews:", error);
      toast.error("Failed to load product reviews");
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, search, ratingFilter]);

  const fetchRiderReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getAdminRiderReviews({
        page: currentPage,
        limit: 10,
        search: search || undefined,
        rating: ratingFilter || undefined,
      });
      setRiderReviews(data.reviews);
      setRiderStats(data.stats);
      setRiderPagination(data.pagination);
    } catch (error) {
      console.error("Failed to fetch rider reviews:", error);
      toast.error("Failed to load rider reviews");
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, search, ratingFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, search, ratingFilter]);

  useEffect(() => {
    if (activeTab === "products") {
      fetchProductReviews();
    } else {
      fetchRiderReviews();
    }
  }, [activeTab, fetchProductReviews, fetchRiderReviews]);

  const handleViewProductReview = (review: AdminProductReview) => {
    setSelectedProductReview(review);
    setSelectedRiderReview(null);
    setShowViewModal(true);
  };

  const handleViewRiderReview = (review: AdminRiderReview) => {
    setSelectedRiderReview(review);
    setSelectedProductReview(null);
    setShowViewModal(true);
  };

  const handleDeleteProductClick = (review: AdminProductReview) => {
    setSelectedProductReview(review);
    setSelectedRiderReview(null);
    setShowDeleteModal(true);
  };

  const handleDeleteRiderClick = (review: AdminRiderReview) => {
    setSelectedRiderReview(review);
    setSelectedProductReview(null);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      if (selectedProductReview) {
        await deleteProductReview(selectedProductReview.id);
        toast.success("Product review deleted successfully");
        fetchProductReviews();
      } else if (selectedRiderReview) {
        await deleteRiderReview(selectedRiderReview.id);
        toast.success("Rider review deleted successfully");
        fetchRiderReviews();
      }
      setShowDeleteModal(false);
    } catch (error) {
      console.error("Delete review error:", error);
      toast.error("Failed to delete review");
    } finally {
      setIsDeleting(false);
    }
  };

  const tabs = [
    {
      key: "products",
      label: "Product Reviews",
      count: productStats.totalReviews,
    },
    {
      key: "riders",
      label: "Rider Reviews",
      count: riderStats.totalReviews,
    },
  ];

  const currentStats = activeTab === "products" ? productStats : riderStats;
  const currentPagination =
    activeTab === "products" ? productPagination : riderPagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Reviews</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage customer and rider reviews
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <RatingDistributionCard stats={currentStats} />
      </div>

      <div className="overflow-x-auto">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      <Card padding="none">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={
              activeTab === "products"
                ? "Search by customer, product, farmer, comment..."
                : "Search by reviewer, rider, comment..."
            }
            className="max-w-md flex-1"
          />
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Rating:</span>
            <select
              value={ratingFilter || ""}
              onChange={(e) =>
                setRatingFilter(
                  e.target.value ? parseInt(e.target.value) : null,
                )
              }
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
              <p className="mt-3 text-sm text-gray-500">Loading reviews...</p>
            </div>
          </div>
        ) : (
          <>
            {activeTab === "products" && (
              <div className="divide-y divide-gray-50">
                {productReviews.length === 0 ? (
                  <div className="py-16 text-center">
                    <p className="text-gray-500">No product reviews found</p>
                  </div>
                ) : (
                  productReviews.map((review) => (
                    <div
                      key={review.id}
                      className="p-4 transition-colors hover:bg-gray-50/50 sm:p-6"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex-1">
                          <div className="flex items-start gap-3">
                            <Avatar
                              src={review.customer.avatar || ""}
                              name={review.customer.name}
                              size="md"
                            />
                            <div className="flex-1">
                              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                                <p className="font-semibold text-gray-900">
                                  {review.customer.name}
                                </p>
                                <RatingStars rating={review.rating} />
                                <span
                                  className={`text-xs font-medium ${getRatingLabel(review.rating).color}`}
                                >
                                  {getRatingLabel(review.rating).label}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-gray-500">
                                {review.product.name} • {review.farmer.name} •{" "}
                                {formatDate(review.createdAt)}
                              </p>
                              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-600">
                                {review.comment || "No comment provided"}
                              </p>
                              <div className="mt-2 flex items-center gap-4">
                                <span className="text-xs text-gray-400">
                                  Order: {review.orderId}
                                </span>
                                <span className="text-xs text-gray-400">
                                  Qty: {review.quantity} {review.product.unit}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 sm:flex-col">
                          <Button
                            variant="ghost"
                            size="sm"
                            title="View"
                            onClick={() => handleViewProductReview(review)}
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Delete permanently"
                            onClick={() => handleDeleteProductClick(review)}
                          >
                            <TrashIcon className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === "riders" && (
              <div className="divide-y divide-gray-50">
                {riderReviews.length === 0 ? (
                  <div className="py-16 text-center">
                    <p className="text-gray-500">No rider reviews found</p>
                  </div>
                ) : (
                  riderReviews.map((review) => (
                    <div
                      key={review.id}
                      className="p-4 transition-colors hover:bg-gray-50/50 sm:p-6"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex-1">
                          <div className="flex items-start gap-3">
                            <Avatar
                              src={review.reviewer.avatar || ""}
                              name={review.reviewer.name}
                              size="md"
                            />
                            <div className="flex-1">
                              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                                <p className="font-semibold text-gray-900">
                                  {review.reviewer.name}
                                </p>
                                <RatingStars rating={review.rating} />
                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                                  {review.reviewerRole}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-gray-500">
                                Rider: {review.rider.name} •{" "}
                                {formatDate(review.createdAt)}
                              </p>
                              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-600">
                                {review.comment || "No comment provided"}
                              </p>
                              <div className="mt-2 flex items-center gap-4">
                                <span className="text-xs text-gray-400">
                                  Order: {review.orderId}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 sm:flex-col">
                          <Button
                            variant="ghost"
                            size="sm"
                            title="View"
                            onClick={() => handleViewRiderReview(review)}
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Delete permanently"
                            onClick={() => handleDeleteRiderClick(review)}
                          >
                            <TrashIcon className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            <Pagination
              currentPage={currentPage}
              totalPages={currentPagination.totalPages}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </Card>
      <Modal
        isOpen={showViewModal && !!selectedProductReview}
        onClose={() => {
          setShowViewModal(false);
          setSelectedProductReview(null);
        }}
        title="Product Review Details"
        size="xl"
      >
        {selectedProductReview && (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <Avatar
                  src={selectedProductReview.customer.avatar || ""}
                  name={selectedProductReview.customer.name}
                  size="lg"
                />
                <div>
                  <p className="text-lg font-bold text-gray-900">
                    {selectedProductReview.customer.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedProductReview.customer.email}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedProductReview.customer.phone}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 sm:justify-end">
                  <RatingStars
                    rating={selectedProductReview.rating}
                    size="lg"
                  />
                  <span className="text-2xl font-bold text-gray-900">
                    {selectedProductReview.rating}.0
                  </span>
                </div>
                <p
                  className={`mt-0.5 text-sm font-medium ${getRatingLabel(selectedProductReview.rating).color}`}
                >
                  {getRatingLabel(selectedProductReview.rating).label}
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-gray-100 p-4">
              <p className="text-sm leading-relaxed text-gray-600">
                {selectedProductReview.comment || "No comment provided"}
              </p>
              <div className="mt-4 flex items-center gap-4 border-t border-gray-100 pt-3">
                <div className="flex items-center gap-1.5 text-sm text-gray-500">
                  <CalendarDaysIcon className="h-4 w-4" />
                  <span>{formatDate(selectedProductReview.createdAt)}</span>
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-100 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <ShoppingBagIcon className="h-4 w-4 text-gray-400" />
                  <h4 className="text-sm font-semibold text-gray-700">
                    Product
                  </h4>
                </div>
                <div className="flex items-center gap-3">
                  {selectedProductReview.product.image ? (
                    <Image
                      width={48}
                      height={48}
                      src={selectedProductReview.product.image}
                      alt={selectedProductReview.product.name}
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100">
                      <ShoppingBagIcon className="h-6 w-6 text-gray-400" />
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-gray-900">
                      {selectedProductReview.product.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {selectedProductReview.product.category} • GH₵
                      {selectedProductReview.product.price}/
                      {selectedProductReview.product.unit}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-100 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <ShoppingBagIcon className="h-4 w-4 text-gray-400" />
                  <h4 className="text-sm font-semibold text-gray-700">Order</h4>
                </div>
                <div className="space-y-1.5">
                  <p className="text-sm">
                    <span className="text-gray-500">Order: </span>
                    <span className="font-semibold text-primary-600">
                      {selectedProductReview.orderId}
                    </span>
                  </p>
                  <p className="text-sm text-gray-500">
                    Qty: {selectedProductReview.quantity}{" "}
                    {selectedProductReview.product.unit}
                    {selectedProductReview.quantity > 1 ? "s" : ""}
                  </p>
                  <p className="text-sm text-gray-500">
                    Price at purchase: GH₵
                    {selectedProductReview.priceAtPurchase.toFixed(2)}
                  </p>
                  <p className="text-sm text-gray-500">
                    Ordered: {formatDate(selectedProductReview.orderDate)}
                  </p>
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-100 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-gray-400" />
                  <h4 className="text-sm font-semibold text-gray-700">
                    Farmer
                  </h4>
                </div>
                <div className="flex items-center gap-3">
                  <Avatar
                    src={selectedProductReview.farmer.avatar || ""}
                    name={selectedProductReview.farmer.name}
                    size="md"
                  />
                  <div>
                    <p className="font-medium text-gray-900">
                      {selectedProductReview.farmer.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {selectedProductReview.farmer.farm}
                    </p>
                    <div className="mt-1 flex items-center gap-1">
                      <StarSolidIcon className="h-3.5 w-3.5 text-amber-400" />
                      <span className="text-xs font-medium text-gray-700">
                        {selectedProductReview.farmer.rating}
                      </span>
                      <span className="text-xs text-gray-400">
                        • {selectedProductReview.farmer.location}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-100 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-gray-400" />
                  <h4 className="text-sm font-semibold text-gray-700">
                    Customer
                  </h4>
                </div>
                <div className="flex items-center gap-3">
                  <Avatar
                    src={selectedProductReview.customer.avatar || ""}
                    name={selectedProductReview.customer.name}
                    size="md"
                  />
                  <div>
                    <p className="font-medium text-gray-900">
                      {selectedProductReview.customer.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {selectedProductReview.customer.phone}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                      <span>
                        {selectedProductReview.customer.totalOrders} orders
                      </span>
                      <span>•</span>
                      <span>
                        {selectedProductReview.customer.totalReviews} reviews
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-4">
              <Button
                variant="secondary"
                className="text-red-600 hover:bg-red-50"
                onClick={() => {
                  setShowViewModal(false);
                  handleDeleteProductClick(selectedProductReview);
                }}
                icon={<TrashIcon className="h-4 w-4" />}
              >
                Delete Permanently
              </Button>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        isOpen={showViewModal && !!selectedRiderReview}
        onClose={() => {
          setShowViewModal(false);
          setSelectedRiderReview(null);
        }}
        title="Rider Review Details"
        size="xl"
      >
        {selectedRiderReview && (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <Avatar
                  src={selectedRiderReview.reviewer.avatar || ""}
                  name={selectedRiderReview.reviewer.name}
                  size="lg"
                />
                <div>
                  <p className="text-lg font-bold text-gray-900">
                    {selectedRiderReview.reviewer.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedRiderReview.reviewer.email}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedRiderReview.reviewer.phone}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                    {selectedRiderReview.reviewerRole}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 sm:justify-end">
                  <RatingStars rating={selectedRiderReview.rating} size="lg" />
                  <span className="text-2xl font-bold text-gray-900">
                    {selectedRiderReview.rating}.0
                  </span>
                </div>
                <p
                  className={`mt-0.5 text-sm font-medium ${getRatingLabel(selectedRiderReview.rating).color}`}
                >
                  {getRatingLabel(selectedRiderReview.rating).label}
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-gray-100 p-4">
              <p className="text-sm leading-relaxed text-gray-600">
                {selectedRiderReview.comment || "No comment provided"}
              </p>
              <div className="mt-4 flex items-center gap-4 border-t border-gray-100 pt-3">
                <div className="flex items-center gap-1.5 text-sm text-gray-500">
                  <CalendarDaysIcon className="h-4 w-4" />
                  <span>{formatDate(selectedRiderReview.createdAt)}</span>
                </div>
                <span className="text-sm text-gray-400">
                  Order: {selectedRiderReview.orderId}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-gray-100 p-4">
              <div className="mb-3 flex items-center gap-2">
                <TruckIcon className="h-4 w-4 text-gray-400" />
                <h4 className="text-sm font-semibold text-gray-700">Rider</h4>
              </div>
              <div className="flex items-center gap-3">
                <Avatar
                  src={selectedRiderReview.rider.avatar || ""}
                  name={selectedRiderReview.rider.name}
                  size="md"
                />
                <div>
                  <p className="font-medium text-gray-900">
                    {selectedRiderReview.rider.name}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <StarSolidIcon className="h-3.5 w-3.5 text-amber-400" />
                      <span className="text-xs font-medium text-gray-700">
                        {selectedRiderReview.rider.rating}
                      </span>
                    </div>
                    <span className="text-xs text-gray-400">
                      • {selectedRiderReview.rider.totalDeliveries} deliveries
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-4">
              <Button
                variant="secondary"
                className="text-red-600 hover:bg-red-50"
                onClick={() => {
                  setShowViewModal(false);
                  handleDeleteRiderClick(selectedRiderReview);
                }}
                icon={<TrashIcon className="h-4 w-4" />}
              >
                Delete Permanently
              </Button>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Review Permanently"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
            <ExclamationTriangleIcon className="h-6 w-6 shrink-0 text-red-500" />
            <div>
              <p className="font-semibold text-red-800">
                Permanently delete this review?
              </p>
              <p className="mt-0.5 text-sm text-red-600">
                This action cannot be undone. The review will be permanently
                removed and product/rider ratings will be recalculated.
              </p>
            </div>
          </div>

          {selectedProductReview && (
            <div className="rounded-xl bg-gray-50 p-3">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-gray-900">
                  {selectedProductReview.customer.name}
                </p>
                <RatingStars rating={selectedProductReview.rating} />
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                {selectedProductReview.comment || "No comment"}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                Product: {selectedProductReview.product.name} •{" "}
                {selectedProductReview.farmer.name}
              </p>
            </div>
          )}

          {selectedRiderReview && (
            <div className="rounded-xl bg-gray-50 p-3">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-gray-900">
                  {selectedRiderReview.reviewer.name}
                </p>
                <RatingStars rating={selectedRiderReview.rating} />
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                {selectedRiderReview.comment || "No comment"}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                Rider: {selectedRiderReview.rider.name}
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowDeleteModal(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 bg-red-600 hover:bg-red-700"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete Permanently"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
