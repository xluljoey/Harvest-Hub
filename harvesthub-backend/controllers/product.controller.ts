
import { Response, NextFunction, Request } from "express";
import { ApiResponse } from "../utils/api-response";
import prisma from "../prisma";
import {
  CreateProductInput,
  UpdateProductInput,
  ResubmitProductInput,
  AdminRejectProductInput,
  GetProductsQuery,
} from "../validators/product.validator";
import { AuthRequest } from "../middleware/auth.middleware";
import { uploadToCloudinary } from "../utils/cloudinary.utils";

export const uploadProductImages = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;

    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
    });

    if (!farmerProfile) {
      ApiResponse.error(res, "Farmer profile not found", 404);
      return;
    }

    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      ApiResponse.error(res, "No images provided", 400);
      return;
    }

    if (req.files.length > 6) {
      ApiResponse.error(res, "Maximum 6 images allowed", 400);
      return;
    }

    const uploadPromises = (req.files as Express.Multer.File[]).map((file) =>
      uploadToCloudinary(file.buffer, `products/${farmerProfile.id}`)
    );

    const results = await Promise.all(uploadPromises);
    const urls = results.map((r) => r.url);

    ApiResponse.success(res, { urls }, "Images uploaded successfully");
  } catch (error) {
    next(error);
  }
};

const parseProductQuery = (query: any): GetProductsQuery => {
  return {
    page: parseInt(query.page) || 1,
    limit: Math.min(parseInt(query.limit) || 10, 50),
    search: query.search?.trim() || undefined,
    category: query.category?.trim() || undefined,
    unit: query.unit || undefined,
    minPrice: query.minPrice ? parseFloat(query.minPrice) : undefined,
    maxPrice: query.maxPrice ? parseFloat(query.maxPrice) : undefined,
    region: query.region || undefined,
    sortBy: query.sortBy || "createdAt",
    sortOrder: query.sortOrder || "desc",
    approvalStatus: query.approvalStatus || undefined,
  };
};

export const createProduct = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const input: CreateProductInput = req.body;

    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
    });

    if (!farmerProfile) {
      ApiResponse.error(res, "Farmer profile not found", 404);
      return;
    }

    if (farmerProfile.verificationStatus === "REJECTED") {
      ApiResponse.error(
        res,
        "Your farmer profile has been rejected. Please resolve your profile issues before adding products.",
        403
      );
      return;
    }

    if (farmerProfile.verificationStatus !== "VERIFIED") {
      ApiResponse.error(
        res,
        "Your farmer profile must be verified before you can add products.",
        403
      );
      return;
    }

    const product = await prisma.product.create({
      data: {
        farmerProfileId: farmerProfile.id,
        name: input.name,
        category: input.category,
        subCategory: input.subCategory,
        description: input.description,
        price: input.price,
        unit: input.unit,
        quantity: input.quantity,
        images: input.images,
        approvalStatus: "PENDING",
      },
      include: {
        farmerProfile: {
          select: {
            farmName: true,
            location: true,
            region: true,
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    ApiResponse.success(
      res,
      product,
      "Product created successfully. It will be visible to buyers after admin approval.",
      201
    );
  } catch (error) {
    next(error);
  }
};


export const updateProduct = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId as string;
    const input: UpdateProductInput = req.body;

    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
    });

    if (!farmerProfile) {
      ApiResponse.error(res, "Farmer profile not found", 404);
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    if (product.farmerProfileId !== farmerProfile.id) {
      ApiResponse.error(
        res,
        "You are not authorized to update this product",
        403
      );
      return;
    }

    if (product.approvalStatus === "REJECTED") {
      ApiResponse.error(
        res,
        "This product has been rejected. Use the resubmit endpoint to make changes and request re-review.",
        400
      );
      return;
    }

    const significantChange =
      product.approvalStatus === "APPROVED" &&
      (input.name !== undefined ||
        input.description !== undefined ||
        input.category !== undefined ||
        input.subCategory !== undefined ||
        input.images !== undefined);

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: {
        ...input,
        ...(significantChange && {
          approvalStatus: "PENDING" as const,
          approvedAt: null,
        }),
      },
      include: {
        farmerProfile: {
          select: {
            farmName: true,
            location: true,
            region: true,
          },
        },
      },
    });

    const message = significantChange
      ? "Product updated successfully. Since key details were changed, it has been sent for re-review."
      : "Product updated successfully.";

    ApiResponse.success(res, updatedProduct, message);
  } catch (error) {
    next(error);
  }
};

export const resubmitProduct = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId as string;
    const input: ResubmitProductInput = req.body;

    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
    });

    if (!farmerProfile) {
      ApiResponse.error(res, "Farmer profile not found", 404);
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    if (product.farmerProfileId !== farmerProfile.id) {
      ApiResponse.error(
        res,
        "You are not authorized to resubmit this product",
        403
      );
      return;
    }

    if (product.approvalStatus !== "REJECTED") {
      ApiResponse.error(
        res,
        `Only rejected products can be resubmitted. Current status: ${product.approvalStatus}`,
        400
      );
      return;
    }

    const hasUpdates = Object.keys(input).length > 0;
    if (!hasUpdates) {
      ApiResponse.error(
        res,
        "You must provide updated details when resubmitting a rejected product",
        400
      );
      return;
    }

    const resubmittedProduct = await prisma.product.update({
      where: { id: productId },
      data: {
        ...input,
        approvalStatus: "PENDING",
        rejectionReason: null,
        rejectedAt: null,
        resubmittedAt: new Date(),
        reviewCount: { increment: 1 },
      },
      include: {
        farmerProfile: {
          select: {
            farmName: true,
            location: true,
            region: true,
            user: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
      },
    });

    ApiResponse.success(
      res,
      resubmittedProduct,
      "Product resubmitted successfully. It will be reviewed by an admin shortly."
    );
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId as string;

    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
    });

    if (!farmerProfile) {
      ApiResponse.error(res, "Farmer profile not found", 404);
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    if (product.farmerProfileId !== farmerProfile.id) {
      ApiResponse.error(
        res,
        "You are not authorized to delete this product",
        403
      );
      return;
    }

    const activeOrderItems = await prisma.orderItem.findMany({
      where: {
        productId,
        order: {
          overallStatus: { in: ["PENDING", "CONFIRMED", "SHIPPED"] },
        },
      },
    });

    if (activeOrderItems.length > 0) {
      ApiResponse.error(
        res,
        "Cannot delete this product. It has active orders. You can mark it as unavailable instead.",
        400
      );
      return;
    }

    await prisma.product.delete({ where: { id: productId } });

    ApiResponse.success(res, null, "Product deleted successfully");
  } catch (error) {
    next(error);
  }
};

export const getMyProducts = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { page, limit, search, category, approvalStatus, sortBy, sortOrder } =
      parseProductQuery(req.query);

    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
    });

    if (!farmerProfile) {
      ApiResponse.error(res, "Farmer profile not found", 404);
      return;
    }

    const skip = (page! - 1) * limit!;

    const where: any = {
      farmerProfileId: farmerProfile.id,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { category: { contains: search, mode: "insensitive" } },
        { subCategory: { contains: search, mode: "insensitive" } },
      ];
    }

    if (category) {
      where.category = category;
    }

    if (approvalStatus) {
      where.approvalStatus = approvalStatus;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy!]: sortOrder },
        include: {
          _count: {
            select: { orderItems: true },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    ApiResponse.paginated(res, products, total, page!, limit!);
  } catch (error) {
    next(error);
  }
};

export const getMyProductById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId as string;

    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
    });

    if (!farmerProfile) {
      ApiResponse.error(res, "Farmer profile not found", 404);
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        farmerProfile: {
          select: {
            farmName: true,
            location: true,
            region: true,
            rating: true,
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
              },
            },
          },
        },
        _count: {
          select: { orderItems: true },
        },
      },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    if (product.farmerProfileId !== farmerProfile.id) {
      ApiResponse.error(
        res,
        "You are not authorized to view this product",
        403
      );
      return;
    }

    ApiResponse.success(res, product);
  } catch (error) {
    next(error);
  }
};

export const toggleProductAvailability = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!.id;
    const productId = req.params.productId as string;

    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
    });

    if (!farmerProfile) {
      ApiResponse.error(res, "Farmer profile not found", 404);
      return;
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    if (product.farmerProfileId !== farmerProfile.id) {
      ApiResponse.error(
        res,
        "You are not authorized to modify this product",
        403
      );
      return;
    }

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: { isAvailable: !product.isAvailable },
    });

    ApiResponse.success(
      res,
      updatedProduct,
      `Product marked as ${updatedProduct.isAvailable ? "available" : "unavailable"}`
    );
  } catch (error) {
    next(error);
  }
};

export const getApprovedProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      page,
      limit,
      search,
      category,
      unit,
      minPrice,
      maxPrice,
      region,
      sortBy,
      sortOrder,
    } = parseProductQuery(req.query);

    const skip = (page! - 1) * limit!;

    const where: any = {
      approvalStatus: "APPROVED",
      isAvailable: true,
      quantity: { gt: 0 },
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { category: { contains: search, mode: "insensitive" } },
        { subCategory: { contains: search, mode: "insensitive" } },
        {
          farmerProfile: {
            farmName: { contains: search, mode: "insensitive" },
          },
        },
      ];
    }

    if (category) where.category = category;
    if (unit) where.unit = unit;

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    if (region) {
      where.farmerProfile = { ...where.farmerProfile, region };
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy!]: sortOrder },
        include: {
          farmerProfile: {
            select: {
              id: true,
              farmName: true,
              location: true,
              region: true,
              rating: true,
              verificationStatus: true,
              user: {
                select: {
                  id: true,
                  fullName: true,
                  avatar: true,
                },
              },
            },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    ApiResponse.paginated(res, products, total, page!, limit!);
  } catch (error) {
    next(error);
  }
};


export const getApprovedProductById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const productId = req.params.productId as string;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        farmerProfile: {
          select: {
            id: true,
            farmName: true,
            location: true,
            region: true,
            rating: true,
            totalSales: true,
            bio: true,
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    if (!product || product.approvalStatus !== "APPROVED") {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    const relatedProducts = await prisma.product.findMany({
      where: {
        category: product.category,
        approvalStatus: "APPROVED",
        isAvailable: true,
        id: { not: productId },
      },
      take: 4,
      select: {
        id: true,
        name: true,
        category: true,
        subCategory: true,
        price: true,
        unit: true,
        images: true,
      },
    });

    ApiResponse.success(res, { ...product, relatedProducts });
  } catch (error) {
    next(error);
  }
};

export const adminGetAllProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { page, limit, search, category, approvalStatus, sortBy, sortOrder } =
      parseProductQuery(req.query);

    const skip = (page! - 1) * limit!;
    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { category: { contains: search, mode: "insensitive" } },
        { subCategory: { contains: search, mode: "insensitive" } },
        {
          farmerProfile: {
            farmName: { contains: search, mode: "insensitive" },
          },
        },
        {
          farmerProfile: {
            user: { fullName: { contains: search, mode: "insensitive" } },
          },
        },
      ];
    }

    if (category) where.category = category;
    if (approvalStatus) where.approvalStatus = approvalStatus;

    const [products, total, statusCounts] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy!]: sortOrder },
        include: {
          farmerProfile: {
            select: {
              id: true,
              farmName: true,
              location: true,
              region: true,
              verificationStatus: true,
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  phone: true,
                  avatar: true,
                },
              },
            },
          },
        },
      }),
      prisma.product.count({ where }),
      prisma.product.groupBy({
        by: ["approvalStatus"],
        _count: { _all: true },
      }),
    ]);

    const counts: Record<string, number> = {
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
    };
    statusCounts.forEach((sc) => {
      counts[sc.approvalStatus] = sc._count._all;
    });

    const totalPages = Math.ceil(total / limit!);

    res.status(200).json({
      success: true,
      message: "Success",
      data: products,
      statusCounts: counts,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page! < totalPages,
        hasPrev: page! > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const adminGetProductById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const productId = req.params.productId as string;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        farmerProfile: {
          select: {
            id: true,
            farmName: true,
            location: true,
            region: true,
            verificationStatus: true,
            rating: true,
            totalSales: true,
            bio: true,
            farmImages: true,
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                avatar: true,
                accountStatus: true,
                createdAt: true,
              },
            },
          },
        },
        _count: {
          select: { orderItems: true },
        },
      },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    ApiResponse.success(res, product);
  } catch (error) {
    next(error);
  }
};

export const adminApproveProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = (req as any).adminId;
    if (!adminId) {
      ApiResponse.error(res, "Admin authentication required", 401);
      return;
    }
    const productId = req.params.productId as string;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        farmerProfile: {
          select: {
            userId: true,
            farmName: true,
            user: { select: { fullName: true } },
          },
        },
      },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    if (product.approvalStatus === "APPROVED") {
      ApiResponse.error(res, "Product is already approved", 400);
      return;
    }

    if (product.approvalStatus !== "PENDING") {
      ApiResponse.error(
        res,
        `Cannot approve a product with status: ${product.approvalStatus}`,
        400
      );
      return;
    }

    const [approvedProduct] = await prisma.$transaction([
      prisma.product.update({
        where: { id: productId },
        data: {
          approvalStatus: "APPROVED",
          approvedAt: new Date(),
          rejectionReason: null,
          rejectedAt: null,
          reviewedByAdminId: adminId,
        },
        include: {
          farmerProfile: {
            select: {
              farmName: true,
              user: { select: { id: true, fullName: true } },
            },
          },
        },
      }),
      prisma.notification.create({
        data: {
          userId: product.farmerProfile.userId,
          type: "PRODUCT",
          title: "Product Approved!",
          body: `Your product "${product.name}" has been approved and is now visible to buyers.`,
          data: {
            productId: product.id,
            productName: product.name,
            action: "product_approved",
          },
          actionHref: `/farmer/products/${product.id}`,
        },
      }),
    ]);

    ApiResponse.success(
      res,
      approvedProduct,
      `Product "${product.name}" approved successfully.`
    );
  } catch (error) {
    next(error);
  }
};

export const adminRejectProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const adminId = (req as any).adminId;
    if (!adminId) {
      ApiResponse.error(res, "Admin authentication required", 401);
      return;
    }
    const productId = req.params.productId as string;
    const { rejectionReason }: AdminRejectProductInput = req.body;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        farmerProfile: {
          select: {
            userId: true,
            farmName: true,
            user: { select: { fullName: true } },
          },
        },
      },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    if (product.approvalStatus === "REJECTED") {
      ApiResponse.error(res, "Product is already rejected", 400);
      return;
    }

    if (product.approvalStatus !== "PENDING") {
      ApiResponse.error(
        res,
        `Cannot reject a product with status: ${product.approvalStatus}`,
        400
      );
      return;
    }

    const [rejectedProduct] = await prisma.$transaction([
      prisma.product.update({
        where: { id: productId },
        data: {
          approvalStatus: "REJECTED",
          rejectionReason,
          rejectedAt: new Date(),
          isAvailable: false,
          reviewedByAdminId: adminId,
        },
        include: {
          farmerProfile: {
            select: {
              farmName: true,
              user: { select: { id: true, fullName: true } },
            },
          },
        },
      }),
      prisma.notification.create({
        data: {
          userId: product.farmerProfile.userId,
          type: "PRODUCT",
          title: "Product Rejected",
          body: `Your product "${product.name}" has been rejected. Reason: ${rejectionReason}`,
          data: {
            productId: product.id,
            productName: product.name,
            reason: rejectionReason,
            action: "product_rejected",
          },
          actionHref: `/farmer/products/${product.id}/edit`,
        },
      }),
    ]);

    ApiResponse.success(
      res,
      rejectedProduct,
      `Product "${product.name}" has been rejected.`
    );
  } catch (error) {
    next(error);
  }
};

export const adminDeleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const productId = req.params.productId as string;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        farmerProfile: {
          select: { userId: true, farmName: true },
        },
      },
    });

    if (!product) {
      ApiResponse.error(res, "Product not found", 404);
      return;
    }

    const activeOrderItems = await prisma.orderItem.findMany({
      where: {
        productId,
        order: { overallStatus: { in: ["PENDING", "CONFIRMED", "SHIPPED"] } },
      },
    });

    if (activeOrderItems.length > 0) {
      ApiResponse.error(
        res,
        `Cannot delete. Product has ${activeOrderItems.length} active order(s).`,
        400
      );
      return;
    }

    await prisma.$transaction([
      prisma.notification.create({
        data: {
          userId: product.farmerProfile.userId,
          type: "PRODUCT",
          title: "Product Removed",
          body: `Your product "${product.name}" has been removed by an administrator.`,
          data: {
            productName: product.name,
            action: "product_deleted",
          },
        },
      }),
      prisma.product.delete({ where: { id: productId } }),
    ]);

    ApiResponse.success(res, null, `Product "${product.name}" deleted.`);
  } catch (error) {
    next(error);
  }
};