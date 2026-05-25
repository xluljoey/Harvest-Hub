import { z } from "zod";

export const productReviewSchema = z.object({
  rating: z
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating must be at least 1")
    .max(5, "Rating must be at most 5"),
  comment: z
    .string()
    .min(3, "Comment must be at least 3 characters")
    .max(1000, "Comment must be at most 1000 characters")
    .optional(),
});

export const riderReviewSchema = z.object({
  rating: z
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating must be at least 1")
    .max(5, "Rating must be at most 5"),
  comment: z
    .string()
    .min(3, "Comment must be at least 3 characters")
    .max(1000, "Comment must be at most 1000 characters")
    .optional(),
    riderId: z
    .string()
    .uuid("Invalid rider ID format")
    .optional(),
});

export type ProductReviewInput = z.infer<typeof productReviewSchema>;
export type RiderReviewInput = z.infer<typeof riderReviewSchema>;
