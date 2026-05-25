import { z } from "zod";

const ghanaRegions = [
  "GREATER_ACCRA",
  "ASHANTI",
  "WESTERN",
  "EASTERN",
  "CENTRAL",
  "VOLTA",
  "NORTHERN",
  "UPPER_EAST",
  "UPPER_WEST",
  "BRONG_AHAFO",
  "WESTERN_NORTH",
  "AHAFO",
  "BONO_EAST",
  "OTI",
  "NORTH_EAST",
  "SAVANNAH",
] as const;

const momoProviders = [
  "MTN",
  "VODAFONE",
  "AIRTELTIGO",
] as const;

export const checkoutSchema = z
  .object({
    fulfillmentType: z.enum(["DELIVERY", "PICKUP"]),
    contactName: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(100),
    contactPhone: z
      .string()
      .min(10, "Phone number must be at least 10 digits")
      .max(15),
    notes: z.string().max(500).optional(),

    momoProvider: z.enum(momoProviders).optional(),
    momoNumber: z.string().min(10).max(15).optional(),

    deliveryAddress: z.string().min(5).max(300).optional(),
    deliveryCity: z.string().min(2).max(100).optional(),
    deliveryRegion: z.enum(ghanaRegions).optional(),
    deliveryPhone: z.string().min(10).max(15).optional(),

    pickupNote: z.string().max(300).optional(),
  })
  .refine(
    (data) => {
      if (data.fulfillmentType === "DELIVERY") {
        return (
          !!data.deliveryAddress && !!data.deliveryCity && !!data.deliveryRegion
        );
      }
      return true;
    },
    {
      message:
        "Delivery address, city, and region are required for delivery orders",
      path: ["deliveryAddress"],
    }
  );

export type CheckoutInput = z.infer<typeof checkoutSchema>;