"use client";

import { useState, useCallback } from "react";
import {
  productApi,
  ApiProduct,
  PaginationData,
  ProductFilters,
} from "@/lib/api/products";
import { toast } from "react-hot-toast";
import axios from "axios";

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

const DEFAULT_PAGINATION: PaginationData = {
  currentPage: 1,
  totalPages: 1,
  totalCount: 0,
  limit: 10,
  hasNextPage: false,
  hasPrevPage: false,
};

export function useProducts() {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [pagination, setPagination] =
    useState<PaginationData>(DEFAULT_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async (filters: ProductFilters = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await productApi.getAll(filters);
      if (response.success) {
        const payload = response.data || response;
        const productsList =
          (payload as { products?: ApiProduct[] }).products || [];
        const paginationData =
          (payload as { pagination?: PaginationData }).pagination ||
          DEFAULT_PAGINATION;

        setProducts(productsList);
        setPagination(paginationData);
      }
    } catch (err: unknown) {
      const message = getErrorMessage(err, "Failed to fetch products");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const approveProduct = useCallback(
    async (productId: string): Promise<boolean> => {
      setActionLoading(productId);
      try {
        const response = await productApi.approve(productId);
        if (response.success) {
          setProducts((prev) =>
            prev.map((p) =>
              p.id === productId
                ? {
                    ...p,
                    approvalStatus: "APPROVED" as const,
                    isAvailable: true,
                    rejectionReason: null,
                    rejectedAt: null,
                    approvedAt: new Date().toISOString(),
                  }
                : p
            )
          );
          toast.success("Product approved successfully");
          return true;
        }
        return false;
      } catch (err: unknown) {
        const message = getErrorMessage(err, "Failed to approve product");
        toast.error(message);
        return false;
      } finally {
        setActionLoading(null);
      }
    },
    []
  );

  const rejectProduct = useCallback(
    async (productId: string, reason: string): Promise<boolean> => {
      setActionLoading(productId);
      try {
        const response = await productApi.reject(productId, reason);
        if (response.success) {
          setProducts((prev) =>
            prev.map((p) =>
              p.id === productId
                ? {
                    ...p,
                    approvalStatus: "REJECTED" as const,
                    isAvailable: false,
                    rejectionReason: reason,
                    rejectedAt: new Date().toISOString(),
                  }
                : p
            )
          );
          toast.success("Product rejected successfully");
          return true;
        }
        return false;
      } catch (err: unknown) {
        const message = getErrorMessage(err, "Failed to reject product");
        toast.error(message);
        return false;
      } finally {
        setActionLoading(null);
      }
    },
    []
  );

  const deleteProduct = useCallback(
    async (productId: string): Promise<boolean> => {
      setActionLoading(productId);
      try {
        const response = await productApi.delete(productId);
        if (response.success) {
          setProducts((prev) => prev.filter((p) => p.id !== productId));
          setPagination((prev) => ({
            ...prev,
            totalCount: prev.totalCount - 1,
          }));
          toast.success("Product deleted successfully");
          return true;
        }
        return false;
      } catch (err: unknown) {
        const message = getErrorMessage(err, "Failed to delete product");
        toast.error(message);
        return false;
      } finally {
        setActionLoading(null);
      }
    },
    []
  );

  return {
    products,
    pagination,
    loading,
    actionLoading,
    error,
    fetchProducts,
    approveProduct,
    rejectProduct,
    deleteProduct,
  };
}