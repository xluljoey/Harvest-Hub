import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { jwtConfig } from "../config/jwt";

import { ApiResponse } from "../utils/api-response";
import { UserRole } from "@prisma/client";
import prisma from "../prisma";

export interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: UserRole;
    accountStatus: string;
  };
}

const SUSPENSION_WHITELISTED_ROUTES = [
  { method: "GET", path: "/api/buyers/profile" },
  { method: "GET", path: "/api/farmers/profile" },
  { method: "GET", path: "/api/riders/profile" },
  { method: "GET", path: "/api/riders/profile" },
  { method: "GET", path: "/api/auth/profile" },
  { method: "GET", path: "/api/auth/me" },
  { method: "GET", path: "/api/notifications" },

  { method: "POST", path: "/api/auth/logout" },
];

const isWhitelistedForSuspension = (method: string, path: string): boolean => {
  return SUSPENSION_WHITELISTED_ROUTES.some(
    (route) =>
      route.method === method.toUpperCase() &&
      (path === route.path || path.startsWith(route.path + "/")),
  );
};

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      ApiResponse.error(res, "Access token required", 401);
      return;
    }

    const token = header.split(" ")[1];

    const decoded = jwt.verify(token, jwtConfig.secret) as {
      id: string;
      username: string;
      role: UserRole;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        username: true,
        role: true,
        accountStatus: true,
      },
    });

    if (!user) {
      ApiResponse.error(res, "User no longer exists", 401);
      return;
    }

    if (user.accountStatus === "SUSPENDED") {
      if (!isWhitelistedForSuspension(req.method, req.originalUrl)) {
        ApiResponse.error(
          res,
          "Your account has been suspended. Contact support for assistance.",
          403,
          {
            accountStatus: "SUSPENDED",
          },
        );
        return;
      }
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      ApiResponse.error(res, "Token expired. Please login again.", 401);
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      ApiResponse.error(res, "Invalid token", 401);
      return;
    }
    ApiResponse.error(res, "Authentication failed", 401);
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      ApiResponse.error(res, "Authentication required", 401);
      return;
    }

    if (!roles.includes(req.user.role)) {
      ApiResponse.error(
        res,
        "You do not have permission to perform this action",
        403,
      );
      return;
    }

    next();
  };
};

export const requireVerified = (profileType: "farmer" | "rider") => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user!.id;

      if (profileType === "farmer") {
        const profile = await prisma.farmerProfile.findUnique({
          where: { userId },
          select: { verificationStatus: true },
        });

        if (!profile) {
          ApiResponse.error(res, "Farmer profile not found", 404);
          return;
        }

        if (profile.verificationStatus !== "VERIFIED") {
          ApiResponse.error(
            res,
            "Your account is not yet verified. Please wait for admin verification before accessing this feature.",
            403,
          );
          return;
        }
      }

      if (profileType === "rider") {
        const profile = await prisma.riderProfile.findUnique({
          where: { userId },
          select: { verificationStatus: true },
        });

        if (!profile) {
          ApiResponse.error(res, "Rider profile not found", 404);
          return;
        }

        if (profile.verificationStatus !== "VERIFIED") {
          ApiResponse.error(
            res,
            "Your account is not yet verified. Please wait for admin verification before accessing this feature.",
            403,
          );
          return;
        }
      }

      next();
    } catch (error) {
      ApiResponse.error(res, "Verification check failed", 500);
    }
  };
};
