import apiClient from "./clients";

export type MarketplaceProduct = {
  id: string;
  name: string;
  price: number;
  unit: string;
  category: string;
  subCategory?: string | null;
  description?: string;
  images: string[];
  quantity: number;
  isAvailable: boolean;
  farmerProfile: {
    id: string;
    farmName: string;
    location: string;
    region: string;
    rating: number;
    verificationStatus: "PENDING" | "VERIFIED" | "UNVERIFIED" | "REJECTED";

    user: {
      id: string;
      fullName: string;
      avatar: string | null;
    };
  };
};

export type MarketplaceProductsResponse = {
  success: boolean;
  data: MarketplaceProduct[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export type MarketplaceQuery = {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  subCategory?: string;
  unit?: string;
  minPrice?: number;
  maxPrice?: number;
  region?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

export async function getMarketplaceProducts(params: MarketplaceQuery = {}) {
  const res = await apiClient.get<MarketplaceProductsResponse>(
    "/products/marketplace",
    { params },
  );
  return res.data;
}

export async function getMarketplaceProductById(productId: string) {
  const res = await apiClient.get<MarketplaceProductDetailResponse>(
    `/products/marketplace/${productId}`,
  );
  return res.data;
}

export type ProductSpecification = {
  label: string;
  value: string;
};

export type RelatedProduct = {
  id: string;
  name: string;
  category: string | null;
  subCategory: string | null;
  price: number;
  unit: string;
  images: string[];
};

export type MarketplaceProductDetail = MarketplaceProduct & {
  subCategory?: string | null;
  approvalStatus: string;
  approvedAt?: string | null;
  isAvailable: boolean;
  averageRating: number;
  totalReviews: number;
  farmerProfile: MarketplaceProduct["farmerProfile"] & {
    totalSales: number;
    bio: string | null;
  };
  relatedProducts: RelatedProduct[];
};
export type MarketplaceProductDetailResponse = {
  success: boolean;
  data: MarketplaceProductDetail;
};
