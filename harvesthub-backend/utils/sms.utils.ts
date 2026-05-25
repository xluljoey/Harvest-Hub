
import axios from "axios";

const MNOTIFY_API_KEY = process.env.MNOTIFY_API_KEY;
const MNOTIFY_SENDER_ID = process.env.MNOTIFY_SENDER_ID || "HarvestHub";

const MNOTIFY_BASE_URL = "https://api.mnotify.com/api/sms/quick";

interface SendSmsResult {
  success: boolean;
  message: string;
}

function formatPhoneForMnotify(phone: string): string {
  let cleaned = phone.replace(/[\s\-()]/g, "");

  if (cleaned.startsWith("+")) {
    cleaned = cleaned.substring(1);
  }

  if (cleaned.startsWith("0") && cleaned.length === 10) {
    cleaned = "233" + cleaned.substring(1);
  }

  if (!cleaned.startsWith("233") && cleaned.length === 9) {
    cleaned = "233" + cleaned;
  }

  return cleaned;
}

export async function sendSms(
  phone: string,
  message: string
): Promise<SendSmsResult> {
  if (!MNOTIFY_API_KEY) {
    console.error("MNOTIFY_API_KEY is not configured");

    return { success: false, message: "SMS service not configured" };
  }

  try {
    const formattedPhone = formatPhoneForMnotify(phone);


    const response = await axios.post(
      `${MNOTIFY_BASE_URL}?key=${MNOTIFY_API_KEY}`,
      {
        recipient: [formattedPhone],
        sender: MNOTIFY_SENDER_ID,
        message: message,
        is_schedule: false,
        schedule_date: "",
      },
      {
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    const { status, code } = response.data;

    if (
      status === "success" ||
      code === "2000" ||
      code === 2000
    ) {
      return { success: true, message: "SMS sent successfully" };
    }

    console.error("mNotify v2 failed:", response.data);
    return {
      success: false,
      message: `SMS delivery failed: ${JSON.stringify(response.data)}`,
    };
  } catch (error: any) {
    console.error("mNotify v2 error:", error.message);

    if (error.response) {
      console.error("Response status:", error.response.status);
      console.error("Response data:", JSON.stringify(error.response.data, null, 2));

      const errCode = error.response.data?.code;
      const errMessage = error.response.data?.message;

      if (errCode === "1004" || errCode === 1004) {
        return {
          success: false,
          message: "Invalid API key. Check your MNOTIFY_API_KEY in .env",
        };
      }

      if (errCode === "1003" || errCode === 1003) {
        return {
          success: false,
          message: "Insufficient SMS credits on mNotify account",
        };
      }

      if (errCode === "1005" || errCode === 1005) {
        return {
          success: false,
          message: "Invalid phone number format",
        };
      }

      if (errCode === "1006" || errCode === 1006) {
        return {
          success: false,
          message: "Invalid Sender ID. Register it on mNotify dashboard first.",
        };
      }

      return {
        success: false,
        message: errMessage || `mNotify error: ${errCode}`,
      };
    }

    return {
      success: false,
      message: error.message || "Failed to send SMS",
    };
  }
}

export async function sendOtpSms(
  phone: string,
  otp: string
): Promise<SendSmsResult> {
  const message = `Your Harvest Hub verification code is: ${otp}. This code expires in 10 minutes. Do not share this code with anyone.`;
  return sendSms(phone, message);
}

export async function sendPasswordResetSms(
  phone: string,
  otp: string
): Promise<SendSmsResult> {
  const message = `Your Harvest Hub password reset code is: ${otp}. This code expires in 10 minutes. If you didn't request this, ignore this message.`;
  return sendSms(phone, message);
}