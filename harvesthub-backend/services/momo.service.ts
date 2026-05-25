import axios from "axios";
import { v4 as uuidv4 } from "uuid";

interface MomoConfig {
  environment: "sandbox" | "production";
  callbackHost: string;

  collectionSubscriptionKey: string;
  collectionUserId: string;
  collectionApiKey: string;

  disbursementSubscriptionKey: string;
  disbursementUserId: string;
  disbursementApiKey: string;
}

export class MoMoService {
  private config: MomoConfig;
  private baseUrl: string;

  constructor() {
    this.config = {
      environment:
        (process.env.MOMO_ENVIRONMENT as "sandbox" | "production") || "sandbox",
      callbackHost: process.env.MOMO_CALLBACK_HOST || "",

      collectionSubscriptionKey: process.env.MOMO_COLLECTION_SUBSCRIPTION_KEY!,
      collectionUserId: process.env.MOMO_COLLECTION_USER_ID!,
      collectionApiKey: process.env.MOMO_COLLECTION_API_KEY!,

      disbursementSubscriptionKey:
        process.env.MOMO_DISBURSEMENT_SUBSCRIPTION_KEY!,
      disbursementUserId: process.env.MOMO_DISBURSEMENT_USER_ID!,
      disbursementApiKey: process.env.MOMO_DISBURSEMENT_API_KEY!,
    };

    this.baseUrl =
      this.config.environment === "sandbox"
        ? "https://sandbox.momodeveloper.mtn.com"
        : "https://proxy.momoapi.mtn.com";

    if (
      !this.config.collectionSubscriptionKey ||
      !this.config.collectionUserId ||
      !this.config.collectionApiKey
    ) {
      throw new Error("Missing Collection API configuration");
    }

    if (
      !this.config.disbursementSubscriptionKey ||
      !this.config.disbursementUserId ||
      !this.config.disbursementApiKey
    ) {
      console.warn(
        "⚠️ Disbursement API not configured - farmer payments will fail",
      );
    }
  }

  private async getAccessToken(
    product: "collection" | "disbursement",
  ): Promise<string> {
    try {
      const isCollection = product === "collection";

      const userId = isCollection
        ? this.config.collectionUserId
        : this.config.disbursementUserId;
      const apiKey = isCollection
        ? this.config.collectionApiKey
        : this.config.disbursementApiKey;
      const subscriptionKey = isCollection
        ? this.config.collectionSubscriptionKey
        : this.config.disbursementSubscriptionKey;

      const auth = Buffer.from(`${userId}:${apiKey}`).toString("base64");

      const response = await axios.post(
        `${this.baseUrl}/${product}/token/`,
        {},
        {
          headers: {
            Authorization: `Basic ${auth}`,
            "Ocp-Apim-Subscription-Key": subscriptionKey,
          },
        },
      );

      return response.data.access_token;
    } catch (error: any) {
      console.error(`❌ MoMo ${product} token error:`, {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message,
      });
      throw new Error(`Failed to get MoMo ${product} access token`);
    }
  }

  private formatPhoneNumber(phoneNumber: string): string {
    let cleanPhone = phoneNumber.replace(/\D/g, "");

    if (this.config.environment === "sandbox") {
      return "256774290781";
    } else {
      cleanPhone = cleanPhone.replace(/^0/, "");
      if (!cleanPhone.startsWith("233")) {
        cleanPhone = "233" + cleanPhone;
      }
      return cleanPhone;
    }
  }

  async requestToPay(
    amount: number,
    phoneNumber: string,
    externalId: string,
    payerMessage: string,
    payeeNote: string,
  ): Promise<{ referenceId: string }> {
    try {
      const token = await this.getAccessToken("collection");
      const referenceId = uuidv4();

      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      const currency = this.config.environment === "sandbox" ? "EUR" : "GHS";

      const payload = {
        amount: amount.toFixed(2),
        currency,
        externalId,
        payer: {
          partyIdType: "MSISDN" as const,
          partyId: formattedPhone,
        },
        payerMessage,
        payeeNote,
      };

      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        "X-Reference-Id": referenceId,
        "X-Target-Environment": this.config.environment,
        "Ocp-Apim-Subscription-Key": this.config.collectionSubscriptionKey,
        "Content-Type": "application/json",
      };

      await axios.post(
        `${this.baseUrl}/collection/v1_0/requesttopay`,
        payload,
        { headers },
      );

      return { referenceId };
    } catch (error: any) {
      console.error("❌ MoMo requestToPay error:", {
        status: error.response?.status,
        data: error.response?.data,
      });
      throw new Error(this.getDetailedError(error));
    }
  }

  async getTransactionStatus(referenceId: string): Promise<{
    status: "PENDING" | "SUCCESSFUL" | "FAILED";
    amount?: string;
    currency?: string;
    financialTransactionId?: string;
    reason?: string;
  }> {
    try {
      const token = await this.getAccessToken("collection");

      const response = await axios.get(
        `${this.baseUrl}/collection/v1_0/requesttopay/${referenceId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "X-Target-Environment": this.config.environment,
            "Ocp-Apim-Subscription-Key": this.config.collectionSubscriptionKey,
          },
        },
      );

      return {
        status: response.data.status,
        amount: response.data.amount,
        currency: response.data.currency,
        financialTransactionId: response.data.financialTransactionId,
        reason: response.data.reason,
      };
    } catch (error: any) {
      if (error.response?.status === 404) {
        return { status: "PENDING" };
      }
      throw new Error("Failed to check payment status");
    }
  }

  async transferToFarmer(
    amount: number,
    phoneNumber: string,
    externalId: string,
    payerMessage: string,
    payeeNote: string,
  ): Promise<{ referenceId: string }> {
    try {
      const token = await this.getAccessToken("disbursement");
      const referenceId = uuidv4();

      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      const currency = this.config.environment === "sandbox" ? "EUR" : "GHS";

      const payload = {
        amount: amount.toFixed(2),
        currency,
        externalId,
        payee: {
          partyIdType: "MSISDN" as const,
          partyId: formattedPhone,
        },
        payerMessage,
        payeeNote,
      };

      await axios.post(`${this.baseUrl}/disbursement/v1_0/transfer`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Reference-Id": referenceId,
          "X-Target-Environment": this.config.environment,
          "Ocp-Apim-Subscription-Key": this.config.disbursementSubscriptionKey,
          "Content-Type": "application/json",
        },
      });

      return { referenceId };
    } catch (error: any) {
      console.error("❌ MoMo transfer error:", {
        status: error.response?.status,
        data: error.response?.data,
      });
      throw new Error(this.getDetailedError(error));
    }
  }

  async getDisbursementStatus(referenceId: string): Promise<{
    status: "PENDING" | "SUCCESSFUL" | "FAILED";
    amount?: string;
    currency?: string;
    financialTransactionId?: string;
    reason?: string;
  }> {
    try {
      const token = await this.getAccessToken("disbursement");

      const response = await axios.get(
        `${this.baseUrl}/disbursement/v1_0/transfer/${referenceId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "X-Target-Environment": this.config.environment,
            "Ocp-Apim-Subscription-Key":
              this.config.disbursementSubscriptionKey,
          },
        },
      );

      return {
        status: response.data.status,
        amount: response.data.amount,
        currency: response.data.currency,
        financialTransactionId: response.data.financialTransactionId,
        reason: response.data.reason,
      };
    } catch (error: any) {
      if (error.response?.status === 404) {
        return { status: "PENDING" };
      }
      throw new Error("Failed to check disbursement status");
    }
  }

  private getDetailedError(error: any): string {
    if (!error.response) {
      return error.message || "Network error";
    }

    const { status, data } = error.response;

    if (data?.message) return data.message;
    if (data?.error?.message) return data.error.message;

    switch (status) {
      case 400:
        return "Bad request - Check payload format";
      case 401:
        return "Unauthorized - Check subscription key and credentials";
      case 403:
        return "Forbidden - Check API user permissions";
      case 404:
        return "Not found - Check endpoint URL";
      case 409:
        return "Duplicate reference ID";
      case 500:
        return "MTN server error - Try again later";
      default:
        return `HTTP ${status}: ${JSON.stringify(data)}`;
    }
  }
}
