
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../prisma";
import { ApiResponse } from "../utils/api-response";
import { createOtp, verifyOtp, hasRecentlyVerifiedOtp } from "../utils/otp.utils";
import { sendPasswordResetSms } from "../utils/sms.utils";

export class PasswordResetController {

  static async requestOtp(req: Request, res: Response): Promise<void> {
    try {
      const { method, username, phone } = req.body;

      if (!method || !["username", "phone"].includes(method)) {
        ApiResponse.error(
          res,
          "Please specify method as 'username' or 'phone'",
          400
        );
        return;
      }

      let user;

      if (method === "username") {
        if (!username || !username.trim()) {
          ApiResponse.error(res, "Username is required", 400);
          return;
        }

        user = await prisma.user.findUnique({
          where: { username: username.trim().toLowerCase() },
          select: {
            id: true,
            phone: true,
            fullName: true,
            accountStatus: true,
          },
        });
      } else {
        if (!phone || !phone.trim()) {
          ApiResponse.error(res, "Phone number is required", 400);
          return;
        }

        let normalizedPhone = phone.replace(/[\s\-()]/g, "");

        const phoneVariants = [normalizedPhone];

        if (normalizedPhone.startsWith("+233")) {
          phoneVariants.push("0" + normalizedPhone.substring(4));
          phoneVariants.push(normalizedPhone.substring(1));
        } else if (normalizedPhone.startsWith("233")) {
          phoneVariants.push("0" + normalizedPhone.substring(3));
          phoneVariants.push("+" + normalizedPhone);
        } else if (normalizedPhone.startsWith("0")) {
          phoneVariants.push("+233" + normalizedPhone.substring(1));
          phoneVariants.push("233" + normalizedPhone.substring(1));
        }

        user = await prisma.user.findFirst({
          where: {
            phone: { in: phoneVariants },
          },
          select: {
            id: true,
            phone: true,
            fullName: true,
            accountStatus: true,
          },
        });
      }

      if (!user) {
        ApiResponse.success(
          res,
          {
            phone: method === "phone" ? maskPhone(phone) : "***",
            cooldownSeconds: 60,
          },
          "If an account exists with these details, a verification code has been sent."
        );
        return;
      }

      if (user.accountStatus === "SUSPENDED") {
        ApiResponse.error(
          res,
          "This account has been suspended. Contact support for assistance.",
          403
        );
        return;
      }

      const otpResult = await createOtp(user.id, "PASSWORD_RESET");

      if (!otpResult.success) {
        if (otpResult.cooldownSeconds) {
          ApiResponse.error(res, otpResult.error!, 429, {
            cooldownSeconds: otpResult.cooldownSeconds,
          });
          return;
        }
        ApiResponse.error(res, otpResult.error!, 429);
        return;
      }

      const smsResult = await sendPasswordResetSms(user.phone, otpResult.otp!);

      if (!smsResult.success) {
        console.error(
          `Failed to send password reset SMS to ${user.phone}:`,
          smsResult.message
        );
      }

      ApiResponse.success(
        res,
        {
          phone: maskPhone(user.phone),
          cooldownSeconds: 60,
        },
        "If an account exists with these details, a verification code has been sent."
      );
    } catch (error) {
      console.error("Request OTP error:", error);
      ApiResponse.error(
        res,
        "Failed to process request. Please try again.",
        500
      );
    }
  }

  static async verifyOtpCode(req: Request, res: Response): Promise<void> {
    try {
      const { method, username, phone, otp } = req.body;

      if (!otp || otp.trim().length !== 6) {
        ApiResponse.error(res, "Please enter a valid 6-digit code", 400);
        return;
      }

      if (!method || !["username", "phone"].includes(method)) {
        ApiResponse.error(res, "Invalid request", 400);
        return;
      }

      let user;

      if (method === "username") {
        if (!username) {
          ApiResponse.error(res, "Username is required", 400);
          return;
        }

        user = await prisma.user.findUnique({
          where: { username: username.trim().toLowerCase() },
          select: { id: true },
        });
      } else {
        if (!phone) {
          ApiResponse.error(res, "Phone number is required", 400);
          return;
        }

        let normalizedPhone = phone.replace(/[\s\-()]/g, "");
        const phoneVariants = [normalizedPhone];

        if (normalizedPhone.startsWith("+233")) {
          phoneVariants.push("0" + normalizedPhone.substring(4));
          phoneVariants.push(normalizedPhone.substring(1));
        } else if (normalizedPhone.startsWith("233")) {
          phoneVariants.push("0" + normalizedPhone.substring(3));
          phoneVariants.push("+" + normalizedPhone);
        } else if (normalizedPhone.startsWith("0")) {
          phoneVariants.push("+233" + normalizedPhone.substring(1));
          phoneVariants.push("233" + normalizedPhone.substring(1));
        }

        user = await prisma.user.findFirst({
          where: { phone: { in: phoneVariants } },
          select: { id: true },
        });
      }

      if (!user) {
        ApiResponse.error(res, "Invalid code. Please try again.", 400);
        return;
      }

      const verifyResult = await verifyOtp(user.id, otp.trim(), "PASSWORD_RESET");

      if (!verifyResult.success) {
        ApiResponse.error(res, verifyResult.error!, 400, {
          remainingAttempts: verifyResult.remainingAttempts,
        });
        return;
      }

      const crypto = await import("crypto");
      const resetToken = crypto.randomBytes(32).toString("hex");
      const resetTokenHash = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

      await prisma.user.update({
        where: { id: user.id },
        data: {
        
        },
      });

      ApiResponse.success(
        res,
        {
          resetToken,
          expiresIn: 900, 
        },
        "Code verified successfully. You can now reset your password."
      );
    } catch (error) {
      console.error("Verify OTP error:", error);
      ApiResponse.error(
        res,
        "Failed to verify code. Please try again.",
        500
      );
    }
  }

 
  static async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { method, username, phone, newPassword, confirmPassword } = req.body;

      
      if (!newPassword || newPassword.length < 6) {
        ApiResponse.error(
          res,
          "Password must be at least 6 characters",
          400
        );
        return;
      }

      if (newPassword !== confirmPassword) {
        ApiResponse.error(res, "Passwords do not match", 400);
        return;
      }

      if (!method || !["username", "phone"].includes(method)) {
        ApiResponse.error(res, "Invalid request", 400);
        return;
      }

      let user;

      if (method === "username") {
        if (!username) {
          ApiResponse.error(res, "Username is required", 400);
          return;
        }

        user = await prisma.user.findUnique({
          where: { username: username.trim().toLowerCase() },
          select: { id: true, fullName: true },
        });
      } else {
        if (!phone) {
          ApiResponse.error(res, "Phone number is required", 400);
          return;
        }

        let normalizedPhone = phone.replace(/[\s\-()]/g, "");
        const phoneVariants = [normalizedPhone];

        if (normalizedPhone.startsWith("+233")) {
          phoneVariants.push("0" + normalizedPhone.substring(4));
          phoneVariants.push(normalizedPhone.substring(1));
        } else if (normalizedPhone.startsWith("233")) {
          phoneVariants.push("0" + normalizedPhone.substring(3));
          phoneVariants.push("+" + normalizedPhone);
        } else if (normalizedPhone.startsWith("0")) {
          phoneVariants.push("+233" + normalizedPhone.substring(1));
          phoneVariants.push("233" + normalizedPhone.substring(1));
        }

        user = await prisma.user.findFirst({
          where: { phone: { in: phoneVariants } },
          select: { id: true, fullName: true },
        });
      }

      if (!user) {
        ApiResponse.error(res, "Invalid request. Please start over.", 400);
        return;
      }
      const hasVerified = await hasRecentlyVerifiedOtp(
        user.id,
        "PASSWORD_RESET",
        15
      );

      if (!hasVerified) {
        ApiResponse.error(
          res,
          "Your verification has expired. Please request a new code.",
          403
        );
        return;
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);

      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      await prisma.otpToken.updateMany({
        where: {
          userId: user.id,
          purpose: "PASSWORD_RESET",
        },
        data: { used: true },
      });

      try {
        await prisma.notification.create({
          data: {
            userId: user.id,
            title: "Password Changed 🔒",
            body: "Your password has been successfully reset. If you didn't make this change, contact support immediately.",
            type: "SYSTEM",
          },
        });
      } catch (notifError) {
        console.error("Failed to create password reset notification:", notifError);
      }

      ApiResponse.success(
        res,
        null,
        "Password reset successfully. You can now log in with your new password."
      );
    } catch (error) {
      console.error("Reset password error:", error);
      ApiResponse.error(
        res,
        "Failed to reset password. Please try again.",
        500
      );
    }
  }
}


function maskPhone(phone: string): string {
  if (!phone) return "***";
  const cleaned = phone.replace(/\s/g, "");
  if (cleaned.length < 7) return "****";

  const prefix = cleaned.slice(0, 4);
  const suffix = cleaned.slice(-3);
  return `${prefix}****${suffix}`;
}