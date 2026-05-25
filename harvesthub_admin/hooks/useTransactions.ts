"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import {
  fetchAdminTransactions,
  verifyAllPendingFarmerPayments,
  verifySingleFarmerPayment,
  TransactionsQueryParams,
  Transaction,
  FarmerPayment,
  VerificationResult,
  SinglePaymentVerificationResult,
} from "@/lib/api/transaction";
import { AxiosError } from "axios";

interface SummaryStat {
  value: number;
  change: string;
  trend: string;
}

interface Summary {
  totalRevenue: SummaryStat;
  successful: SummaryStat;
  failed: SummaryStat;
  totalFees: SummaryStat;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ApiErrorResponse {
  message?: string;
}

interface UseTransactionsReturn {
  transactions: Transaction[];
  pagination: Pagination;
  counts: Record<string, number>;
  summary: Summary | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  verifyAllPendingPayments: () => Promise<VerificationResult>;
  verifySinglePayment: (paymentId: string) => Promise<SinglePaymentVerificationResult>;
  verifyingAll: boolean;
  verifyingPaymentId: string | null;
}

export function useTransactions(
  params: TransactionsQueryParams
): UseTransactionsReturn {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [verifyingAll, setVerifyingAll] = useState(false);
  const [verifyingPaymentId, setVerifyingPaymentId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(params.search || "", 400);

  const paramsRef = useRef(params);
  paramsRef.current = params;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const currentParams = paramsRef.current;
      const response = await fetchAdminTransactions({
        page: currentParams.page,
        limit: currentParams.limit,
        status: currentParams.status,
        type: currentParams.type,
        search: debouncedSearch,
      });

      if (response.success) {
        setTransactions(response.data.transactions);
        setPagination(response.data.pagination);
        setCounts(response.data.counts);
        setSummary(response.data.summary);
      } else {
        setError("Failed to fetch transactions");
      }
    } catch (err: unknown) {
      console.error("Error fetching transactions:", err);

      if (err instanceof AxiosError) {
        const serverMessage = (err.response?.data as ApiErrorResponse)?.message;
        setError(
          serverMessage || err.message || "Failed to fetch transactions"
        );
      } else if (err instanceof Error) {
        setError(err.message || "Failed to fetch transactions");
      } else {
        setError("Failed to fetch transactions");
      }
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchData();
  }, [
    params.page,
    params.limit,
    params.status,
    params.type,
    debouncedSearch,
    fetchData,
  ]);

  const verifyAllPendingPayments = useCallback(async (): Promise<VerificationResult> => {
    setVerifyingAll(true);
    try {
      const response = await verifyAllPendingFarmerPayments();
      
      if (response.success) {
        await fetchData();
        return response.data;
      }
      
      throw new Error(response.message || "Verification failed");
    } catch (err: unknown) {
      if (err instanceof AxiosError) {
        const serverMessage = (err.response?.data as ApiErrorResponse)?.message;
        throw new Error(serverMessage || "Failed to verify payments");
      } else if (err instanceof Error) {
        throw err;
      }
      throw new Error("Failed to verify payments");
    } finally {
      setVerifyingAll(false);
    }
  }, [fetchData]);

  const verifySinglePayment = useCallback(async (
    paymentId: string
  ): Promise<SinglePaymentVerificationResult> => {
    setVerifyingPaymentId(paymentId);
    try {
      const response = await verifySingleFarmerPayment(paymentId);
      
      if (response.success) {
        setTransactions((prevTransactions) =>
          prevTransactions.map((txn) => ({
            ...txn,
            farmerPayments: txn.farmerPayments?.map((fp) =>
              fp.id === paymentId
                ? { ...fp, status: response.data.status, paidAt: response.data.paidAt }
                : fp
            ),
          }))
        );
        
        return response.data;
      }
      
      throw new Error(response.message || "Verification failed");
    } catch (err: unknown) {
      if (err instanceof AxiosError) {
        const serverMessage = (err.response?.data as ApiErrorResponse)?.message;
        throw new Error(serverMessage || "Failed to verify payment");
      } else if (err instanceof Error) {
        throw err;
      }
      throw new Error("Failed to verify payment");
    } finally {
      setVerifyingPaymentId(null);
    }
  }, []);

  return {
    transactions,
    pagination,
    counts,
    summary,
    loading,
    error,
    refetch: fetchData,
    verifyAllPendingPayments,
    verifySinglePayment,
    verifyingAll,
    verifyingPaymentId,
  };
}

export type { FarmerPayment, Transaction };