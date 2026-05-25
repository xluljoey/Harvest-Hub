import apiClient from "./client";

export interface AdminProductReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  orderId: string;
  orderDate: string;
  quantity: number;
  priceAtPurchase: number;
  customer: {
    name: string;
    avatar: string | null;
    email: string | null;
    phone: string;
    totalOrders: number;
    totalReviews: number;
  };
  product: {
    id: string;
    name: string;
    image: string | null;
    category: string | null;
    price: number;
    unit: string;
  };
  farmer: {
    name: string;
    avatar: string | null;
    farm: string;
    location: string;
    rating: number;
  };
}

export interface AdminRiderReview {
  id: string;
  rating: number;
  comment: string | null;
  reviewerRole: string;
  createdAt: string;
  orderId: string;
  orderDate: string;
  reviewer: {
    name: string;
    avatar: string | null;
    email: string | null;
    phone: string;
  };
  rider: {
    id: string;
    name: string;
    avatar: string | null;
    rating: number;
    totalDeliveries: number;
  };
}

export interface RatingDistribution {
  stars: number;
  count: number;
  percentage: number;
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  distribution: RatingDistribution[];
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminProductReviewsResponse {
  reviews: AdminProductReview[];
  stats: ReviewStats;
  pagination: PaginationInfo;
}

export interface AdminRiderReviewsResponse {
  reviews: AdminRiderReview[];
  stats: ReviewStats;
  pagination: PaginationInfo;
}

export interface ReviewQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  rating?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export async function getAdminProductReviews(
  params: ReviewQueryParams = {},
): Promise<AdminProductReviewsResponse> {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.rating) searchParams.set("rating", String(params.rating));
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const query = searchParams.toString();
  const res = await apiClient.get<{
    success: boolean;
    data: AdminProductReviewsResponse;
  }>(`/api/adminR/reviews/products${query ? `?${query}` : ""}`);

  return res.data.data;
}

export async function getAdminRiderReviews(
  params: ReviewQueryParams = {},
): Promise<AdminRiderReviewsResponse> {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.rating) searchParams.set("rating", String(params.rating));
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const query = searchParams.toString();
  const res = await apiClient.get<{
    success: boolean;
    data: AdminRiderReviewsResponse;
  }>(`/api/adminR/reviews/riders${query ? `?${query}` : ""}`);

  return res.data.data;
}

export async function deleteProductReview(reviewId: string): Promise<void> {
  await apiClient.delete(`/api/adminR/reviews/products/${reviewId}`);
}

export async function deleteRiderReview(reviewId: string): Promise<void> {
  await apiClient.delete(`/api/adminR/reviews/riders/${reviewId}`);
}
