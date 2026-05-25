import apiClient from "./clients";

export interface CartItemResponse {
  id: string;
  productId: string;
  quantity: number;
  adjusted: boolean;
  product: {
    id: string;
    name: string;
    description: string;
    price: number;
    unit: string;
    quantity: number;
    images: string[];
    category: string | null;
    subCategory: string | null;
    isAvailable: boolean;
    farmerProfile: {
      id: string;
      farmName: string;
      location: string;
      region: string;
      rating: number;
      totalSales: number;
      verificationStatus: string;
      user: {
        id: string;
        fullName: string;
        avatar: string | null;
      };
    };
  };
}

export interface CartResponse {
  items: CartItemResponse[];
  totalItems: number;
  totalPrice: number;
  removedItems?: {
    productId: string;
    productName: string;
    reason: string;
  }[];
}

export const getCart = async () => {
  const response = await apiClient.get<{
    success: boolean;
    data: CartResponse;
  }>("/cart");
  return response.data;
};

export const getCartCount = async () => {
  const response = await apiClient.get<{
    success: boolean;
    data: { count: number };
  }>("/cart/count");
  return response.data;
};

export const addToCart = async (productId: string, quantity: number = 1) => {
  const response = await apiClient.post<{
    success: boolean;
    message: string;
    data: any;
  }>("/cart/items", { productId, quantity });
  return response.data;
};

export const updateCartItemQuantity = async (
  productId: string,
  quantity: number,
) => {
  const response = await apiClient.patch<{
    success: boolean;
    message: string;
    data: any;
  }>(`/cart/items/${productId}`, { quantity });
  return response.data;
};

export const removeFromCart = async (productId: string) => {
  const response = await apiClient.delete<{
    success: boolean;
    message: string;
  }>(`/cart/items/${productId}`);
  return response.data;
};

export const clearCartApi = async () => {
  const response = await apiClient.delete<{
    success: boolean;
    message: string;
  }>("/cart");
  return response.data;
};
