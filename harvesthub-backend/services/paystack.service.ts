import axios, { AxiosError } from "axios";

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE_URL = "https://api.paystack.co";

if (!PAYSTACK_SECRET_KEY) {
  console.error(
    "WARNING: PAYSTACK_SECRET_KEY is not set in environment variables!",
  );
}

const paystackClient = axios.create({
  baseURL: PAYSTACK_BASE_URL,
  headers: {
    Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

export interface PaystackInitResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    id: number;
    status: string;
    reference: string;
    amount: number;
    currency: string;
    channel: string;
    paid_at: string | null;
    customer: {
      email: string;
    };
    metadata: Record<string, any>;
  };
}

export class PaystackService {
  static async initializeTransaction(params: {
    email: string;
    amount: number;
    reference: string;
    metadata?: Record<string, any>;
    callbackUrl?: string;
  }): Promise<PaystackInitResponse> {
    if (!PAYSTACK_SECRET_KEY) {
      throw new Error(
        "Paystack secret key is not configured. Set PAYSTACK_SECRET_KEY in your environment.",
      );
    }

    const amountInPesewas = Math.round(params.amount * 100);

    if (amountInPesewas <= 0) {
      throw new Error(
        `Invalid payment amount: ${params.amount} GHS (${amountInPesewas} pesewas)`,
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(params.email)) {
      throw new Error(`Invalid email format for payment: ${params.email}`);
    }

    try {
      const response = await paystackClient.post<PaystackInitResponse>(
        "/transaction/initialize",
        {
          email: params.email,
          amount: amountInPesewas,
          reference: params.reference,
          currency: "GHS",
          metadata: params.metadata,
          callback_url: params.callbackUrl,
          channels: ["mobile_money", "card"],
        },
      );

      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        console.error("Paystack API error:", {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          message: error.message,
        });

        const paystackMessage = error.response?.data?.message || error.message;

        throw new Error(`Paystack error: ${paystackMessage}`);
      }

      throw error;
    }
  }

  static async verifyTransaction(
    reference: string,
  ): Promise<PaystackVerifyResponse> {
    if (!PAYSTACK_SECRET_KEY) {
      throw new Error("Paystack secret key is not configured");
    }

    try {
      const response = await paystackClient.get<PaystackVerifyResponse>(
        `/transaction/verify/${encodeURIComponent(reference)}`,
      );

      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        console.error("Paystack verify error:", {
          status: error.response?.status,
          data: error.response?.data,
        });

        throw new Error(
          `Payment verification failed: ${
            error.response?.data?.message || error.message
          }`,
        );
      }

      throw error;
    }
  }
}
