import { z } from "zod";

const ghanaRegions = [
  "GREATER_ACCRA",
  "ASHANTI",
  "WESTERN",
  "EASTERN",
  "CENTRAL",
  "NORTHERN",
  "UPPER_EAST",
  "UPPER_WEST",
  "VOLTA",
  "BRONG_AHAFO",
  "BONO_EAST",
  "AHAFO",
  "WESTERN_NORTH",
  "NORTH_EAST",
  "SAVANNAH",
  "OTI",
] as const;

const vehicleTypes = ["MOTORCYCLE", "BICYCLE", "CAR", "VAN", "TRUCK"] as const;

const ghanaPhone = /^(\+233|0)(2[0-9]|5[0-9])[0-9]{7}$/;

export const buyerRegisterSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers, and underscores"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().regex(ghanaPhone, "Invalid Ghanaian phone number"),
  fullName: z.string().min(2).max(100),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Must contain uppercase, lowercase, and number",
    ),
});

export const farmerRegisterSchema = buyerRegisterSchema.extend({
  farmName: z.string().min(2, "Farm name is required").max(100),
  location: z.string().min(2, "Location is required"),
  region: z.enum(ghanaRegions, {
    message: "Invalid Ghana region",
  }),
  bio: z.string().max(500).optional(),
  momoProvider: z.enum(["mtn", "vodafone", "airteltigo"], {
    message: "Please select a valid mobile network",
  }),
  momoNumber: z
    .string()
    .min(10, "MoMo number is required")
    .regex(/^(\+233|0)[0-9]{9}$/, "Please enter a valid Ghana phone number"),
  momoName: z
    .string()
    .min(2, "Account name is required")
    .max(100, "Account name is too long"),
});

export const riderRegisterSchema = buyerRegisterSchema.extend({
  region: z.enum(ghanaRegions, {
    message: "Invalid Ghana region",
  }),
  city: z.string().min(2, "City is required"),
  location: z.string().min(2, "Location is required"),
  vehicleType: z.enum(vehicleTypes, {
    message: "Invalid vehicle type",
  }),
  vehiclePlateNumber: z.string().optional(),
  idNumber: z.string().min(5, "ID number is required"),
  driversLicenseNo: z.string().optional(),
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export type BuyerRegisterInput = z.infer<typeof buyerRegisterSchema>;
export type FarmerRegisterInput = z.infer<typeof farmerRegisterSchema>;
export type RiderRegisterInput = z.infer<typeof riderRegisterSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
