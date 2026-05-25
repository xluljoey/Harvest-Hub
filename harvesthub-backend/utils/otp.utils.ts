
import crypto from "crypto";
import bcrypt from "bcryptjs";
import prisma from "../prisma";

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const OTP_COOLDOWN_SECONDS = 60;
const MAX_DAILY_OTP_REQUESTS = 10;


export function generateOtp(length: number = OTP_LENGTH): string {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  const randomNum = crypto.randomInt(min, max + 1);
  return randomNum.toString();
}


export async function hashOtp(otp: string): Promise<string> {
  return bcrypt.hash(otp, 8);
}


export async function verifyOtpHash(
  otp: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(otp, hash);
}

interface CreateOtpResult {
  success: boolean;
  otp?: string;
  error?: string;
  cooldownSeconds?: number;
}


export async function createOtp(
  userId: string,
  purpose: "PASSWORD_RESET" | "PHONE_VERIFICATION" = "PASSWORD_RESET"
): Promise<CreateOtpResult> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const dailyCount = await prisma.otpToken.count({
    where: {
      userId,
      purpose,
      createdAt: { gte: startOfDay },
    },
  });

  if (dailyCount >= MAX_DAILY_OTP_REQUESTS) {
    return {
      success: false,
      error: "Too many OTP requests today. Please try again tomorrow.",
    };
  }

  const recentOtp = await prisma.otpToken.findFirst({
    where: {
      userId,
      purpose,
      createdAt: {
        gte: new Date(Date.now() - OTP_COOLDOWN_SECONDS * 1000),
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (recentOtp) {
    const elapsed = Math.floor(
      (Date.now() - recentOtp.createdAt.getTime()) / 1000
    );
    const remaining = OTP_COOLDOWN_SECONDS - elapsed;

    return {
      success: false,
      error: `Please wait ${remaining} seconds before requesting a new code.`,
      cooldownSeconds: remaining,
    };
  }

  await prisma.otpToken.updateMany({
    where: {
      userId,
      purpose,
      used: false,
    },
    data: {
      used: true,
    },
  });

  const otp = generateOtp();
  const hashedOtp = await hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await prisma.otpToken.create({
    data: {
      userId,
      otpHash: hashedOtp,
      purpose,
      expiresAt,
      attempts: 0,
      used: false,
    },
  });

  return { success: true, otp };
}

interface VerifyOtpResult {
  success: boolean;
  error?: string;
  remainingAttempts?: number;
}

export async function verifyOtp(
  userId: string,
  otp: string,
  purpose: "PASSWORD_RESET" | "PHONE_VERIFICATION" = "PASSWORD_RESET"
): Promise<VerifyOtpResult> {
  const otpRecord = await prisma.otpToken.findFirst({
    where: {
      userId,
      purpose,
      used: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) {
    return {
      success: false,
      error: "No valid OTP found. Please request a new one.",
    };
  }

  if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
    await prisma.otpToken.update({
      where: { id: otpRecord.id },
      data: { used: true },
    });

    return {
      success: false,
      error:
        "Too many incorrect attempts. Please request a new code.",
      remainingAttempts: 0,
    };
  }

  const isValid = await verifyOtpHash(otp, otpRecord.otpHash);

  if (!isValid) {
    const updated = await prisma.otpToken.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });

    const remaining = MAX_OTP_ATTEMPTS - updated.attempts;

    return {
      success: false,
      error: `Incorrect code. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining.`,
      remainingAttempts: remaining,
    };
  }
  await prisma.otpToken.update({
    where: { id: otpRecord.id },
    data: { used: true, verifiedAt: new Date() },
  });

  return { success: true };
}

export async function hasRecentlyVerifiedOtp(
  userId: string,
  purpose: "PASSWORD_RESET" | "PHONE_VERIFICATION" = "PASSWORD_RESET",
  withinMinutes: number = 15
): Promise<boolean> {
  const cutoff = new Date(Date.now() - withinMinutes * 60 * 1000);

  const verified = await prisma.otpToken.findFirst({
    where: {
      userId,
      purpose,
      used: true,
      verifiedAt: { gte: cutoff },
    },
    orderBy: { verifiedAt: "desc" },
  });

  return !!verified;
}


export async function cleanupExpiredOtps(): Promise<number> {
  const result = await prisma.otpToken.deleteMany({
    where: {
      OR: [
        { expiresAt: { lt: new Date() } },
        {
          used: true,
          createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      ],
    },
  });

  return result.count;
}