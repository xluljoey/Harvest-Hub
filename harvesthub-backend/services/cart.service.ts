
import prisma from "../prisma";

export class CartService {
 
  static async getBuyerProfileByUserId(userId: string) {
    return prisma.buyerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
  }

 
  private static async getOrCreateCart(buyerProfileId: string) {
    let cart = await prisma.cart.findUnique({
      where: { buyerId: buyerProfileId },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { buyerId: buyerProfileId },
      });
    }

    return cart;
  }

  
  static async getCart(buyerProfileId: string) {
    const cart = await prisma.cart.findUnique({
      where: { buyerId: buyerProfileId },
      include: {
        items: {
          include: {
            product: {
              include: {
                farmerProfile: {
                  include: {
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
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return {
        items: [],
        totalItems: 0,
        totalPrice: 0,
        removedItems: [],
      };
    }

    const validItems: typeof cart.items = [];
    const invalidItems: typeof cart.items = [];

    for (const item of cart.items) {
      if (
        item.product.isAvailable &&
        item.product.approvalStatus === "APPROVED" &&
        item.product.quantity > 0
      ) {
        validItems.push(item);
      } else {
        invalidItems.push(item);
      }
    }

    const adjustedItems = await Promise.all(
      validItems.map(async (item) => {
        if (item.quantity > item.product.quantity) {
          await prisma.cartItem.update({
            where: { id: item.id },
            data: { quantity: item.product.quantity },
          });
          return {
            ...item,
            quantity: item.product.quantity,
            adjusted: true,
          };
        }
        return { ...item, adjusted: false };
      })
    );

    if (invalidItems.length > 0) {
      await prisma.cartItem.deleteMany({
        where: {
          id: { in: invalidItems.map((item) => item.id) },
        },
      });
    }
    const removedItems = invalidItems.map((item) => ({
      productId: item.productId,
      productName: item.product.name,
      reason: !item.product.isAvailable
        ? "Product is no longer available"
        : item.product.approvalStatus !== "APPROVED"
          ? "Product is no longer approved"
          : "Product is out of stock",
    }));

    const totalItems = adjustedItems.reduce(
      (sum, item) => sum + item.quantity,
      0
    );
    const totalPrice = adjustedItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );

    return {
      items: adjustedItems.map((item) => ({
        id: item.id,
        productId: item.product.id,
        quantity: item.quantity,
        adjusted: item.adjusted,
        product: {
          id: item.product.id,
          name: item.product.name,
          description: item.product.description,
          price: item.product.price,
          unit: item.product.unit,
          quantity: item.product.quantity,
          images: item.product.images,
          category: item.product.category,
          subCategory: item.product.subCategory,
          isAvailable: item.product.isAvailable,
          farmerProfile: {
            id: item.product.farmerProfile.id,
            farmName: item.product.farmerProfile.farmName,
            location: item.product.farmerProfile.location,
            region: item.product.farmerProfile.region,
            rating: item.product.farmerProfile.rating,
            totalSales: item.product.farmerProfile.totalSales,
            verificationStatus:
              item.product.farmerProfile.verificationStatus,
            user: item.product.farmerProfile.user,
          },
        },
      })),
      totalItems,
      totalPrice,
      removedItems,
    };
  }

  static async addItem(
    buyerProfileId: string,
    productId: string,
    quantity: number
  ) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        quantity: true,
        isAvailable: true,
        approvalStatus: true,
      },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    if (!product.isAvailable) {
      throw new Error("Product is not available");
    }

    if (product.approvalStatus !== "APPROVED") {
      throw new Error("Product is not approved for sale");
    }

    if (product.quantity <= 0) {
      throw new Error("Product is out of stock");
    }

    const cart = await this.getOrCreateCart(buyerProfileId);

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;

      if (newQuantity > product.quantity) {
        throw new Error(
          `Cannot add ${quantity} more. Only ${product.quantity - existingItem.quantity} more available (${existingItem.quantity} already in cart)`
        );
      }

      const updated = await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              price: true,
              unit: true,
              images: true,
              quantity: true,
            },
          },
        },
      });

      return {
        action: "updated" as const,
        item: updated,
        message: `Updated ${product.name} quantity to ${newQuantity}`,
      };
    }

    if (quantity > product.quantity) {
      throw new Error(
        `Requested quantity (${quantity}) exceeds available stock (${product.quantity})`
      );
    }

    const newItem = await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId,
        quantity,
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            price: true,
            unit: true,
            images: true,
            quantity: true,
          },
        },
      },
    });

    return {
      action: "added" as const,
      item: newItem,
      message: `Added ${product.name} to cart`,
    };
  }

  
  static async updateItemQuantity(
    buyerProfileId: string,
    productId: string,
    quantity: number
  ) {
    const cart = await prisma.cart.findUnique({
      where: { buyerId: buyerProfileId },
    });

    if (!cart) {
      throw new Error("Cart not found");
    }

    const cartItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            quantity: true,
            isAvailable: true,
          },
        },
      },
    });

    if (!cartItem) {
      throw new Error("Item not found in cart");
    }

    if (quantity === 0) {
      await prisma.cartItem.delete({
        where: { id: cartItem.id },
      });

      return {
        action: "removed" as const,
        message: `Removed ${cartItem.product.name} from cart`,
      };
    }

    if (quantity > cartItem.product.quantity) {
      throw new Error(
        `Requested quantity (${quantity}) exceeds available stock (${cartItem.product.quantity})`
      );
    }

    const updated = await prisma.cartItem.update({
      where: { id: cartItem.id },
      data: { quantity },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            price: true,
            unit: true,
            images: true,
            quantity: true,
          },
        },
      },
    });

    return {
      action: "updated" as const,
      item: updated,
      message: `Updated ${cartItem.product.name} quantity to ${quantity}`,
    };
  }

  static async removeItem(buyerProfileId: string, productId: string) {
    const cart = await prisma.cart.findUnique({
      where: { buyerId: buyerProfileId },
    });

    if (!cart) {
      throw new Error("Cart not found");
    }

    const cartItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
      include: {
        product: { select: { name: true } },
      },
    });

    if (!cartItem) {
      throw new Error("Item not found in cart");
    }

    await prisma.cartItem.delete({
      where: { id: cartItem.id },
    });

    return {
      message: `Removed ${cartItem.product.name} from cart`,
    };
  }

  
  static async clearCart(buyerProfileId: string) {
    const cart = await prisma.cart.findUnique({
      where: { buyerId: buyerProfileId },
    });

    if (!cart) {
      return { message: "Cart is already empty", removedCount: 0 };
    }

    const { count } = await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return {
      message: `Removed ${count} item(s) from cart`,
      removedCount: count,
    };
  }

  static async getCartCount(buyerProfileId: string) {
    const cart = await prisma.cart.findUnique({
      where: { buyerId: buyerProfileId },
      include: {
        items: {
          select: { quantity: true },
        },
      },
    });

    if (!cart) return 0;

    return cart.items.reduce((sum, item) => sum + item.quantity, 0);
  }
}