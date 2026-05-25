import apiClient from "./clients";

export const getReviewableItems = async (orderId: string) => {
  const response = await apiClient.get(`/review/orders/${orderId}/reviewable`);
  return response.data;
};

export const submitProductReview = async (
  orderId: string,
  orderItemId: string,
  data: { rating: number; comment?: string }
) => {
  const response = await apiClient.post(
    `/review/orders/${orderId}/items/${orderItemId}/review`,
    data
  );
  return response.data;
};

export const updateProductReview = async (
  reviewId: string,
  data: { rating: number; comment?: string }
) => {
  const response = await apiClient.put(
    `/review/reviews/product/${reviewId}`,
    data
  );
  return response.data;
};

export const deleteProductReview = async (reviewId: string) => {
  const response = await apiClient.delete(
    `/review/reviews/product/${reviewId}`
  );
  return response.data;
};

export const getProductReviews = async (
  productId: string,
  page: number = 1,
  limit: number = 10
) => {
  const response = await apiClient.get(
    `/review/products/${productId}/reviews?page=${page}&limit=${limit}`
  );
  return response.data;
};

export const submitRiderReview = async (
  orderId: string,
  data: { rating: number; comment?: string }
) => {
  const response = await apiClient.post(
    `/review/orders/${orderId}/rider-review`,
    data
  );
  return response.data;
};

export const updateRiderReview = async (
  reviewId: string,
  data: { rating: number; comment?: string }
) => {
  const response = await apiClient.put(
    `/review/reviews/rider/${reviewId}`,
    data
  );
  return response.data;
};

export const deleteRiderReview = async (reviewId: string) => {
  const response = await apiClient.delete(`/review/reviews/rider/${reviewId}`);
  return response.data;
};

export const getRiderReviews = async (
  riderId: string,
  page: number = 1,
  limit: number = 10
) => {
  const response = await apiClient.get(
    `/review/riders/${riderId}/reviews?page=${page}&limit=${limit}`
  );
  return response.data;
};

export const getMyRiderReviews = async (page = 1, limit = 10) => {
  const res = await apiClient.get(
    `/review/riders/me/reviews?page=${page}&limit=${limit}`
  );
  return res.data;
};

export const getMyFarmerReviews = async (page = 1, limit = 10) => {
  const res = await apiClient.get(
    `/review/farmers/me/reviews?page=${page}&limit=${limit}`
  );
  return res.data;
};
