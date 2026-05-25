import { z } from "zod";

export const createProductSchema = z.object({
  name: z
    .string()
    .min(2, "Product name must be at least 2 characters")
    .max(100, "Product name must not exceed 100 characters")
    .trim(),
  category: z
    .string()
    .min(2, "Category is required")
    .max(50, "Category must not exceed 50 characters")
    .trim(),
  subCategory: z
    .string()
    .min(2, "Product type is required")
    .max(50, "Product type must not exceed 50 characters")
    .trim(),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description must not exceed 2000 characters")
    .trim(),
  price: z.coerce
    .number()
    .positive("Price must be a positive number")
    .max(1000000, "Price must not exceed 1,000,000"),
  unit: z.enum([
    "KG",
    "BAG",
    "CRATE",
    "PIECE",
    "BUNDLE",
    "TUBER",
    "BUNCH",
    "LITRE",
    "BOWL",
    "OLONKA",
    "G",
    "DOZEN",
    "BASKET",
    "BOTTLE",
  ]),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number")
    .positive("Quantity must be a positive number")
    .max(100000, "Quantity must not exceed 100,000"),
  images: z
    .array(z.string().url("Each image must be a valid URL"))
    .min(1, "At least one product image is required")
    .max(6, "Maximum of 6 images allowed"),
});

export const updateProductSchema = z.object({
  name: z
    .string()
    .min(2, "Product name must be at least 2 characters")
    .max(100, "Product name must not exceed 100 characters")
    .trim()
    .optional(),
  category: z
    .string()
    .min(2, "Category is required")
    .max(50, "Category must not exceed 50 characters")
    .trim()
    .optional(),
  subCategory: z
    .string()
    .min(2, "Product type is required")
    .max(50, "Product type must not exceed 50 characters")
    .trim()
    .optional(),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description must not exceed 2000 characters")
    .trim()
    .optional(),
  price: z.coerce
    .number()
    .positive("Price must be a positive number")
    .max(1000000, "Price must not exceed 1,000,000")
    .optional(),
  unit: z
    .enum([
      "KG",
      "G",
      "BUNCH",
      "BUNDLE",
      "PIECE",
      "DOZEN",
      "CRATE",
      "BAG",
      "BASKET",
      "LITRE",
      "BOTTLE",
      "TUBER",
      "BOWL",
      "OLONKA",
    ])
    .optional(),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number")
    .positive("Quantity must be a positive number")
    .max(100000, "Quantity must not exceed 100,000")
    .optional(),
  images: z
    .array(z.string().url("Each image must be a valid URL"))
    .min(1, "At least one product image is required")
    .max(6, "Maximum of 6 images allowed")
    .optional(),
  isAvailable: z.boolean().optional(),
});

export const resubmitProductSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  category: z.string().min(2).max(50).trim().optional(),
  subCategory: z.string().min(2).max(50).trim().optional(),
  description: z.string().min(10).max(2000).trim().optional(),
  price: z.coerce.number().positive().max(1000000).optional(),
  unit: z
    .enum([
      "KG",
      "G",
      "BUNCH",
      "BUNDLE",
      "PIECE",
      "DOZEN",
      "CRATE",
      "BAG",
      "BASKET",
      "LITRE",
      "BOTTLE",
      "TUBER",
      "BOWL",
      "OLONKA",
    ])
    .optional(),
  quantity: z.coerce.number().int().positive().max(100000).optional(),
  images: z.array(z.string().url()).min(1).max(6).optional(),
});

export const adminRejectProductSchema = z.object({
  rejectionReason: z
    .string()
    .min(10, "Rejection reason must be at least 10 characters")
    .max(1000, "Rejection reason must not exceed 1000 characters")
    .trim(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ResubmitProductInput = z.infer<typeof resubmitProductSchema>;
export type AdminRejectProductInput = z.infer<typeof adminRejectProductSchema>;

export interface GetProductsQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  unit?: string;
  minPrice?: number;
  maxPrice?: number;
  region?: string;
  sortBy?: "price" | "createdAt" | "name" | "quantity";
  sortOrder?: "asc" | "desc";
  approvalStatus?: "PENDING" | "APPROVED" | "REJECTED";
}
