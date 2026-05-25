import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { jwtConfig } from "../config/jwt";
import { ApiResponse } from "../utils/api-response";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  uploadToCloudinary,
  uploadMultipleToCloudinary,
} from "../utils/cloudinary.utils";
import prisma from "../prisma";

const generateToken = (user: {
  id: string;
  username: string;
  role: string;
}): string => {
  if (!jwtConfig.secret) {
    throw new Error("JWT secret is not configured");
  }

  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    jwtConfig.secret as jwt.Secret,
    { expiresIn: jwtConfig.expiresIn } as jwt.SignOptions,
  );
};

const excludePassword = (user: any) => {
  const { password, ...rest } = user;
  return rest;
};

const checkDuplicateUser = async (
  username: string,
  phone: string,
  email?: string,
) => {
  const conditions: any[] = [{ username }, { phone }];
  if (email) conditions.push({ email });

  const existing = await prisma.user.findFirst({
    where: { OR: conditions },
  });

  if (!existing) return null;

  if (existing.username === username) return "Username is already taken";
  if (existing.phone === phone) return "Phone number is already registered";
  if (email && existing.email === email) return "Email is already registered";
  return "Account already exists";
};

export class AuthController {
  static async registerBuyer(req: Request, res: Response): Promise<void> {
    try {
      const { username, email, phone, fullName, password } = req.body;

      const duplicateMsg = await checkDuplicateUser(username, phone, email);
      if (duplicateMsg) {
        ApiResponse.error(res, duplicateMsg, 409);
        return;
      }

      const files = req.files as {
        [field: string]: Express.Multer.File[];
      };
      let avatarUrl: string | null = null;

      if (files?.avatar?.[0]) {
        const result = await uploadToCloudinary(
          files.avatar[0].buffer,
          "avatars/buyers",
        );
        avatarUrl = result.url;
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const user = await prisma.$transaction(async (tx) => {
        const newUser = await tx.user.create({
          data: {
            username,
            email: email || null,
            phone,
            fullName,
            password: hashedPassword,
            avatar: avatarUrl,
            role: "BUYER",
            accountStatus: "ACTIVE",
          },
        });

        await tx.buyerProfile.create({
          data: { userId: newUser.id },
        });

        return tx.user.findUnique({
          where: { id: newUser.id },
          include: { buyerProfile: true },
        });
      });

      const token = generateToken({
        id: user!.id,
        username: user!.username,
        role: user!.role,
      });

      ApiResponse.success(
        res,
        { user: excludePassword(user), token },
        "Account created successfully. You can start using the app!",
        201,
      );
    } catch (error: any) {
      console.error("Buyer registration error:", error);
      if (error.code === "P2002") {
        ApiResponse.error(
          res,
          "Account with these details already exists",
          409,
        );
        return;
      }
      ApiResponse.error(res, "Registration failed. Please try again.", 500);
    }
  }

  static async registerFarmer(req: Request, res: Response): Promise<void> {
    try {
      const {
        username,
        email,
        phone,
        fullName,
        password,
        farmName,
        location,
        region,
        bio,
        momoProvider,
        momoName,
        momoNumber,
      } = req.body;

      const duplicateMsg = await checkDuplicateUser(username, phone, email);
      if (duplicateMsg) {
        ApiResponse.error(res, duplicateMsg, 409);
        return;
      }

      const files = req.files as {
        [field: string]: Express.Multer.File[];
      };

      if (!files?.idDocument?.[0]) {
        ApiResponse.error(
          res,
          "ID document is required for farmer registration",
          400,
        );
        return;
      }

      let avatarUrl: string | null = null;
      let idDocumentUrl: string | null = null;
      let farmImageUrls: string[] = [];

      if (files?.avatar?.[0]) {
        const result = await uploadToCloudinary(
          files.avatar[0].buffer,
          "avatars/farmers",
        );
        avatarUrl = result.url;
      }

      const idResult = await uploadToCloudinary(
        files.idDocument[0].buffer,
        "documents/farmer-ids",
      );
      idDocumentUrl = idResult.url;

      if (files?.farmImages?.length) {
        if (files.farmImages.length > 4) {
          ApiResponse.error(res, "Maximum 4 farm images allowed", 400);
          return;
        }
        const results = await uploadMultipleToCloudinary(
          files.farmImages,
          "farms/images",
        );
        farmImageUrls = results.map((r) => r.url);
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const user = await prisma.$transaction(async (tx) => {
        const newUser = await tx.user.create({
          data: {
            username,
            email: email || null,
            phone,
            fullName,
            password: hashedPassword,
            avatar: avatarUrl,
            role: "FARMER",
            accountStatus: "ACTIVE",
          },
        });

        await tx.farmerProfile.create({
          data: {
            userId: newUser.id,
            farmName,
            location,
            region,
            bio: bio || null,
            idDocument: idDocumentUrl,
            farmImages: farmImageUrls,
            verificationStatus: "PENDING",
            momoName: momoName || null,
            momoNumber: momoNumber || null,
            momoProvider: momoProvider || null,
          },
        });

        return tx.user.findUnique({
          where: { id: newUser.id },
          include: { farmerProfile: true },
        });
      });

      const token = generateToken({
        id: user!.id,
        username: user!.username,
        role: user!.role,
      });

      ApiResponse.success(
        res,
        { user: excludePassword(user), token },
        "Farmer account created successfully. Your account is pending verification.",
        201,
      );
    } catch (error: any) {
      console.error("Farmer registration error:", error);
      if (error.code === "P2002") {
        ApiResponse.error(
          res,
          "Account with these details already exists",
          409,
        );
        return;
      }
      ApiResponse.error(res, "Registration failed. Please try again.", 500);
    }
  }

  static async registerRider(req: Request, res: Response): Promise<void> {
    try {
      const {
        username,
        email,
        phone,
        fullName,
        password,
        region,
        city,
        location,
        vehicleType,
        vehiclePlateNumber,
        idNumber,
        driversLicenseNo,
      } = req.body;

      const duplicateMsg = await checkDuplicateUser(username, phone, email);
      if (duplicateMsg) {
        ApiResponse.error(res, duplicateMsg, 409);
        return;
      }

      const files = req.files as {
        [field: string]: Express.Multer.File[];
      };

      if (!files?.idDocument?.[0]) {
        ApiResponse.error(
          res,
          "ID document is required for rider registration",
          400,
        );
        return;
      }

      
      const isBicycle = vehicleType === "BICYCLE";

      if (!isBicycle && !files?.driversLicense?.[0]) {
        ApiResponse.error(
          res,
          "Drivers license image is required for motorized vehicles",
          400,
        );
        return;
      }

      let avatarUrl: string | null = null;
      let idDocumentUrl: string | null = null;
      let driversLicenseUrl: string | null = null;
      let vehicleImageUrl: string | null = null;

      if (files?.avatar?.[0]) {
        const result = await uploadToCloudinary(
          files.avatar[0].buffer,
          "avatars/riders",
        );
        avatarUrl = result.url;
      }

      const idResult = await uploadToCloudinary(
        files.idDocument[0].buffer,
        "documents/rider-ids",
      );
      idDocumentUrl = idResult.url;

      if (files?.driversLicense?.[0]) {
        const licenseResult = await uploadToCloudinary(
          files.driversLicense[0].buffer,
          "documents/drivers-licenses",
        );
        driversLicenseUrl = licenseResult.url;
      }

      if (files?.vehicleImage?.[0]) {
        const result = await uploadToCloudinary(
          files.vehicleImage[0].buffer,
          "vehicles",
        );
        vehicleImageUrl = result.url;
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const user = await prisma.$transaction(async (tx) => {
        const newUser = await tx.user.create({
          data: {
            username,
            email: email || null,
            phone,
            fullName,
            password: hashedPassword,
            avatar: avatarUrl,
            role: "RIDER",
            accountStatus: "ACTIVE",
          },
        });

        await tx.riderProfile.create({
          data: {
            userId: newUser.id,
            region,
            city,
            location,
            vehicleType,
            vehiclePlateNumber: vehiclePlateNumber || null,
            vehicleImage: vehicleImageUrl,
            idNumber,
            idDocument: idDocumentUrl,
            driversLicenseNo: driversLicenseNo || null,
            driversLicense: driversLicenseUrl,
            verificationStatus: "PENDING",
            availability: "OFFLINE",
            isAvailable: false,
            reviewCount: 0,
          },
        });

        return tx.user.findUnique({
          where: { id: newUser.id },
          include: { riderProfile: true },
        });
      });

      const token = generateToken({
        id: user!.id,
        username: user!.username,
        role: user!.role,
      });

      ApiResponse.success(
        res,
        { user: excludePassword(user), token },
        "Rider account created successfully. Your account is pending verification.",
        201,
      );
    } catch (error: any) {
      console.error("Rider registration error:", error);
      if (error.code === "P2002") {
        ApiResponse.error(
          res,
          "Account with these details already exists",
          409,
        );
        return;
      }
      ApiResponse.error(res, "Registration failed. Please try again.", 500);
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { username, password } = req.body;

      const user = await prisma.user.findUnique({
        where: { username },
        include: {
          farmerProfile: true,
          riderProfile: true,
          buyerProfile: {
            include: {
              orders: true,
              addresses: true,
            },
          },
        },
      });

      if (!user) {
        ApiResponse.error(res, "Invalid username or password", 401);
        return;
      }

      if (user.accountStatus === "SUSPENDED") {
        ApiResponse.error(
          res,
          "Your account has been suspended for violating app rules. Contact support for assistance.",
          403,
        );
        return;
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        ApiResponse.error(res, "Invalid username or password", 401);
        return;
      }

      let verificationMessage: string | null = null;

      if (user.role === "FARMER" && user.farmerProfile) {
        const status = user.farmerProfile.verificationStatus;
        if (status === "PENDING") {
          verificationMessage =
            "Your farmer account is pending verification. You cannot list products yet.";
        } else if (status === "REJECTED") {
          verificationMessage =
            "Your farmer verification was rejected. Please update your documents and try again.";
        }
      }

      if (user.role === "RIDER" && user.riderProfile) {
        const status = user.riderProfile.verificationStatus;
        if (status === "PENDING") {
          verificationMessage =
            "Your rider account is pending verification. You cannot accept deliveries yet.";
        } else if (status === "REJECTED") {
          verificationMessage =
            "Your rider verification was rejected. Please update your documents and try again.";
        }
      }

      const token = generateToken({
        id: user.id,
        username: user.username,
        role: user.role,
      });

      ApiResponse.success(
        res,
        {
          user: excludePassword(user),
          token,
          verificationMessage,
        },
        "Login successful",
      );
    } catch (error) {
      console.error("Login error:", error);
      ApiResponse.error(res, "Login failed. Please try again.", 500);
    }
  }

  static async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          farmerProfile: {
            include: {
              products: true,
            },
          },
          riderProfile: {
            include: {
              deliveries: true,
            },
          },
          buyerProfile: {
            include: {
              orders: true,
              addresses: true,
            },
          },
        },
      });

      if (!user) {
        ApiResponse.error(res, "User not found", 404);
        return;
      }

      ApiResponse.success(res, excludePassword(user), "Profile retrieved");
    } catch (error) {
      console.error("Get profile error:", error);
      ApiResponse.error(res, "Failed to retrieve profile", 500);
    }
  }

  static async changePassword(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        ApiResponse.error(
          res,
          "Current password and new password are required",
          400,
        );
        return;
      }

      if (newPassword.length < 8) {
        ApiResponse.error(
          res,
          "New password must be at least 8 characters",
          400,
        );
        return;
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        ApiResponse.error(res, "User not found", 404);
        return;
      }

      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        ApiResponse.error(res, "Current password is incorrect", 400);
        return;
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);

      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });

      ApiResponse.success(res, null, "Password changed successfully");
    } catch (error) {
      console.error("Change password error:", error);
      ApiResponse.error(res, "Failed to change password", 500);
    }
  }

  static async checkUsername(req: Request, res: Response): Promise<void> {
    try {
      const username = req.params.username as string;

      if (!username || username.length < 3) {
        ApiResponse.error(res, "Username must be at least 3 characters", 400);
        return;
      }

      if (username.length > 30) {
        ApiResponse.error(res, "Username must be less than 30 characters", 400);
        return;
      }

      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        ApiResponse.error(
          res,
          "Username can only contain letters, numbers, and underscores",
          400,
        );
        return;
      }

      const existingUser = await prisma.user.findUnique({
        where: { username: username.toLowerCase() },
        select: { id: true },
      });

      ApiResponse.success(
        res,
        {
          username: username.toLowerCase(),
          available: !existingUser,
        },
        existingUser ? "Username is already taken" : "Username is available",
      );
    } catch (error) {
      console.error("Check username error:", error);
      ApiResponse.error(res, "Failed to check username", 500);
    }
  }
}
