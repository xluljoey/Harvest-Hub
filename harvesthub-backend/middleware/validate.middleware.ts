
import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { ApiResponse } from "../utils/api-response";

export const validate = (schema: z.ZodType) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (result.success) {
      req.body = result.data;
      next();
      return;
    }

    const formatted = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    ApiResponse.error(res, "Validation failed", 400, formatted);
  };
};