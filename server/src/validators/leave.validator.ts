
import { z } from "zod";

const dateSchema = z.iso.date();

export const createLeaveSchema = z.object({
  employeeId: z.string().min(1),
  leaveType: z.enum(["CASUAL", "SICK", "EARNED", "UNPAID", "OTHER"]),
  startDate: dateSchema,
  endDate: dateSchema,
  reason: z.string().trim().max(500).optional(),
}).refine(
  (data) => data.endDate >= data.startDate,
  {
    message: "End date cannot be before start date",
    path: ["endDate"],
  }
);

export const updateLeaveStatusSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "CANCELLED"]),
});
