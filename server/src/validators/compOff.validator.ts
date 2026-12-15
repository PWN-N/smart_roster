
import { z } from "zod";

export const createCompOffSchema = z.object({
  employeeId: z.string().min(1),
  earnedDate: z.iso.date(),
  expiryDate: z.iso.date().nullable().optional(),
  reason: z.string().trim().max(500).optional(),
}).refine(
  (data) =>
    !data.expiryDate || data.expiryDate >= data.earnedDate,
  {
    message: "Expiry date cannot be before earned date",
    path: ["expiryDate"],
  }
);

export const updateCompOffStatusSchema = z.object({
  status: z.enum(["USED", "EXPIRED"]),
  usedDate: z.iso.date().optional(),
}).refine(
  (data) => data.status !== "USED" || Boolean(data.usedDate),
  {
    message: "usedDate is required when marking comp-off as USED",
    path: ["usedDate"],
  }
);
