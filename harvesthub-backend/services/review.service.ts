import prisma from "../prisma";
import {
  ProductReviewInput,
  RiderReviewInput,
} from "../validators/review.validator";

export class ReviewService {
  static async createProductReview(
    userId: string,
    orderId: string,
    orderItemId: string,
    data: ProductReviewInput,
  ) {
    const buyerProfile = await prisma.buyerProfile.findUnique({
      where: { userId },
    });

    if (!buyerProfile) {
      throw new Error("Buyer profile not found");
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: true,
            productReview: true,
          },
        },
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.buyerId !== buyerProfile.id) {
      throw new Error("You do not own this order");
    }

    if (order.overallStatus !== "DELIVERED") {
      throw new Error("You can only review products from delivered orders");
    }

    const orderItem = order.items.find((item) => item.id === orderItemId);

    if (!orderItem) {
      throw new Error("Order item not found in this order");
    }

    if (orderItem.productReview) {
      throw new Error("You have already reviewed this product for this order");
    }

    const review = await prisma.$transaction(async (tx) => {
      const newReview = await tx.productReview.create({
        data: {
          orderId,
          orderItemId,
          buyerId: buyerProfile.id,
          productId: orderItem.productId,
          rating: data.rating,
          comment: data.comment,
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              images: true,
            },
          },
          buyer: {
            select: {
              user: {
                select: {
                  fullName: true,
                  avatar: true,
                },
              },
            },
          },
        },
      });

      const aggregation = await tx.productReview.aggregate({
        where: { productId: orderItem.productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: orderItem.productId },
        data: {
          averageRating: Math.round((aggregation._avg.rating || 0) * 10) / 10,
          totalReviews: aggregation._count.rating,
        },
      });

      const farmerProducts = await tx.product.findMany({
        where: {
          farmerProfileId: orderItem.product.farmerProfileId,
          totalReviews: { gt: 0 },
        },
        select: {
          averageRating: true,
          totalReviews: true,
        },
      });

      if (farmerProducts.length > 0) {
        const totalWeightedRating = farmerProducts.reduce(
          (sum, p) => sum + p.averageRating * p.totalReviews,
          0,
        );
        const totalReviewCount = farmerProducts.reduce(
          (sum, p) => sum + p.totalReviews,
          0,
        );
        const farmerRating =
          Math.round((totalWeightedRating / totalReviewCount) * 10) / 10;

        await tx.farmerProfile.update({
          where: { id: orderItem.product.farmerProfileId },
          data: { rating: farmerRating },
        });
      }

      return newReview;
    });

    return review;
  }

  static async getReviewableItems(userId: string, orderId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        buyerProfile: true,
        farmerProfile: true,
      },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: true,
                unit: true,
                farmerProfileId: true,
                farmerProfile: {
                  select: {
                    farmName: true,
                  },
                },
              },
            },
            productReview: {
              select: {
                id: true,
                rating: true,
                comment: true,
                createdAt: true,
              },
            },
          },
        },
        farmerSegments: {
          include: {
            farmerProfile: {
              select: {
                id: true,
                farmName: true,
              },
            },
            delivery: {
              select: {
                id: true,
                riderId: true,
                riderType: true,
                rider: {
                  select: {
                    id: true,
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
            },
          },
        },
        riderReviews: {
          where: { reviewerId: userId },
          select: {
            id: true,
            rating: true,
            comment: true,
            createdAt: true,
            riderId: true,
          },
        },
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (user.role === "BUYER") {
      if (!user.buyerProfile || order.buyerId !== user.buyerProfile.id) {
        throw new Error("You do not own this order");
      }
    } else if (user.role === "FARMER") {
      if (!user.farmerProfile) {
        throw new Error("Farmer profile not found");
      }

      const farmerHasProducts = order.items.some(
        (item) => item.product.farmerProfileId === user.farmerProfile!.id,
      );
      if (!farmerHasProducts) {
        throw new Error("This order does not contain your products");
      }
    } else {
      throw new Error("Unauthorized");
    }

    const canReview = order.overallStatus === "DELIVERED";

    const items =
      user.role === "BUYER"
        ? order.items.map((item) => ({
            orderItemId: item.id,
            product: item.product,
            quantity: item.quantity,
            priceAtPurchase: item.priceAtPurchase,
            isReviewed: !!item.productReview,
            review: item.productReview,
          }))
        : [];

    const ridersMap = new Map<
      string,
      {
        riderId: string;
        riderName: string;
        riderAvatar: string | null;
        farmerName: string;
        isReviewed: boolean;
        review: any;
      }
    >();

    for (const segment of order.farmerSegments) {
      if (
        segment.delivery?.riderType === "IN_APP" &&
        segment.delivery.rider &&
        !ridersMap.has(segment.delivery.rider.id)
      ) {
        const existingReview = order.riderReviews.find(
          (review) => review.riderId === segment.delivery!.rider!.id,
        );

        ridersMap.set(segment.delivery.rider.id, {
          riderId: segment.delivery.rider.id,
          riderName: segment.delivery.rider.user.fullName,
          riderAvatar: segment.delivery.rider.user.avatar,
          farmerName: segment.farmerProfile.farmName,
          isReviewed: !!existingReview,
          review: existingReview || null,
        });
      }
    }

    const riders = Array.from(ridersMap.values());

    const singleRider = riders.length === 1 ? riders[0] : null;

    return {
      orderId: order.id,
      canReview,
      orderStatus: order.overallStatus,
      items,
      rider: singleRider,
      riders,
    };
  }

  static async getProductReviews(
    productId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        averageRating: true,
        totalReviews: true,
      },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    const [reviews, total] = await Promise.all([
      prisma.productReview.findMany({
        where: { productId },
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          buyer: {
            select: {
              user: {
                select: {
                  fullName: true,
                  avatar: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.productReview.count({ where: { productId } }),
    ]);

    const distribution = await prisma.productReview.groupBy({
      by: ["rating"],
      where: { productId },
      _count: { rating: true },
    });

    const ratingBreakdown: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    distribution.forEach((d) => {
      ratingBreakdown[d.rating] = d._count.rating;
    });

    return {
      product,
      ratingBreakdown,
      reviews,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getMyRiderReviews(userId: string, page = 1, limit = 10) {
    const riderProfile = await prisma.riderProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!riderProfile) throw new Error("Rider profile not found");

    return this.getRiderReviews(riderProfile.id, page, limit);
  }

  static async getMyFarmerReviews(userId: string, page = 1, limit = 10) {
    const farmerProfile = await prisma.farmerProfile.findUnique({
      where: { userId },
      select: { id: true, farmName: true, rating: true },
    });

    if (!farmerProfile) throw new Error("Farmer profile not found");

    const where = {
      product: { farmerProfileId: farmerProfile.id },
    };

    const [reviews, total, distribution] = await Promise.all([
      prisma.productReview.findMany({
        where,
        select: {
          id: true,
          rating: true,
          comment: true,
          createdAt: true,
          orderId: true,
          product: {
            select: {
              id: true,
              name: true,
              images: true,
            },
          },
          buyer: {
            select: {
              user: {
                select: { fullName: true, avatar: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.productReview.count({ where }),
      prisma.productReview.groupBy({
        by: ["rating"],
        where,
        _count: { rating: true },
      }),
    ]);

    const distributionMap: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    distribution.forEach((d) => {
      distributionMap[d.rating] = d._count.rating;
    });

    const totalRatingSum = Object.entries(distributionMap).reduce(
      (sum, [star, count]) => sum + Number(star) * count,
      0,
    );
    const averageRating = total > 0 ? totalRatingSum / total : 0;

    const mappedReviews = reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      orderId: review.orderId,
      buyerName: review.buyer?.user?.fullName || null,
      buyerAvatar: review.buyer?.user?.avatar || null,
      productName: review.product?.name || null,
      productImage: review.product?.images?.[0] || null,
    }));

    return {
      reviews: mappedReviews,
      stats: {
        averageRating: parseFloat(averageRating.toFixed(2)),
        totalReviews: total,
        distribution: distributionMap,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async updateProductReview(
    userId: string,
    reviewId: string,
    data: ProductReviewInput,
  ) {
    const buyerProfile = await prisma.buyerProfile.findUnique({
      where: { userId },
    });

    if (!buyerProfile) {
      throw new Error("Buyer profile not found");
    }

    const review = await prisma.productReview.findUnique({
      where: { id: reviewId },
      include: {
        product: true,
      },
    });

    if (!review) {
      throw new Error("Review not found");
    }

    if (review.buyerId !== buyerProfile.id) {
      throw new Error("You can only edit your own reviews");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedReview = await tx.productReview.update({
        where: { id: reviewId },
        data: {
          rating: data.rating,
          comment: data.comment,
        },
      });

      const aggregation = await tx.productReview.aggregate({
        where: { productId: review.productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: review.productId },
        data: {
          averageRating: Math.round((aggregation._avg.rating || 0) * 10) / 10,
          totalReviews: aggregation._count.rating,
        },
      });

      return updatedReview;
    });

    return updated;
  }

  static async deleteProductReview(userId: string, reviewId: string) {
    const buyerProfile = await prisma.buyerProfile.findUnique({
      where: { userId },
    });

    if (!buyerProfile) {
      throw new Error("Buyer profile not found");
    }

    const review = await prisma.productReview.findUnique({
      where: { id: reviewId },
      include: { product: true },
    });

    if (!review) {
      throw new Error("Review not found");
    }

    if (review.buyerId !== buyerProfile.id) {
      throw new Error("You can only delete your own reviews");
    }

    await prisma.$transaction(async (tx) => {
      await tx.productReview.delete({ where: { id: reviewId } });

      const aggregation = await tx.productReview.aggregate({
        where: { productId: review.productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: review.productId },
        data: {
          averageRating: Math.round((aggregation._avg.rating || 0) * 10) / 10,
          totalReviews: aggregation._count.rating,
        },
      });
    });

    return { message: "Review deleted successfully" };
  }

  static async createRiderReview(
    userId: string,
    orderId: string,
    data: RiderReviewInput,
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        buyerProfile: true,
        farmerProfile: true,
      },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        farmerSegments: {
          include: {
            delivery: {
              include: {
                rider: true,
              },
            },
          },
        },
        items: {
          include: {
            product: {
              select: {
                farmerProfileId: true,
              },
            },
          },
        },
        riderReviews: {
          where: { reviewerId: userId },
        },
      },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    if (order.overallStatus !== "DELIVERED") {
      throw new Error("You can only review riders for delivered orders");
    }

    const segmentsWithRiders = order.farmerSegments.filter(
      (segment) =>
        segment.delivery?.riderType === "IN_APP" && segment.delivery?.rider,
    );

    if (segmentsWithRiders.length === 0) {
      throw new Error("No in-app rider was assigned to this order");
    }

    let targetRiderId: string;

    if (data.riderId) {
      const matchingSegment = segmentsWithRiders.find(
        (segment) => segment.delivery?.rider?.id === data.riderId,
      );

      if (!matchingSegment) {
        throw new Error("Specified rider is not assigned to this order");
      }

      targetRiderId = data.riderId;
    } else {
      targetRiderId = segmentsWithRiders[0].delivery!.rider!.id;
    }

    const existingReview = order.riderReviews.find(
      (review) => review.riderId === targetRiderId,
    );

    if (existingReview) {
      throw new Error("You have already reviewed this rider for this order");
    }

    let reviewerRole: "BUYER" | "FARMER";

    if (user.role === "BUYER" && user.buyerProfile) {
      if (order.buyerId !== user.buyerProfile.id) {
        throw new Error("You do not own this order");
      }
      reviewerRole = "BUYER";
    } else if (user.role === "FARMER" && user.farmerProfile) {
      const farmerProductInOrder = order.items.some(
        (item) => item.product.farmerProfileId === user.farmerProfile!.id,
      );

      if (!farmerProductInOrder) {
        throw new Error(
          "You can only review riders for orders containing your products",
        );
      }
      reviewerRole = "FARMER";
    } else {
      throw new Error("Only buyers and farmers can review riders");
    }

    const review = await prisma.$transaction(async (tx) => {
      const newReview = await tx.riderReview.create({
        data: {
          orderId,
          riderId: targetRiderId,
          reviewerId: userId,
          reviewerRole,
          rating: data.rating,
          comment: data.comment,
        },
        include: {
          rider: {
            select: {
              user: {
                select: {
                  fullName: true,
                  avatar: true,
                },
              },
            },
          },
        },
      });

      const aggregation = await tx.riderReview.aggregate({
        where: { riderId: targetRiderId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.riderProfile.update({
        where: { id: targetRiderId },
        data: {
          rating: Math.round((aggregation._avg.rating || 0) * 10) / 10,
          totalReviews: aggregation._count.rating,
        },
      });

      return newReview;
    });

    return review;
  }

  static async getRiderReviews(
    riderId: string,
    page: number = 1,
    limit: number = 10,
  ) {
    const rider = await prisma.riderProfile.findUnique({
      where: { id: riderId },
      select: {
        id: true,
        rating: true,
        totalReviews: true,
        user: {
          select: {
            fullName: true,
            avatar: true,
          },
        },
      },
    });

    if (!rider) {
      throw new Error("Rider not found");
    }

    const [reviews, total] = await Promise.all([
      prisma.riderReview.findMany({
        where: { riderId },
        select: {
          id: true,
          rating: true,
          comment: true,
          reviewerRole: true,
          orderId: true,
          createdAt: true,
          reviewer: {
            select: {
              fullName: true,
              avatar: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.riderReview.count({ where: { riderId } }),
    ]);

    const distribution = await prisma.riderReview.groupBy({
      by: ["rating"],
      where: { riderId },
      _count: { rating: true },
    });

    const distributionMap: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    distribution.forEach((d) => {
      distributionMap[d.rating] = d._count.rating;
    });

    const totalRatingSum = Object.entries(distributionMap).reduce(
      (sum, [star, count]) => sum + Number(star) * count,
      0,
    );
    const averageRating = total > 0 ? totalRatingSum / total : 0;

    const mappedReviews = reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      orderId: review.orderId,
      reviewerName: review.reviewer?.fullName || null,
      reviewerAvatar: review.reviewer?.avatar || null,
      reviewerRole: review.reviewerRole,
    }));

    return {
      reviews: mappedReviews,
      stats: {
        averageRating: parseFloat(averageRating.toFixed(2)),
        totalReviews: total,
        distribution: distributionMap,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async updateRiderReview(
    userId: string,
    reviewId: string,
    data: RiderReviewInput,
  ) {
    const review = await prisma.riderReview.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new Error("Review not found");
    }

    if (review.reviewerId !== userId) {
      throw new Error("You can only edit your own reviews");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedReview = await tx.riderReview.update({
        where: { id: reviewId },
        data: {
          rating: data.rating,
          comment: data.comment,
        },
      });

      const aggregation = await tx.riderReview.aggregate({
        where: { riderId: review.riderId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.riderProfile.update({
        where: { id: review.riderId },
        data: {
          rating: Math.round((aggregation._avg.rating || 0) * 10) / 10,
          totalReviews: aggregation._count.rating,
        },
      });

      return updatedReview;
    });

    return updated;
  }

  static async deleteRiderReview(userId: string, reviewId: string) {
    const review = await prisma.riderReview.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new Error("Review not found");
    }

    if (review.reviewerId !== userId) {
      throw new Error("You can only delete your own reviews");
    }

    await prisma.$transaction(async (tx) => {
      await tx.riderReview.delete({ where: { id: reviewId } });

      const aggregation = await tx.riderReview.aggregate({
        where: { riderId: review.riderId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.riderProfile.update({
        where: { id: review.riderId },
        data: {
          rating: Math.round((aggregation._avg.rating || 0) * 10) / 10,
          totalReviews: aggregation._count.rating,
        },
      });
    });

    return { message: "Review deleted successfully" };
  }

  static async getAllProductReviewsAdmin(params: {
    page?: number;
    limit?: number;
    search?: string;
    rating?: number;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) {
    const {
      page = 1,
      limit = 10,
      search,
      rating,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = params;

    const where: any = {};

    if (search) {
      where.OR = [
        { comment: { contains: search, mode: "insensitive" } },
        {
          buyer: {
            user: {
              fullName: { contains: search, mode: "insensitive" },
            },
          },
        },
        {
          product: {
            name: { contains: search, mode: "insensitive" },
          },
        },
        {
          product: {
            farmerProfile: {
              user: {
                fullName: { contains: search, mode: "insensitive" },
              },
            },
          },
        },
        {
          product: {
            farmerProfile: {
              farmName: { contains: search, mode: "insensitive" },
            },
          },
        },
      ];
    }

    if (rating) {
      where.rating = rating;
    }

    const orderBy: any = {};
    if (sortBy === "rating") {
      orderBy.rating = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    const [reviews, total] = await Promise.all([
      prisma.productReview.findMany({
        where,
        include: {
          buyer: {
            select: {
              id: true,
              user: {
                select: {
                  fullName: true,
                  avatar: true,
                  email: true,
                  phone: true,
                },
              },
              _count: {
                select: {
                  orders: true,
                  productReviews: true,
                },
              },
            },
          },
          product: {
            select: {
              id: true,
              name: true,
              images: true,
              category: true,
              price: true,
              unit: true,
              farmerProfile: {
                select: {
                  id: true,
                  farmName: true,
                  location: true,
                  rating: true,
                  user: {
                    select: {
                      fullName: true,
                      avatar: true,
                    },
                  },
                },
              },
            },
          },
          orderItem: {
            select: {
              quantity: true,
              priceAtPurchase: true,
            },
          },
          order: {
            select: {
              id: true,
              createdAt: true,
            },
          },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.productReview.count({ where }),
    ]);

    const [statsAgg, distribution] = await Promise.all([
      prisma.productReview.aggregate({
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.productReview.groupBy({
        by: ["rating"],
        _count: { rating: true },
        orderBy: { rating: "desc" },
      }),
    ]);

    const distributionMap: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    distribution.forEach((d) => {
      distributionMap[d.rating] = d._count.rating;
    });

    const totalReviews = statsAgg._count.rating;
    const distributionWithPercentage = Object.entries(distributionMap)
      .map(([stars, count]) => ({
        stars: Number(stars),
        count,
        percentage:
          totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0,
      }))
      .sort((a, b) => b.stars - a.stars);

    const mappedReviews = reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      orderId: review.order.id,
      orderDate: review.order.createdAt,
      quantity: review.orderItem.quantity,
      priceAtPurchase: review.orderItem.priceAtPurchase,
      customer: {
        name: review.buyer.user.fullName,
        avatar: review.buyer.user.avatar,
        email: review.buyer.user.email,
        phone: review.buyer.user.phone,
        totalOrders: review.buyer._count.orders,
        totalReviews: review.buyer._count.productReviews,
      },
      product: {
        id: review.product.id,
        name: review.product.name,
        image: review.product.images[0] || null,
        category: review.product.category,
        price: review.product.price,
        unit: review.product.unit,
      },
      farmer: {
        name: review.product.farmerProfile.user.fullName,
        avatar: review.product.farmerProfile.user.avatar,
        farm: review.product.farmerProfile.farmName,
        location: review.product.farmerProfile.location,
        rating: review.product.farmerProfile.rating,
      },
    }));

    return {
      reviews: mappedReviews,
      stats: {
        averageRating: parseFloat((statsAgg._avg.rating || 0).toFixed(1)),
        totalReviews,
        distribution: distributionWithPercentage,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getAllRiderReviewsAdmin(params: {
    page?: number;
    limit?: number;
    search?: string;
    rating?: number;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  }) {
    const {
      page = 1,
      limit = 10,
      search,
      rating,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = params;

    const where: any = {};

    if (search) {
      where.OR = [
        { comment: { contains: search, mode: "insensitive" } },
        {
          reviewer: {
            fullName: { contains: search, mode: "insensitive" },
          },
        },
        {
          rider: {
            user: {
              fullName: { contains: search, mode: "insensitive" },
            },
          },
        },
      ];
    }

    if (rating) {
      where.rating = rating;
    }

    const orderBy: any = {};
    if (sortBy === "rating") {
      orderBy.rating = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    const [reviews, total] = await Promise.all([
      prisma.riderReview.findMany({
        where,
        include: {
          reviewer: {
            select: {
              fullName: true,
              avatar: true,
              email: true,
              phone: true,
            },
          },
          rider: {
            select: {
              id: true,
              rating: true,
              totalDeliveries: true,
              user: {
                select: {
                  fullName: true,
                  avatar: true,
                },
              },
            },
          },
          order: {
            select: {
              id: true,
              createdAt: true,
              fulfillmentType: true,
            },
          },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.riderReview.count({ where }),
    ]);

    const [statsAgg, distribution] = await Promise.all([
      prisma.riderReview.aggregate({
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.riderReview.groupBy({
        by: ["rating"],
        _count: { rating: true },
        orderBy: { rating: "desc" },
      }),
    ]);

    const distributionMap: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    distribution.forEach((d) => {
      distributionMap[d.rating] = d._count.rating;
    });

    const totalReviews = statsAgg._count.rating;
    const distributionWithPercentage = Object.entries(distributionMap)
      .map(([stars, count]) => ({
        stars: Number(stars),
        count,
        percentage:
          totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0,
      }))
      .sort((a, b) => b.stars - a.stars);

    const mappedReviews = reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      reviewerRole: review.reviewerRole,
      createdAt: review.createdAt,
      orderId: review.order.id,
      orderDate: review.order.createdAt,
      reviewer: {
        name: review.reviewer.fullName,
        avatar: review.reviewer.avatar,
        email: review.reviewer.email,
        phone: review.reviewer.phone,
      },
      rider: {
        id: review.rider.id,
        name: review.rider.user.fullName,
        avatar: review.rider.user.avatar,
        rating: review.rider.rating,
        totalDeliveries: review.rider.totalDeliveries,
      },
    }));

    return {
      reviews: mappedReviews,
      stats: {
        averageRating: parseFloat((statsAgg._avg.rating || 0).toFixed(1)),
        totalReviews,
        distribution: distributionWithPercentage,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async adminDeleteProductReview(reviewId: string) {
    const review = await prisma.productReview.findUnique({
      where: { id: reviewId },
      include: { product: true },
    });

    if (!review) {
      throw new Error("Review not found");
    }

    await prisma.$transaction(async (tx) => {
      await tx.productReview.delete({ where: { id: reviewId } });

      const aggregation = await tx.productReview.aggregate({
        where: { productId: review.productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: review.productId },
        data: {
          averageRating: Math.round((aggregation._avg.rating || 0) * 10) / 10,
          totalReviews: aggregation._count.rating,
        },
      });

      const farmerProducts = await tx.product.findMany({
        where: {
          farmerProfileId: review.product.farmerProfileId,
          totalReviews: { gt: 0 },
        },
        select: { averageRating: true, totalReviews: true },
      });

      if (farmerProducts.length > 0) {
        const totalWeightedRating = farmerProducts.reduce(
          (sum, p) => sum + p.averageRating * p.totalReviews,
          0,
        );
        const totalReviewCount = farmerProducts.reduce(
          (sum, p) => sum + p.totalReviews,
          0,
        );
        const farmerRating =
          Math.round((totalWeightedRating / totalReviewCount) * 10) / 10;

        await tx.farmerProfile.update({
          where: { id: review.product.farmerProfileId },
          data: { rating: farmerRating },
        });
      } else {
        await tx.farmerProfile.update({
          where: { id: review.product.farmerProfileId },
          data: { rating: 0 },
        });
      }
    });

    return { message: "Review deleted successfully" };
  }

  static async adminDeleteRiderReview(reviewId: string) {
    const review = await prisma.riderReview.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new Error("Review not found");
    }

    await prisma.$transaction(async (tx) => {
      await tx.riderReview.delete({ where: { id: reviewId } });

      const aggregation = await tx.riderReview.aggregate({
        where: { riderId: review.riderId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.riderProfile.update({
        where: { id: review.riderId },
        data: {
          rating: Math.round((aggregation._avg.rating || 0) * 10) / 10,
          totalReviews: aggregation._count.rating,
        },
      });
    });

    return { message: "Rider review deleted successfully" };
  }
}
